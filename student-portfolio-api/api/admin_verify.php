<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/admin_helpers.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && ctype_digit((string) $_GET['id']) ? (int) $_GET['id'] : null;
$data = getJsonBody();
$type = $_GET['type'] ?? 'certification'; // 'certification' or 'achievement'

$admin = authenticateAdmin($pdo);

// Validate type
if (!in_array($type, ['certification', 'achievement'])) {
    respond(['error' => 'Invalid type'], 400);
}

$table = $type === 'certification' ? 'certifications' : 'achievements';

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $pdo->prepare("
                SELECT t.*, s.name as student_name, s.student_id, s.email as student_email,
                       s.profile_image as student_image
                FROM $table t
                JOIN students s ON t.student_id = s.id
                WHERE t.id = ?
            ");
            $stmt->execute([$id]);
            $item = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$item) respond(['error' => ucfirst($type) . ' not found'], 404);
            respond($item);
        } else {
            $verified = $_GET['verified'] ?? '';
            $sql = "
                SELECT t.*, s.name as student_name, s.student_id
                FROM $table t
                JOIN students s ON t.student_id = s.id
                WHERE 1=1
            ";
            $params = [];
            if ($verified !== '') {
                $sql .= " AND t.is_verified = ?";
                $params[] = (int)$verified;
            }
            $sql .= " ORDER BY t.is_verified ASC, t.created_at DESC";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'PUT':
        if (!$id) respond(['error' => 'ID required'], 400);

        // Only allow is_verified toggle
        if (!isset($data['is_verified'])) {
            respond(['error' => 'is_verified is required'], 400);
        }

        $stmt = $pdo->prepare("UPDATE $table SET is_verified = ? WHERE id = ?");
        $stmt->execute([$data['is_verified'] ? 1 : 0, $id]);

        logAdminAction($pdo, $admin['id'], 'VERIFY_' . strtoupper($type), 
            ($data['is_verified'] ? 'Verified' : 'Unverified') . " $type #$id");

        respond([
            'success' => true,
            'message' => ucfirst($type) . ' ' . ($data['is_verified'] ? 'verified' : 'unverified')
        ]);
        break;

    case 'DELETE':
        if (!$id) respond(['error' => 'ID required'], 400);
        $stmt = $pdo->prepare("DELETE FROM $table WHERE id = ?");
        $stmt->execute([$id]);
        logAdminAction($pdo, $admin['id'], 'DELETE_' . strtoupper($type), "Deleted $type #$id");
        respond(['success' => true, 'message' => ucfirst($type) . ' deleted']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>