<?php
declare(strict_types=1);

$config = require __DIR__ . '/config.php';
require_once __DIR__ . '/lib/Response.php';
require_once __DIR__ . '/lib/Validator.php';
require_once __DIR__ . '/lib/Storage.php';

Response::sendCorsHeaders($config['allowed_origins']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$storage = new Storage($config);
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$route = preg_replace('#^/api#', '', $uriPath);
$route = '/' . ltrim((string)$route, '/');
$segments = array_values(array_filter(explode('/', trim($route, '/'))));

try {
    // Health check & extensible capability manifest
    if ($route === '/' || $route === '/health') {
        Response::json([
            'ok' => true,
            'app' => $config['app_name'],
            'version' => $config['version'],
            'storageDriver' => $config['storage_driver'],
            'phpVersion' => PHP_VERSION,
            'timestamp' => gmdate('c'),
        ]);
    }

    // Cards CRUD + Batch operations: /api/cards, /api/cards/batch, /api/cards/{id}
    if (($segments[0] ?? '') === 'cards') {
        if ($method === 'GET' && count($segments) === 1) {
            Response::json(['ok' => true, 'cards' => $storage->all('cards')]);
        }

        if ($method === 'GET' && count($segments) === 2) {
            $card = $storage->find('cards', $segments[1]);
            if ($card === null) {
                Response::error('Card not found.', 404);
            }
            Response::json(['ok' => true, 'card' => $card]);
        }

        if ($method === 'POST' && ($segments[1] ?? '') === 'batch') {
            $body = Validator::readJsonBody();
            $cards = $body['cards'] ?? [];
            if (!is_array($cards) || $cards === []) {
                Response::error('Provide a non-empty "cards" array.', 422);
            }
            $saved = $storage->upsertMany('cards', $cards);
            Response::json(['ok' => true, 'count' => count($saved), 'cards' => $saved], 201);
        }

        if ($method === 'POST' && count($segments) === 1) {
            $body = Validator::readJsonBody();
            $cardData = $body['card'] ?? $body;
            if (!is_array($cardData) || $cardData === []) {
                Response::error('Card payload is required.', 422);
            }
            $saved = $storage->upsert('cards', $cardData);
            Response::json(['ok' => true, 'card' => $saved], 201);
        }

        if (($method === 'PUT' || $method === 'PATCH') && count($segments) === 2) {
            $body = Validator::readJsonBody();
            $cardData = $body['card'] ?? $body;
            $cardData['id'] = $segments[1];
            $saved = $storage->upsert('cards', $cardData);
            Response::json(['ok' => true, 'card' => $saved]);
        }

        if ($method === 'DELETE' && count($segments) === 2) {
            if (!$storage->delete('cards', $segments[1])) {
                Response::error('Card not found.', 404);
            }
            Response::json(['ok' => true, 'deletedId' => $segments[1]]);
        }

        if ($method === 'DELETE' && count($segments) === 1) {
            $storage->saveAll('cards', []);
            Response::json(['ok' => true, 'cleared' => true]);
        }
    }

    // Custom Design Templates CRUD: /api/templates, /api/templates/{id}
    if (($segments[0] ?? '') === 'templates') {
        if ($method === 'GET' && count($segments) === 1) {
            Response::json(['ok' => true, 'templates' => $storage->all('templates')]);
        }

        if ($method === 'POST' && count($segments) === 1) {
            $body = Validator::readJsonBody();
            $tpl = $body['template'] ?? $body;
            if (!is_array($tpl) || empty($tpl['name'])) {
                Response::error('Template "name" is required.', 422);
            }
            $tpl['name'] = Validator::sanitizeString($tpl['name'], 120);
            $saved = $storage->upsert('templates', $tpl);
            Response::json(['ok' => true, 'template' => $saved], 201);
        }

        if ($method === 'DELETE' && count($segments) === 2) {
            if (!$storage->delete('templates', $segments[1])) {
                Response::error('Template not found.', 404);
            }
            Response::json(['ok' => true, 'deletedId' => $segments[1]]);
        }
    }

    // Organization Default Profile & Logo: /api/organization
    if (($segments[0] ?? '') === 'organization') {
        if ($method === 'GET') {
            $all = $storage->all('organization');
            Response::json(['ok' => true, 'organization' => $all[0] ?? new stdClass()]);
        }

        if ($method === 'POST' || $method === 'PUT') {
            $body = Validator::readJsonBody();
            $org = $body['organization'] ?? $body;
            if (!is_array($org)) {
                Response::error('Organization payload is required.', 422);
            }
            $org['id'] = 'default_org';
            $saved = $storage->upsert('organization', $org);
            Response::json(['ok' => true, 'organization' => $saved]);
        }
    }

    // List Uploaded Assets (Logos, Photos, Signatures): /api/uploads
    if (($segments[0] ?? '') === 'uploads' && $method === 'GET') {
        $files = [];
        $dir = $config['uploads_dir'];
        if (is_dir($dir)) {
            foreach (scandir($dir) ?: [] as $entry) {
                if ($entry === '.' || $entry === '..') {
                    continue;
                }
                $full = $dir . DIRECTORY_SEPARATOR . $entry;
                if (is_file($full)) {
                    $files[] = [
                        'filename' => $entry,
                        'url' => '/uploads/' . $entry,
                        'size' => filesize($full) ?: 0,
                        'modifiedAt' => gmdate('c', filemtime($full) ?: time()),
                    ];
                }
            }
        }
        usort($files, static fn(array $a, array $b): int => strcmp($b['modifiedAt'], $a['modifiedAt']));
        Response::json(['ok' => true, 'uploads' => $files]);
    }

    // Custom Field Definitions & Extensible App Settings: /api/settings
    if (($segments[0] ?? '') === 'settings') {
        if ($method === 'GET') {
            $all = $storage->all('settings');
            Response::json(['ok' => true, 'settings' => $all[0] ?? new stdClass()]);
        }

        if ($method === 'POST' || $method === 'PUT') {
            $body = Validator::readJsonBody();
            $settings = $body['settings'] ?? $body;
            $settings['id'] = 'app_settings';
            $saved = $storage->upsert('settings', $settings);
            Response::json(['ok' => true, 'settings' => $saved]);
        }
    }

    // Asset Upload (Photo, Logo, Signature, Background): /api/upload
    if (($segments[0] ?? '') === 'upload' && $method === 'POST') {
        if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
            Response::error('No file uploaded under field "file".', 400);
        }

        $file = $_FILES['file'];
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            Response::error('File upload failed.', 400, ['code' => $file['error']]);
        }

        if (($file['size'] ?? 0) > $config['max_upload_bytes']) {
            Response::error('File exceeds 5MB limit.', 413);
        }

        $mime = null;
        if (class_exists('finfo')) {
            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $mime = $finfo->file($file['tmp_name']) ?: null;
        }
        if ($mime === null && function_exists('getimagesize')) {
            $info = @getimagesize($file['tmp_name']);
            if (is_array($info) && !empty($info['mime'])) {
                $mime = $info['mime'];
            }
        }
        if ($mime === null) {
            $ext = strtolower(pathinfo((string)($file['name'] ?? ''), PATHINFO_EXTENSION));
            $byExt = [
                'png' => 'image/png',
                'jpg' => 'image/jpeg',
                'jpeg' => 'image/jpeg',
                'webp' => 'image/webp',
                'gif' => 'image/gif',
                'svg' => 'image/svg+xml',
                'bmp' => 'image/bmp',
            ];
            $mime = $byExt[$ext] ?? 'application/octet-stream';
        }
        $extMap = [
            'image/png' => 'png',
            'image/jpeg' => 'jpg',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
            'image/svg+xml' => 'svg',
            'image/bmp' => 'bmp',
        ];
        if (!isset($extMap[$mime])) {
            Response::error('Unsupported image type.', 415, ['mime' => $mime]);
        }

        $filename = Validator::generateId('asset') . '.' . $extMap[$mime];
        $dest = $config['uploads_dir'] . DIRECTORY_SEPARATOR . $filename;
        if (!move_uploaded_file($file['tmp_name'], $dest)) {
            Response::error('Failed to store uploaded file.', 500);
        }

        Response::json([
            'ok' => true,
            'filename' => $filename,
            'url' => '/uploads/' . $filename,
            'mime' => $mime,
        ], 201);
    }

    // QR Verification Lookup: /api/verify/{idNumber}
    if (($segments[0] ?? '') === 'verify' && count($segments) === 2 && $method === 'GET') {
        $needle = urldecode($segments[1]);
        foreach ($storage->all('cards') as $card) {
            if (($card['idNumber'] ?? '') === $needle || ($card['id'] ?? '') === $needle) {
                Response::json(['ok' => true, 'verified' => true, 'card' => $card]);
            }
        }
        Response::json(['ok' => true, 'verified' => false, 'card' => null], 404);
    }

    Response::error('Endpoint not found.', 404, ['route' => $route, 'method' => $method]);
} catch (Throwable $e) {
    Response::error('Internal server error.', 500, ['message' => $e->getMessage()]);
}
