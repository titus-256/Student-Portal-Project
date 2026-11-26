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
                SELECT c.*, t.name as trade_name
                FROM courses c
                LEFT JOIN trade_categories t ON c.trade_category_id = t.id
                WHERE c.id = ?
            ");
            $stmt->execute([$id]);
            $course = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$course) respond(['error' => 'Course not found'], 404);
            respond($course);
        } else {
            $stmt = $pdo->prepare("
                SELECT c.*, t.name as trade_name, t.icon as trade_icon
                FROM courses c
                LEFT JOIN trade_categories t ON c.trade_category_id = t.id
                ORDER BY c.name
            ");
            $stmt->execute();
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        if (empty($data['name']) || empty($data['code']) || empty($data['trade_category_id'])) {
            respond(['error' => 'Name, code, and trade are required'], 400);
        }
        $stmt = $pdo->prepare("SELECT id FROM courses WHERE code = ?");
        $stmt->execute([$data['code']]);
        if ($stmt->fetch()) respond(['error' => 'Course code already exists'], 409);

        $stmt = $pdo->prepare("
            INSERT INTO courses (trade_category_id, name, code, description, duration_weeks, level, tuition_fee, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['trade_category_id'],
            $data['name'],
            $data['code'],
            $data['description'] ?? null,
            $data['duration_weeks'] ?? 0,
            $data['level'] ?? 'Certificate',
            $data['tuition_fee'] ?? 0.00,
            $data['is_active'] ?? 1
        ]);
        logAdminAction($pdo, $admin['id'], 'CREATE_COURSE', "Created course: {$data['name']}");
        respond(['success' => true, 'id' => $pdo->lastInsertId(), 'message' => 'Course added successfully']);
        break;

    case 'PUT':
        if (!$id) respond(['error' => 'Course ID required'], 400);
        $allowed = ['trade_category_id', 'name', 'code', 'description', 'duration_weeks', 'level', 'tuition_fee', 'is_active'];
        $fields = []; $params = [];
        foreach ($allowed as $f) {
            if (array_key_exists($f, $data)) { $fields[] = "$f = ?"; $params[] = $data[$f]; }
        }
        if (empty($fields)) respond(['error' => 'No fields to update'], 400);
        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE courses SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        logAdminAction($pdo, $admin['id'], 'UPDATE_COURSE', "Updated course #$id");
        respond(['success' => true, 'message' => 'Course updated successfully']);
        break;

    case 'DELETE':
        if (!$id) respond(['error' => 'Course ID required'], 400);
        $stmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM students WHERE course_id = ?");
        $stmt->execute([$id]);
        if ((int)$stmt->fetch()['cnt'] > 0) respond(['error' => 'Cannot delete: students are enrolled'], 400);
        $stmt = $pdo->prepare("DELETE FROM courses WHERE id = ?");
        $stmt->execute([$id]);
        logAdminAction($pdo, $admin['id'], 'DELETE_COURSE', "Deleted course #$id");
        respond(['success' => true, 'message' => 'Course deleted successfully']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>