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
            $stmt = $pdo->prepare("
                SELECT j.*, p.company_name as partner_name, p.website as partner_website
                FROM job_listings j
                JOIN industry_partners p ON j.industry_partner_id = p.id
                WHERE j.id = ?
            ");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                // Check if this student already applied
                $check = $pdo->prepare("SELECT id, status FROM job_applications WHERE job_listing_id = ? AND student_id = ?");
                $check->execute([$id, $studentId]);
                $application = $check->fetch();
                $result['has_applied'] = $application ? true : false;
                $result['application_status'] = $application ? $application['status'] : null;
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Job not found']);
            }
        } else {
            $sql = "
                SELECT j.*, p.company_name as partner_name
                FROM job_listings j
                JOIN industry_partners p ON j.industry_partner_id = p.id
                WHERE j.is_active = 1
            ";
            $params = [];

            if (isset($_GET['partner_id']) && ctype_digit((string) $_GET['partner_id'])) {
                $sql .= " AND j.industry_partner_id = ?";
                $params[] = (int) $_GET['partner_id'];
            }
            if (isset($_GET['search']) && !empty($_GET['search'])) {
                $sql .= " AND (j.title LIKE ? OR j.description LIKE ?)";
                $search = '%' . $_GET['search'] . '%';
                $params[] = $search;
                $params[] = $search;
            }

            $sql .= " ORDER BY j.created_at DESC";

            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            echo json_encode($stmt->fetchAll());
        }
        break;

    case 'POST':
    case 'PUT':
    case 'DELETE':
        http_response_code(403);
        echo json_encode(['error' => 'Admin access required']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>