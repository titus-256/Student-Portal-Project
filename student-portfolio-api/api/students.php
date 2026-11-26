<?php
// Include database connection
require_once __DIR__ . '/../config/database.php';

// Authentication function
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

// Initialize request variables
$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && ctype_digit((string) $_GET['id']) ? (int) $_GET['id'] : null;
$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) $data = [];

$studentId = authenticate($pdo);

switch ($method) {
    case 'GET':
        // NEW: Add this block at the top
        $action = $_GET['action'] ?? '';
        if ($action === 'directory') {
            $search = $_GET['search'] ?? '';
            $sql = "SELECT id, name, student_id, department, year, profile_image, cover_image, bio 
                    FROM students WHERE enrollment_status = 'Active'";
            $params = [];
            
            if (!empty($search)) {
                $sql .= " AND (name LIKE ? OR student_id LIKE ? OR department LIKE ?)";
                $s = '%' . $search . '%';
                $params[] = $s;
                $params[] = $s;
                $params[] = $s;
            }
            
            $sql .= " ORDER BY name LIMIT 50";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            echo json_encode($stmt->fetchAll());
            exit;
        }
        
        
    case 'GET':
        if ($id) {
            $stmt = $pdo->prepare("SELECT * FROM students WHERE id = ?");
            $stmt->execute([$id]);
            $student = $stmt->fetch();
            
            if ($student) {
                $stmt = $pdo->prepare("SELECT * FROM skills WHERE student_id = ?");
                $stmt->execute([$id]);
                $student['skills'] = $stmt->fetchAll();
                
                $stmt = $pdo->prepare("SELECT * FROM projects WHERE student_id = ?");
                $stmt->execute([$id]);
                $student['projects'] = $stmt->fetchAll();
                
                $stmt = $pdo->prepare("SELECT * FROM education WHERE student_id = ?");
                $stmt->execute([$id]);
                $student['education'] = $stmt->fetchAll();
                
                $stmt = $pdo->prepare("SELECT * FROM experience WHERE student_id = ?");
                $stmt->execute([$id]);
                $student['experience'] = $stmt->fetchAll();
                
                echo json_encode($student);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Student not found']);
            }
        } else {
            $stmt = $pdo->query("SELECT id, name, email, student_id, department, year, profile_image, cover_image, bio FROM students");
            echo json_encode($stmt->fetchAll());
        }
        break;
        
    case 'PUT':
        if (!$id || $id != $studentId) {
            http_response_code(403);
            echo json_encode(['error' => 'You can only update your own profile']);
            exit();
        }
        
        $fields = [];
        $params = [];
        $allowedFields = ['name', 'department', 'year', 'bio', 'profile_image', 'cover_image'];
        foreach ($allowedFields as $field) {
            if (isset($data[$field])) {
                $fields[] = "$field = ?";
                $params[] = $data[$field];
            }
        }
        
        if (empty($fields)) {
            http_response_code(400);
            echo json_encode(['error' => 'No fields to update']);
            exit();
        }
        
        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE students SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        
        echo json_encode(['success' => true, 'message' => 'Profile updated successfully']);
        break;
        
    case 'DELETE':
        if (!$id || $id != $studentId) {
            http_response_code(403);
            echo json_encode(['error' => 'You can only delete your own profile']);
            exit();
        }
        
        $stmt = $pdo->prepare("DELETE FROM students WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Profile deleted successfully']);
        break;
        
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>