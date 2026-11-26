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

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && ctype_digit((string) $_GET['id']) ? (int) $_GET['id'] : null;
$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) $data = [];

$studentId = authenticate($pdo);

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $pdo->prepare("SELECT * FROM languages WHERE id = ? AND student_id = ?");
            $stmt->execute([$id, $studentId]);
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Language not found']);
            }
        } else {
            $stmt = $pdo->prepare("SELECT * FROM languages WHERE student_id = ? AND is_active = 1 ORDER BY language");
            $stmt->execute([$studentId]);
            echo json_encode($stmt->fetchAll());
        }
        break;

    case 'POST':
        if (empty($data['language'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Language is required']);
            exit;
        }
        $stmt = $pdo->prepare("
            INSERT INTO languages (student_id, language, proficiency_level, is_active) 
            VALUES (?, ?, ?, ?)
        ");
        $stmt->execute([
            $studentId,
            $data['language'],
            $data['proficiency_level'] ?? 'Beginner',
            $data['is_active'] ?? 1
        ]);
        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Language added successfully'
        ]);
        break;

    case 'PUT':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Language ID required']);
            exit;
        }
        $allowed = ['language', 'proficiency_level', 'is_active'];
        $fields = [];
        $params = [];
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
        $params[] = $studentId;
        $stmt = $pdo->prepare("UPDATE languages SET " . implode(', ', $fields) . " WHERE id = ? AND student_id = ?");
        $stmt->execute($params);
        echo json_encode(['success' => true, 'message' => 'Language updated successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Language ID required']);
            exit;
        }
        $stmt = $pdo->prepare("DELETE FROM languages WHERE id = ? AND student_id = ?");
        $stmt->execute([$id, $studentId]);
        echo json_encode(['success' => true, 'message' => 'Language deleted successfully']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>