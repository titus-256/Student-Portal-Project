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

// Only admin can manage system settings
if (!isAdmin($pdo, $studentId)) {
    http_response_code(403);
    echo json_encode(['error' => 'Admin access required']);
    exit();
}

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $pdo->prepare("SELECT * FROM system_settings WHERE id = ?");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Setting not found']);
            }
        } else {
            $key = isset($_GET['key']) ? $_GET['key'] : null;
            if ($key) {
                $stmt = $pdo->prepare("SELECT * FROM system_settings WHERE setting_key = ?");
                $stmt->execute([$key]);
                $result = $stmt->fetch();
                if ($result) {
                    echo json_encode($result);
                } else {
                    http_response_code(404);
                    echo json_encode(['error' => 'Setting not found']);
                }
            } else {
                $stmt = $pdo->prepare("SELECT * FROM system_settings ORDER BY setting_key");
                $stmt->execute();
                echo json_encode($stmt->fetchAll());
            }
        }
        break;

    case 'POST':
        if (empty($data['setting_key']) || !isset($data['setting_value'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Setting key and value are required']);
            exit;
        }
        
        // Check if key already exists
        $stmt = $pdo->prepare("SELECT id FROM system_settings WHERE setting_key = ?");
        $stmt->execute([$data['setting_key']]);
        if ($stmt->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'Setting key already exists']);
            exit;
        }
        
        $stmt = $pdo->prepare("
            INSERT INTO system_settings (setting_key, setting_value, description) 
            VALUES (?, ?, ?)
        ");
        $stmt->execute([
            $data['setting_key'],
            $data['setting_value'],
            $data['description'] ?? null
        ]);
        
        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Setting added successfully'
        ]);
        break;

    case 'PUT':
        if (!$id && !isset($data['setting_key'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Setting ID or key required']);
            exit;
        }
        
        if ($id) {
            $fields = [];
            $params = [];
            $allowed = ['setting_value', 'description'];
            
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
            $stmt = $pdo->prepare("UPDATE system_settings SET " . implode(', ', $fields) . " WHERE id = ?");
            $stmt->execute($params);
        } else {
            // Update by key
            if (!isset($data['setting_value'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Setting value required']);
                exit;
            }
            $stmt = $pdo->prepare("UPDATE system_settings SET setting_value = ? WHERE setting_key = ?");
            $stmt->execute([$data['setting_value'], $data['setting_key']]);
        }
        
        echo json_encode(['success' => true, 'message' => 'Setting updated successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Setting ID required']);
            exit;
        }
        
        $stmt = $pdo->prepare("DELETE FROM system_settings WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Setting deleted successfully']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>