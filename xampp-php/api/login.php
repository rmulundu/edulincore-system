<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed. Use POST.']);
    exit;
}

$rawBody = file_get_contents('php://input');
$payload = json_decode($rawBody ?: '', true);
if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON request body.']);
    exit;
}

$role = trim((string) ($payload['role'] ?? ''));
$identity = trim((string) ($payload['identity'] ?? ''));
$password = (string) ($payload['password'] ?? '');
$schoolName = trim((string) ($payload['schoolName'] ?? ''));
$schoolId = isset($payload['schoolId']) && is_numeric($payload['schoolId']) ? (int) $payload['schoolId'] : null;

$allowedRoles = [
    'admin',
    'peo',
    'district_admin',
    'debs',
    'headteacher',
    'school_it',
    'teacher',
    'parent',
    'student',
];

if (!in_array($role, $allowedRoles, true) || $identity === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Valid role and login identity are required.']);
    exit;
}

if ($role !== 'student' && $password === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Password is required.']);
    exit;
}

require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getEduLinCorePdo();

    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        ]);
        session_start();
    }

    // Platform / Province / District roles (no school selection required)
    if (in_array($role, ['admin', 'peo', 'district_admin', 'debs'], true)) {
        $tableMap = [
            'admin' => 'admins',
            'peo' => 'peo_officers',
            'district_admin' => 'district_admins',
            'debs' => 'debs_officers',
        ];
        $table = $tableMap[$role];
        $stmt = $pdo->prepare("SELECT * FROM `{$table}` WHERE LOWER(`email`) = LOWER(:email) OR `phone_number` = :phone LIMIT 1");
        $stmt->execute([':email' => $identity, ':phone' => $identity]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, (string) $user['password_hash'])) {
            http_response_code(401);
            echo json_encode(['error' => 'Invalid credentials for selected role.']);
            exit;
        }

        if (isset($user['is_active']) && (int) $user['is_active'] !== 1) {
            http_response_code(403);
            echo json_encode(['error' => 'This account is currently deactivated.']);
            exit;
        }

        session_regenerate_id(true);
        $_SESSION['edulincore_auth'] = [
            'role' => $role,
            'entityId' => (int) $user['id'],
            'schoolId' => null,
        ];

        echo json_encode([
            'success' => true,
            'portalSession' => [
                'role' => $role,
                'schoolId' => null,
                'district' => $user['district'] ?? null,
                'province' => $user['province'] ?? null,
                'entityId' => (int) $user['id'],
                'isDemo' => isset($user['is_demo']) && (int) $user['is_demo'] === 1,
                'profile' => [
                    'id' => (int) $user['id'],
                    'fullName' => $user['full_name'],
                    'email' => $user['email'],
                    'officeTitle' => $user['office_title'] ?? ($user['role_label'] ?? ''),
                    'requiresReset' => (int) ($user['requires_reset'] ?? 0),
                ],
            ],
        ]);
        exit;
    }

    // School-level roles require either schoolId or schoolName
    if ($schoolId !== null) {
        $schoolStmt = $pdo->prepare('SELECT * FROM `schools` WHERE `id` = :id AND `is_deleted` = 0 LIMIT 1');
        $schoolStmt->execute([':id' => $schoolId]);
    } elseif ($schoolName !== '') {
        $schoolStmt = $pdo->prepare('SELECT * FROM `schools` WHERE LOWER(`school_name`) = LOWER(:name) AND `is_deleted` = 0 LIMIT 1');
        $schoolStmt->execute([':name' => $schoolName]);
    } else {
        http_response_code(400);
        echo json_encode(['error' => 'School selection (schoolId or schoolName) is required for school logins.']);
        exit;
    }

    $school = $schoolStmt->fetch();
    if (!$school) {
        http_response_code(404);
        echo json_encode(['error' => 'School not found in edulincore_db.']);
        exit;
    }

    if ($role === 'student') {
        $stmt = $pdo->prepare(
            'SELECT * FROM `students` WHERE `school_id` = :sid AND (LOWER(`student_id_number`) = LOWER(:idnum) OR LOWER(`full_name`) = LOWER(:fname)) LIMIT 1'
        );
        $stmt->execute([
            ':sid' => (int) $school['id'],
            ':idnum' => $identity,
            ':fname' => $identity,
        ]);
        $student = $stmt->fetch();
        if (!$student) {
            http_response_code(401);
            echo json_encode(['error' => 'Student record not found in this school.']);
            exit;
        }

        session_regenerate_id(true);
        $_SESSION['edulincore_auth'] = [
            'role' => 'student',
            'entityId' => (int) $student['id'],
            'schoolId' => (int) $school['id'],
        ];

        echo json_encode([
            'success' => true,
            'portalSession' => [
                'role' => 'student',
                'schoolId' => (int) $school['id'],
                'schoolName' => $school['school_name'],
                'schoolLevel' => $school['school_level'],
                'district' => $school['district'],
                'province' => $school['province'],
                'entityId' => (int) $student['id'],
                'isDemo' => (int) $school['is_demo'] === 1,
                'isSuspended' => (int) $school['is_suspended'] === 1,
                'profile' => [
                    'id' => (int) $student['id'],
                    'fullName' => $student['full_name'],
                    'studentIdNumber' => $student['student_id_number'],
                    'gender' => $student['gender'],
                ],
            ],
        ]);
        exit;
    }

    $schoolTableMap = [
        'headteacher' => 'headteachers',
        'school_it' => 'school_it',
        'teacher' => 'teachers',
        'parent' => 'parents',
    ];
    $table = $schoolTableMap[$role];

    $stmt = $pdo->prepare(
        "SELECT * FROM `{$table}` WHERE `school_id` = :sid AND (LOWER(`email`) = LOWER(:email) OR `phone_number` = :phone)"
    );
    $stmt->execute([
        ':sid' => (int) $school['id'],
        ':email' => $identity,
        ':phone' => $identity,
    ]);
    $candidates = $stmt->fetchAll();

    $matched = null;
    foreach ($candidates as $candidate) {
        if (password_verify($password, (string) $candidate['password_hash'])) {
            $matched = $candidate;
            break;
        }
    }

    if (!$matched) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid credentials for selected school role.']);
        exit;
    }

    if (isset($matched['is_active']) && (int) $matched['is_active'] !== 1) {
        http_response_code(403);
        echo json_encode(['error' => 'This account has been deactivated.']);
        exit;
    }

    session_regenerate_id(true);
    $_SESSION['edulincore_auth'] = [
        'role' => $role,
        'entityId' => (int) $matched['id'],
        'schoolId' => (int) $school['id'],
    ];

    echo json_encode([
        'success' => true,
        'portalSession' => [
            'role' => $role,
            'schoolId' => (int) $school['id'],
            'schoolName' => $school['school_name'],
            'schoolLevel' => $school['school_level'],
            'district' => $school['district'],
            'province' => $school['province'],
            'entityId' => (int) $matched['id'],
            'isDemo' => (int) $school['is_demo'] === 1,
            'isSuspended' => (int) $school['is_suspended'] === 1,
            'profile' => [
                'id' => (int) $matched['id'],
                'fullName' => $matched['full_name'],
                'email' => $matched['email'],
                'requiresReset' => (int) ($matched['requires_reset'] ?? 0),
            ],
        ],
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Authentication service error.']);
}
