<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/admin_helpers.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && ctype_digit((string) $_GET['id']) ? (int) $_GET['id'] : null;
$data = getJsonBody();

$admin = authenticateAdmin($pdo);

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $pdo->prepare("SELECT * FROM system_settings WHERE id = ?");
            $stmt->execute([$id]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$row) respond(['error' => 'Setting not found'], 404);
            respond($row);
        } else {
            $stmt = $pdo->prepare("SELECT * FROM system_settings ORDER BY setting_key");
            $stmt->execute();
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        if (empty($data['setting_key'])) {
            respond(['error' => 'Setting key is required'], 400);
        }
        $check = $pdo->prepare("SELECT id FROM system_settings WHERE setting_key = ?");
        $check->execute([$data['setting_key']]);
        if ($check->fetch()) respond(['error' => 'Setting key already exists'], 409);

        $stmt = $pdo->prepare("
            INSERT INTO system_settings (setting_key, setting_value, description)
            VALUES (?, ?, ?)
        ");
        $stmt->execute([
            $data['setting_key'],
            $data['setting_value'] ?? null,
            $data['description'] ?? null
        ]);

        logAdminAction($pdo, $admin['id'], 'CREATE_SETTING', "Added: {$data['setting_key']}");
        respond(['success' => true, 'id' => $pdo->lastInsertId(), 'message' => 'Setting added']);
        break;

    case 'PUT':
        if (!$id) respond(['error' => 'Setting ID required'], 400);
        $allowed = ['setting_value', 'description'];
        $fields = []; $params = [];
        foreach ($allowed as $f) {
            if (array_key_exists($f, $data)) {
                $fields[] = "$f = ?";
                $params[] = $data[$f];
            }
        }
        if (empty($fields)) respond(['error' => 'No fields to update'], 400);
        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE system_settings SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);

        logAdminAction($pdo, $admin['id'], 'UPDATE_SETTING', "Updated setting #$id");
        respond(['success' => true, 'message' => 'Setting updated']);
        break;

    case 'DELETE':
        if (!$id) respond(['error' => 'Setting ID required'], 400);
        $stmt = $pdo->prepare("DELETE FROM system_settings WHERE id = ?");
        $stmt->execute([$id]);
        logAdminAction($pdo, $admin['id'], 'DELETE_SETTING', "Deleted setting #$id");
        respond(['success' => true, 'message' => 'Setting deleted']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>