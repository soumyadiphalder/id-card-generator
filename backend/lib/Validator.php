<?php
declare(strict_types=1);

final class Validator
{
    public static function readJsonBody(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') {
            return [];
        }

        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            Response::error('Invalid JSON request body.', 400);
        }

        return $decoded;
    }

    public static function sanitizeString(mixed $value, int $maxLength = 500): string
    {
        $str = trim((string)($value ?? ''));
        if (strlen($str) > $maxLength) {
            $str = substr($str, 0, $maxLength);
        }
        return $str;
    }

    public static function generateId(string $prefix = 'id'): string
    {
        return $prefix . '_' . bin2hex(random_bytes(6));
    }
}
