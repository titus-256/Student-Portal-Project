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
            $stmt = $pdo->prepare("SELECT * FROM achievements WHERE id = ? AND student_id = ?");
            $stmt->execute([$id, $studentId]);
            $achievement = $stmt->fetch();
            if ($achievement) {
                echo json_encode($achievement);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Achievement not found']);
            }
        } else {
            $stmt = $pdo->prepare("SELECT * FROM achievements WHERE student_id = ? ORDER BY issue_date DESC");
            $stmt->execute([$studentId]);
            echo json_encode($stmt->fetchAll());
        }
        break;

    case 'POST':
        if (empty($data['title'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Title is required']);
            exit;
        }
        $stmt = $pdo->prepare("
            INSERT INTO achievements 
            (student_id, title, description, achievement_type, issuer, issue_date, is_verified) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $studentId,
            $data['title'],
            $data['description'] ?? null,
            $data['achievement_type'] ?? 'Academic',
            $data['issuer'] ?? null,
            $data['issue_date'] ?? null,
            !empty($data['is_verified']) ? 1 : 0
        ]);
        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Achievement added successfully'
        ]);
        break;

    case 'PUT':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Achievement ID required']);
            exit;
        }
        $allowed = ['title', 'description', 'achievement_type', 'issuer', 'issue_date', 'is_verified'];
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
        $stmt = $pdo->prepare("UPDATE achievements SET " . implode(', ', $fields) . " WHERE id = ? AND student_id = ?");
        $stmt->execute($params);
        echo json_encode(['success' => true, 'message' => 'Achievement updated successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Achievement ID required']);
            exit;
        }
        $stmt = $pdo->prepare("DELETE FROM achievements WHERE id = ? AND student_id = ?");
        $stmt->execute([$id, $studentId]);
        echo json_encode(['success' => true, 'message' => 'Achievement deleted successfully']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>