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

// Only admin can manage courses
if (!isAdmin($pdo, $studentId)) {
    http_response_code(403);
    echo json_encode(['error' => 'Admin access required']);
    exit();
}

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
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Course not found']);
            }
        } else {
            $trade_id = isset($_GET['trade_id']) && ctype_digit((string) $_GET['trade_id']) ? (int) $_GET['trade_id'] : null;
            $sql = "
                SELECT c.*, t.name as trade_name 
                FROM courses c 
                LEFT JOIN trade_categories t ON c.trade_category_id = t.id 
                WHERE c.is_active = 1
            ";
            if ($trade_id) {
                $sql .= " AND c.trade_category_id = ?";
            }
            $sql .= " ORDER BY c.name";
            
            $stmt = $pdo->prepare($sql);
            if ($trade_id) {
                $stmt->execute([$trade_id]);
            } else {
                $stmt->execute();
            }
            echo json_encode($stmt->fetchAll());
        }
        break;

    case 'POST':
        if (empty($data['name']) || empty($data['code']) || empty($data['trade_category_id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Name, code, and trade category are required']);
            exit;
        }
        
        // Check if code already exists
        $stmt = $pdo->prepare("SELECT id FROM courses WHERE code = ?");
        $stmt->execute([$data['code']]);
        if ($stmt->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'Course code already exists']);
            exit;
        }
        
        $stmt = $pdo->prepare("
            INSERT INTO courses (
                trade_category_id, name, code, description, 
                duration_weeks, level, tuition_fee, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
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
        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Course added successfully'
        ]);
        break;

    case 'PUT':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Course ID required']);
            exit;
        }
        
        $fields = [];
        $params = [];
        $allowed = ['trade_category_id', 'name', 'code', 'description', 'duration_weeks', 'level', 'tuition_fee', 'is_active'];
        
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
        $stmt = $pdo->prepare("UPDATE courses SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        echo json_encode(['success' => true, 'message' => 'Course updated successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Course ID required']);
            exit;
        }
        
        // Check if course has students enrolled
        $stmt = $pdo->prepare("SELECT id FROM students WHERE course_id = ? LIMIT 1");
        $stmt->execute([$id]);
        if ($stmt->fetch()) {
            http_response_code(400);
            echo json_encode(['error' => 'Cannot delete: Course has enrolled students']);
            exit;
        }
        
        $stmt = $pdo->prepare("DELETE FROM courses WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Course deleted successfully']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>