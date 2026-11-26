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
        $stmt = $pdo->prepare("SELECT * FROM skills WHERE student_id = ?");
        $stmt->execute([$studentId]);
        echo json_encode($stmt->fetchAll());
        break;

    case 'POST':
        if (empty($data['skill_name'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Skill name is required']);
            exit;
        }
        $stmt = $pdo->prepare("INSERT INTO skills (student_id, skill_name, proficiency_level) VALUES (?, ?, ?)");
        $stmt->execute([$studentId, $data['skill_name'], $data['proficiency_level'] ?? 1]);
        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId(), 'message' => 'Skill added successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Skill ID required']);
            exit;
        }
        $stmt = $pdo->prepare(         "DELETE FROM skills WHERE id = ? AND student_id = ?");
        $stmt->execute([$id, $studentId]);
        echo json_encode(['success' => true, 'message' => 'Skill deleted successfully']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>