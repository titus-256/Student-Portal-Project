<?php
require_once __DIR__ . '/../config/database.php';

function getAuthToken() {
    $headers = getallheaders();
    $token = '';
    foreach ($headers as $name => $value) {
        if (strtolower($name) === 'authorization') {
            $token = trim($value);
            break;
        }
    }
    if (stripos($token, 'Bearer ') === 0) {
        $token = trim(substr($token, 7));
    }
    return $token;
}

function authenticateAdmin($pdo) {
    $token = getAuthToken();

    if (empty($token)) {
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required']);
        exit;
    }

    $stmt = $pdo->prepare("
        SELECT id, name, email, employee_id, department, profile_image 
        FROM admins 
        WHERE token = ? AND token_expiry > NOW() AND is_active = 1 
        LIMIT 1
    ");
    $stmt->execute([$token]);
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$admin) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid or expired admin token']);
        exit;
    }

    return $admin;
}

function logAdminAction($pdo, $adminId, $action, $description = null) {
    try {
        $stmt = $pdo->prepare("
            INSERT INTO activity_logs (student_id, action, description, ip_address, user_agent)
            VALUES (NULL, ?, ?, ?, ?)
        ");
        $stmt->execute([
            'ADMIN: ' . $action,
            $description ? '[Admin ' . $adminId . '] ' . $description : null,
            $_SERVER['REMOTE_ADDR'] ?? null,
            $_SERVER['HTTP_USER_AGENT'] ?? null
        ]);
    } catch (Exception $e) {
        // Silent fail — don't break the main request
    }
}

function respond($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function getJsonBody() {
    $raw = file_get_contents('php://input');
    if (empty($raw)) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}
?>