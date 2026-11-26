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
                SELECT e.*, t.name as trade_name, t.icon as trade_icon
                FROM equipment e
                LEFT JOIN trade_categories t ON e.trade_category_id = t.id
                WHERE e.id = ?
            ");
            $stmt->execute([$id]);
            $eq = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$eq) respond(['error' => 'Equipment not found'], 404);
            respond($eq);
        } else {
            $stmt = $pdo->prepare("
                SELECT e.*, t.name as trade_name, t.icon as trade_icon,
                       (SELECT COUNT(*) FROM equipment_reservations 
                        WHERE equipment_id = e.id AND status IN ('Pending','Approved') 
                        AND end_time > NOW()) as active_reservations
                FROM equipment e
                LEFT JOIN trade_categories t ON e.trade_category_id = t.id
                ORDER BY e.name
            ");
            $stmt->execute();
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        if (empty($data['name']) || empty($data['trade_category_id'])) {
            respond(['error' => 'Name and trade are required'], 400);
        }
        $stmt = $pdo->prepare("
            INSERT INTO equipment (`name`, trade_category_id, model, serial_number, `condition`, status, location, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['name'],
            $data['trade_category_id'],
            $data['model'] ?? null,
            $data['serial_number'] ?? null,
            $data['condition'] ?? 'Good',
            $data['status'] ?? 'Available',
            $data['location'] ?? null,
            $data['is_active'] ?? 1
        ]);
        logAdminAction($pdo, $admin['id'], 'CREATE_EQUIPMENT', "Added equipment: {$data['name']}");
        respond(['success' => true, 'id' => $pdo->lastInsertId(), 'message' => 'Equipment added']);
        break;

    case 'PUT':
        if (!$id) respond(['error' => 'Equipment ID required'], 400);
        $allowed = ['name', 'trade_category_id', 'model', 'serial_number', 'condition', 'status', 'location', 'is_active'];
        $fields = []; $params = [];
        foreach ($allowed as $f) {
            if (array_key_exists($f, $data)) { 
                $fields[] = ($f === 'condition') ? "`condition` = ?" : "$f = ?"; 
                $params[] = $data[$f]; 
            }
        }
        if (empty($fields)) respond(['error' => 'No fields to update'], 400);
        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE equipment SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        logAdminAction($pdo, $admin['id'], 'UPDATE_EQUIPMENT', "Updated equipment #$id");
        respond(['success' => true, 'message' => 'Equipment updated']);
        break;

    case 'DELETE':
        if (!$id) respond(['error' => 'Equipment ID required'], 400);
        $stmt = $pdo->prepare("DELETE FROM equipment WHERE id = ?");
        $stmt->execute([$id]);
        logAdminAction($pdo, $admin['id'], 'DELETE_EQUIPMENT', "Deleted equipment #$id");
        respond(['success' => true, 'message' => 'Equipment deleted']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>