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
                SELECT tc.*,
                       (SELECT COUNT(*) FROM courses WHERE trade_category_id = tc.id) as course_count,
                       (SELECT COUNT(*) FROM equipment WHERE trade_category_id = tc.id) as equipment_count
                FROM trade_categories tc
                WHERE tc.id = ?
            ");
            $stmt->execute([$id]);
            $trade = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$trade) {
                respond(['error' => 'Trade category not found'], 404);
            }
            respond($trade);
        } else {
            $stmt = $pdo->prepare("
                SELECT tc.*,
                       (SELECT COUNT(*) FROM courses WHERE trade_category_id = tc.id) as course_count,
                       (SELECT COUNT(*) FROM equipment WHERE trade_category_id = tc.id) as equipment_count
                FROM trade_categories tc
                ORDER BY tc.name
            ");
            $stmt->execute();
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        if (empty($data['name']) || empty($data['code'])) {
            respond(['error' => 'Name and code are required'], 400);
        }

        // Check code uniqueness
        $stmt = $pdo->prepare("SELECT id FROM trade_categories WHERE code = ?");
        $stmt->execute([$data['code']]);
        if ($stmt->fetch()) {
            respond(['error' => 'Trade code already exists'], 409);
        }

        $stmt = $pdo->prepare("
            INSERT INTO trade_categories (name, code, description, icon, is_active)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['name'],
            $data['code'],
            $data['description'] ?? null,
            $data['icon'] ?? null,
            $data['is_active'] ?? 1
        ]);

        $newId = $pdo->lastInsertId();
        logAdminAction($pdo, $admin['id'], 'CREATE_TRADE', "Created trade: {$data['name']}");

        respond([
            'success' => true,
            'id' => $newId,
            'message' => 'Trade category added successfully'
        ]);
        break;

    case 'PUT':
        if (!$id) {
            respond(['error' => 'Trade ID required'], 400);
        }

        $allowed = ['name', 'code', 'description', 'icon', 'is_active'];
        $fields = [];
        $params = [];

        foreach ($allowed as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "$field = ?";
                $params[] = $data[$field];
            }
        }

        if (empty($fields)) {
            respond(['error' => 'No fields to update'], 400);
        }

        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE trade_categories SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);

        logAdminAction($pdo, $admin['id'], 'UPDATE_TRADE', "Updated trade #$id");
        respond(['success' => true, 'message' => 'Trade category updated successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            respond(['error' => 'Trade ID required'], 400);
        }

        // Prevent delete if trade is in use
        $stmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM courses WHERE trade_category_id = ?");
        $stmt->execute([$id]);
        if ((int)$stmt->fetch()['cnt'] > 0) {
            respond(['error' => 'Cannot delete: trade has courses. Remove courses first.'], 400);
        }

        $stmt = $pdo->prepare("DELETE FROM trade_categories WHERE id = ?");
        $stmt->execute([$id]);

        logAdminAction($pdo, $admin['id'], 'DELETE_TRADE', "Deleted trade #$id");
        respond(['success' => true, 'message' => 'Trade category deleted successfully']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>