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
$isAdmin = isAdmin($pdo, $studentId);

switch ($method) {
    case 'GET':
        $target_id = isset($_GET['student_id']) && ctype_digit((string) $_GET['student_id']) ? (int) $_GET['student_id'] : null;
        
        if ($id) {
            $stmt = $pdo->prepare("
                SELECT r.*, s.name as reviewer_name 
                FROM ratings r
                JOIN students s ON r.reviewer_id = s.id
                WHERE r.id = ?
            ");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Rating not found']);
            }
        } else if ($target_id) {
            $stmt = $pdo->prepare("
                SELECT r.*, s.name as reviewer_name 
                FROM ratings r
                JOIN students s ON r.reviewer_id = s.id
                WHERE r.student_id = ?
                ORDER BY r.created_at DESC
            ");
            $stmt->execute([$target_id]);
            echo json_encode($stmt->fetchAll());
        } else {
            http_response_code(400);
            echo json_encode(['error' => 'student_id parameter required']);
        }
        break;

    case 'POST':
        if (empty($data['student_id']) || empty($data['rating'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Student ID and rating are required']);
            exit;
        }
        
        if ($data['student_id'] == $studentId) {
            http_response_code(400);
            echo json_encode(['error' => 'You cannot rate yourself']);
            exit;
        }
        
        $rating = (int) $data['rating'];
        if ($rating < 1 || $rating > 5) {
            http_response_code(400);
            echo json_encode(['error' => 'Rating must be between 1 and 5']);
            exit;
        }
        
        // Check if user already rated this student
        $stmt = $pdo->prepare("SELECT id FROM ratings WHERE student_id = ? AND reviewer_id = ?");
        $stmt->execute([$data['student_id'], $studentId]);
        if ($stmt->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'You have already rated this student']);
            exit;
        }
        
        $stmt = $pdo->prepare("
            INSERT INTO ratings (student_id, reviewer_id, rating, review) 
            VALUES (?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['student_id'],
            $studentId,
            $rating,
            $data['review'] ?? null
        ]);
        
        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Rating submitted successfully'
        ]);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Rating ID required']);
            exit;
        }
        
        // Only admin can delete ratings
        if (!$isAdmin) {
            http_response_code(403);
            echo json_encode(['error' => 'Admin access required to delete ratings']);
            exit;
        }
        
        $stmt = $pdo->prepare("DELETE FROM ratings WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Rating deleted successfully']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>