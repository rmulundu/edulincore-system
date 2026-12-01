<?php
declare(strict_types=1);

/**
 * EduLinCore PDO MySQL Connection (XAMPP & Live PHP Hosting Ready)
 *
 * Configuration precedence:
 * 1. Server environment variables: EDULIN_DB_HOST, EDULIN_DB_PORT, EDULIN_DB_NAME, EDULIN_DB_USER, EDULIN_DB_PASS
 * 2. Optional local ignored config file: __DIR__ . '/env.local.php'
 * 3. Standard local XAMPP defaults (127.0.0.1:3306, database `edulincore_db`, user `root`, empty password)
 */
function getEduLinCorePdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $localConfigPath = __DIR__ . '/env.local.php';
    $local = [];
    if (is_file($localConfigPath)) {
        $loaded = require $localConfigPath;
        if (is_array($loaded)) {
            $local = $loaded;
        }
    }

    $host = getenv('EDULIN_DB_HOST') ?: ($local['DB_HOST'] ?? '127.0.0.1');
    $port = getenv('EDULIN_DB_PORT') ?: ($local['DB_PORT'] ?? '3306');
    $dbName = getenv('EDULIN_DB_NAME') ?: ($local['DB_NAME'] ?? 'edulincore_db');
    $user = getenv('EDULIN_DB_USER') ?: ($local['DB_USER'] ?? 'root');
    $passEnv = getenv('EDULIN_DB_PASS');
    $pass = ($passEnv !== false) ? $passEnv : ($local['DB_PASS'] ?? '');

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        $host,
        $port,
        $dbName
    );

    $pdo = new PDO($dsn, (string) $user, (string) $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}
