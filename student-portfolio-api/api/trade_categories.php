<?php
require_once __DIR__ . '/../config/database.php';

function authenticate($pdo) {
    $headers = getallheaders();
    $token = $headers['Authorization'] ?? '';
    if (!$token) {
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required']);
        exit();
    }
    $stmt = $pdo->prepare("SELECT id FROM students WHERE token = ? AND token_expiry > NOW()");
    $stmt->execute([$token]);
    $user = $stmt->fetch();
    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid or expired token']);
        exit();
    }
    return $user['id'];
}

function isAdmin($pdo, $user_id) {
    $stmt = $pdo->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch();
    return $user && $user['role'] === 'admin';
}

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && ctype_digit((string) $_GET['id']) ? (int) $_GET['id'] : null;
$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) $data = [];

$studentId = authenticate($pdo);

// Only admin can manage trade categories
if (!isAdmin($pdo, $studentId)) {
    http_response_code(403);
    echo json_encode(['error' => 'Admin access required']);
    exit();
}

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $pdo->prepare("SELECT * FROM trade_categories WHERE id = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Trade category not found']);
            }
        } else {
            $stmt = $pdo->prepare("SELECT * FROM trade_categories WHERE is_active = 1 ORDER BY name");
            $stmt->execute();
            echo json_encode($stmt->fetchAll());
        }
        break;

    case 'POST':
        if (empty($data['name']) || empty($data['code'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Name and code are required']);
            exit;
        }
        
        // Check if code already exists
        $stmt = $pdo->prepare("SELECT id FROM trade_categories WHERE code = ?");
        $stmt->execute([$data['code']]);
        if ($stmt->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'Trade code already exists']);
            exit;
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
        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Trade category added successfully'
        ]);
        break;

    case 'PUT':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Trade category ID required']);
            exit;
        }
        
        $fields = [];
        $params = [];
        $allowed = ['name', 'code', 'description', 'icon', 'is_active'];
        
        foreach ($allowed as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "$field = ?";
                $params[] = $data[$field];
            }
        }
        
        if (empty($fields)) {
            http_response_code(400);
            echo json_encode(['error' => 'No fields to update']);
            exit;
        }
        
        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE trade_categories SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        echo json_encode(['success' => true, 'message' => 'Trade category updated successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Trade category ID required']);
            exit;
        }
        
        // Check if trade is being used
        $stmt = $pdo->prepare("SELECT id FROM courses WHERE trade_category_id = ? LIMIT 1");
        $stmt->execute([$id]);
        if ($stmt->fetch()) {
            http_response_code(400);
            echo json_encode(['error' => 'Cannot delete: Trade has associated courses']);
            exit;
        }
        
        $stmt = $pdo->prepare("DELETE FROM trade_categories WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Trade category deleted successfully']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>