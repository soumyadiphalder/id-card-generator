<?php
declare(strict_types=1);

return [
    'app_name' => 'ID Card Generator API',
    'version' => '1.0.0',
    // 'json' works out-of-the-box with PHP 8.x; switch to 'mysql' if you configure DB credentials below.
    'storage_driver' => getenv('IDCARD_STORAGE') ?: 'json',
    'data_dir' => __DIR__ . DIRECTORY_SEPARATOR . 'data',
    'uploads_dir' => __DIR__ . DIRECTORY_SEPARATOR . 'uploads',
    'max_upload_bytes' => 5 * 1024 * 1024, // 5 MB
    'allowed_origins' => ['*'],
    'mysql' => [
        'dsn' => getenv('IDCARD_DB_DSN') ?: 'mysql:host=127.0.0.1;dbname=id_card_gen;charset=utf8mb4',
        'user' => getenv('IDCARD_DB_USER') ?: 'root',
        'pass' => getenv('IDCARD_DB_PASS') ?: '',
    ],
];
