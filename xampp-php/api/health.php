<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'error' => 'Method not allowed.']);
    exit;
}

require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getEduLinCorePdo();
    $dbRow = $pdo->query('SELECT DATABASE() AS db_name')->fetch();
    $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);

    echo json_encode([
        'status' => 'ok',
        'service' => 'edulincore-php',
        'database' => $dbRow['db_name'] ?? 'edulincore_db',
        'tableCount' => count($tables),
        'tables' => $tables,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'error' => 'Database connection failed. Verify XAMPP MySQL is running and edulincore_db is imported.',
    ]);
}
