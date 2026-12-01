<?php
/**
 * Copy this file to `env.local.php` inside `config/` when deploying to live PHP hosting (e.g. edulincore.site)
 * if your host does not pass EDULIN_DB_* environment variables via Apache/Nginx/cPanel.
 * Keep `env.local.php` out of Git! Direct HTTP access to `config/` is blocked by `.htaccess`.
 */
return [
    'DB_HOST' => '127.0.0.1',
    'DB_PORT' => '3306',
    'DB_NAME' => 'edulincore_db',
    'DB_USER' => '',
    'DB_PASS' => '',
];
