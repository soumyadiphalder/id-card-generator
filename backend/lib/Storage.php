<?php
declare(strict_types=1);

final class Storage
{
    private string $dataDir;
    private string $driver;
    private ?PDO $pdo = null;

    public function __construct(array $config)
    {
        $this->dataDir = $config['data_dir'];
        $this->driver = $config['storage_driver'] ?? 'json';

        if (!is_dir($this->dataDir)) {
            mkdir($this->dataDir, 0775, true);
        }

        $uploadsDir = $config['uploads_dir'];
        if (!is_dir($uploadsDir)) {
            mkdir($uploadsDir, 0775, true);
        }

        if ($this->driver === 'mysql') {
            $mysql = $config['mysql'];
            $this->pdo = new PDO($mysql['dsn'], $mysql['user'], $mysql['pass'], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]);
            $this->ensureMysqlTables();
        }
    }

    private function ensureMysqlTables(): void
    {
        if ($this->pdo === null) {
            return;
        }
        $this->pdo->exec(
            'CREATE TABLE IF NOT EXISTS kv_collections (
                collection_name VARCHAR(64) NOT NULL,
                item_id VARCHAR(128) NOT NULL,
                payload JSON NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (collection_name, item_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
    }

    private function filePath(string $collection): string
    {
        $safe = preg_replace('/[^a-zA-Z0-9_-]/', '', $collection);
        return $this->dataDir . DIRECTORY_SEPARATOR . $safe . '.json';
    }

    public function all(string $collection): array
    {
        if ($this->driver === 'mysql' && $this->pdo !== null) {
            $stmt = $this->pdo->prepare('SELECT payload FROM kv_collections WHERE collection_name = :c ORDER BY updated_at DESC');
            $stmt->execute([':c' => $collection]);
            $rows = [];
            foreach ($stmt->fetchAll() as $row) {
                $decoded = json_decode((string)$row['payload'], true);
                if (is_array($decoded)) {
                    $rows[] = $decoded;
                }
            }
            return $rows;
        }

        $path = $this->filePath($collection);
        if (!file_exists($path)) {
            return [];
        }

        $fp = fopen($path, 'rb');
        if ($fp === false) {
            return [];
        }
        flock($fp, LOCK_SH);
        $raw = stream_get_contents($fp);
        flock($fp, LOCK_UN);
        fclose($fp);

        if ($raw === false || trim($raw) === '') {
            return [];
        }

        $decoded = json_decode($raw, true);
        return is_array($decoded) ? array_values($decoded) : [];
    }

    public function saveAll(string $collection, array $items): void
    {
        if ($this->driver === 'mysql' && $this->pdo !== null) {
            $this->pdo->beginTransaction();
            $del = $this->pdo->prepare('DELETE FROM kv_collections WHERE collection_name = :c');
            $del->execute([':c' => $collection]);
            $ins = $this->pdo->prepare(
                'INSERT INTO kv_collections (collection_name, item_id, payload) VALUES (:c, :id, :p)'
            );
            foreach ($items as $item) {
                $id = (string)($item['id'] ?? Validator::generateId('item'));
                $ins->execute([
                    ':c' => $collection,
                    ':id' => $id,
                    ':p' => json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                ]);
            }
            $this->pdo->commit();
            return;
        }

        $path = $this->filePath($collection);
        $fp = fopen($path, 'cb+');
        if ($fp === false) {
            throw new RuntimeException("Unable to open storage file: {$path}");
        }

        flock($fp, LOCK_EX);
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode(array_values($items), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);
    }

    public function find(string $collection, string $id): ?array
    {
        foreach ($this->all($collection) as $item) {
            if (($item['id'] ?? '') === $id) {
                return $item;
            }
        }
        return null;
    }

    public function upsert(string $collection, array $item): array
    {
        $items = $this->all($collection);
        $now = gmdate('c');

        if (empty($item['id'])) {
            $item['id'] = Validator::generateId(rtrim($collection, 's'));
        }
        if (empty($item['createdAt'])) {
            $item['createdAt'] = $now;
        }
        $item['updatedAt'] = $now;

        $replaced = false;
        foreach ($items as $idx => $existing) {
            if (($existing['id'] ?? '') === $item['id']) {
                $item['createdAt'] = $existing['createdAt'] ?? $item['createdAt'];
                $items[$idx] = $item;
                $replaced = true;
                break;
            }
        }

        if (!$replaced) {
            array_unshift($items, $item);
        }

        $this->saveAll($collection, $items);
        return $item;
    }

    public function upsertMany(string $collection, array $newItems): array
    {
        $items = $this->all($collection);
        $byId = [];
        foreach ($items as $existing) {
            if (!empty($existing['id'])) {
                $byId[$existing['id']] = $existing;
            }
        }

        $now = gmdate('c');
        $saved = [];
        foreach ($newItems as $item) {
            if (!is_array($item)) {
                continue;
            }
            if (empty($item['id'])) {
                $item['id'] = Validator::generateId(rtrim($collection, 's'));
            }
            $existing = $byId[$item['id']] ?? null;
            $item['createdAt'] = $existing['createdAt'] ?? ($item['createdAt'] ?? $now);
            $item['updatedAt'] = $now;
            $byId[$item['id']] = $item;
            $saved[] = $item;
        }

        $this->saveAll($collection, array_values($byId));
        return $saved;
    }

    public function delete(string $collection, string $id): bool
    {
        $items = $this->all($collection);
        $filtered = array_values(array_filter(
            $items,
            static fn(array $item): bool => ($item['id'] ?? '') !== $id
        ));

        if (count($filtered) === count($items)) {
            return false;
        }

        $this->saveAll($collection, $filtered);
        return true;
    }
}
