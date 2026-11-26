<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/admin_helpers.php';

$method = $_SERVER['REQUEST_METHOD'];
$data = getJsonBody();
$action = $_GET['action'] ?? '';

if ($method !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

switch ($action) {
    case 'login':
        if (empty($data['email']) || empty($data['password'])) {
            respond(['error' => 'Email and password are required'], 400);
        }

        $stmt = $pdo->prepare("SELECT * FROM admins WHERE email = ? AND is_active = 1 LIMIT 1");
        $stmt->execute([$data['email']]);
        $admin = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$admin || !password_verify($data['password'], $admin['password'])) {
            respond(['error' => 'Invalid email or password'], 401);
        }

        // Generate new token
        $token = bin2hex(random_bytes(32));
        $tokenExpiry = date('Y-m-d H:i:s', strtotime('+7 days'));

        $upd = $pdo->prepare("UPDATE admins SET token = ?, token_expiry = ?, last_login = NOW() WHERE id = ?");
        $upd->execute([$token, $tokenExpiry, $admin['id']]);

        logAdminAction($pdo, $admin['id'], 'LOGIN', 'Admin logged in');

        respond([
            'success' => true,
            'message' => 'Admin login successful',
            'data' => [
                'id' => $admin['id'],
                'name' => $admin['name'],
                'email' => $admin['email'],
                'employee_id' => $admin['employee_id'],
                'department' => $admin['department'],
                'profile_image' => $admin['profile_image'],
                'role' => 'admin',
                'token' => $token
            ]
        ]);
        break;

    case 'logout':
        $admin = authenticateAdmin($pdo);
        $pdo->prepare("UPDATE admins SET token = NULL, token_expiry = NULL WHERE id = ?")
            ->execute([$admin['id']]);
        logAdminAction($pdo, $admin['id'], 'LOGOUT');
        respond(['success' => true, 'message' => 'Logged out successfully']);
        break;

    case 'me':
        $admin = authenticateAdmin($pdo);
        respond(['success' => true, 'data' => $admin]);
        break;

    default:
        respond(['error' => 'Invalid action'], 404);
}
?>