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
            $stmt = $pdo->prepare("SELECT * FROM experience WHERE id = ? AND student_id = ?");
            $stmt->execute([$id, $studentId]);
            $experience = $stmt->fetch();
            if ($experience) {
                echo json_encode($experience);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Experience not found']);
            }
        } else {
            $stmt = $pdo->prepare("SELECT * FROM experience WHERE student_id = ? ORDER BY start_date DESC");
            $stmt->execute([$studentId]);
            echo json_encode($stmt->fetchAll());
        }
        break;

    case 'POST':
        if (empty($data['company']) || empty($data['position'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Company and position are required']);
            exit;
        }
        $stmt = $pdo->prepare("INSERT INTO experience (student_id, company, position, description, start_date, end_date, current) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $studentId,
            $data['company'],
            $data['position'],
            $data['description'] ?? '',
            $data['start_date'] ?? null,
            $data['end_date'] ?? null,
            $data['current'] ?? false
        ]);
        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId(), 'message' => 'Experience added successfully']);
        break;

    case 'PUT':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Experience ID required']);
            exit;
        }
        $allowed = ['company', 'position', 'description', 'start_date', 'end_date', 'current'];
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
        $stmt = $pdo->prepare("UPDATE experience SET " . implode(', ', $fields) . " WHERE id = ? AND student_id = ?");
        $stmt->execute($params);
        echo json_encode(['success' => true, 'message' => 'Experience updated successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Experience ID required']);
            exit;
        }
        $stmt = $pdo->prepare("DELETE FROM experience WHERE id = ? AND student_id = ?");
        $stmt->execute([$id, $studentId]);
        echo json_encode(['success' => true, 'message' => 'Experience deleted successfully']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>