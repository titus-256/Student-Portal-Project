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
            $stmt = $pdo->prepare("
                SELECT er.*, e.name as equipment_name, e.model,
                       s.name as student_name, s.student_id, s.email as student_email,
                       s.profile_image as student_image
                FROM equipment_reservations er
                JOIN equipment e ON er.equipment_id = e.id
                JOIN students s ON er.student_id = s.id
                WHERE er.id = ?
            ");
            $stmt->execute([$id]);
            $res = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$res) respond(['error' => 'Reservation not found'], 404);
            respond($res);
        } else {
            $status = $_GET['status'] ?? '';
            $sql = "
                SELECT er.*, e.name as equipment_name,
                       s.name as student_name, s.student_id
                FROM equipment_reservations er
                JOIN equipment e ON er.equipment_id = e.id
                JOIN students s ON er.student_id = s.id
                WHERE 1=1
            ";
            $params = [];
            if (!empty($status)) { $sql .= " AND er.status = ?"; $params[] = $status; }
            $sql .= " ORDER BY 
                     CASE er.status WHEN 'Pending' THEN 1 WHEN 'Approved' THEN 2 ELSE 3 END,
                     er.created_at DESC";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'PUT':
        if (!$id) respond(['error' => 'Reservation ID required'], 400);
        if (empty($data['status'])) respond(['error' => 'Status is required'], 400);
        $allowed = ['Pending', 'Approved', 'Denied', 'Completed', 'Cancelled'];
        if (!in_array($data['status'], $allowed)) respond(['error' => 'Invalid status'], 400);

        $stmt = $pdo->prepare("
            UPDATE equipment_reservations SET status = ?, approved_by = ? WHERE id = ?
        ");
        $stmt->execute([$data['status'], $admin['id'], $id]);

        logAdminAction($pdo, $admin['id'], 'UPDATE_RESERVATION', "Set reservation #$id to {$data['status']}");
        respond(['success' => true, 'message' => "Reservation {$data['status']}"]);
        break;

    case 'DELETE':
        if (!$id) respond(['error' => 'Reservation ID required'], 400);
        $stmt = $pdo->prepare("DELETE FROM equipment_reservations WHERE id = ?");
        $stmt->execute([$id]);
        logAdminAction($pdo, $admin['id'], 'DELETE_RESERVATION', "Deleted reservation #$id");
        respond(['success' => true, 'message' => 'Reservation deleted']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>