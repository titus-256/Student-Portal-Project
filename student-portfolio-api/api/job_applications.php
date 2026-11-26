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
                SELECT a.*, j.title as job_title, p.company_name as partner_name
                FROM job_applications a
                JOIN job_listings j ON a.job_listing_id = j.id
                JOIN industry_partners p ON j.industry_partner_id = p.id
                WHERE a.id = ? AND a.student_id = ?
            ");
            $stmt->execute([$id, $studentId]);
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Application not found']);
            }
        } else {
            $stmt = $pdo->prepare("
                SELECT a.*, j.title as job_title, j.location as job_location,
                       j.employment_type, p.company_name as partner_name
                FROM job_applications a
                JOIN job_listings j ON a.job_listing_id = j.id
                JOIN industry_partners p ON j.industry_partner_id = p.id
                WHERE a.student_id = ?
                ORDER BY a.created_at DESC
            ");
            $stmt->execute([$studentId]);
            echo json_encode($stmt->fetchAll());
        }
        break;

    case 'POST':
        if (empty($data['job_listing_id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Job listing is required']);
            exit;
        }

        // Check if already applied
        $check = $pdo->prepare("SELECT id FROM job_applications WHERE job_listing_id = ? AND student_id = ?");
        $check->execute([$data['job_listing_id'], $studentId]);
        if ($check->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'You have already applied for this job']);
            exit;
        }

        $stmt = $pdo->prepare("
            INSERT INTO job_applications (job_listing_id, student_id, cover_letter, resume_url, status)
            VALUES (?, ?, ?, ?, 'Pending')
        ");
        $stmt->execute([
            $data['job_listing_id'],
            $studentId,
            $data['cover_letter'] ?? null,
            $data['resume_url'] ?? null
        ]);
        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Application submitted successfully'
        ]);
        break;

    case 'PUT':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Application ID required']);
            exit;
        }

        // Students can only cancel their own pending applications
        $stmt = $pdo->prepare("SELECT status FROM job_applications WHERE id = ? AND student_id = ?");
        $stmt->execute([$id, $studentId]);
        $app = $stmt->fetch();

        if (!$app) {
            http_response_code(404);
            echo json_encode(['error' => 'Application not found']);
            exit;
        }
        if ($app['status'] !== 'Pending') {
            http_response_code(400);
            echo json_encode(['error' => 'Only pending applications can be modified']);
            exit;
        }
        if (!isset($data['status']) || $data['status'] !== 'Cancelled') {
            http_response_code(400);
            echo json_encode(['error' => 'You can only cancel applications']);
            exit;
        }

        $stmt = $pdo->prepare("UPDATE job_applications SET status = 'Cancelled' WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Application cancelled']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Application ID required']);
            exit;
        }

        $stmt = $pdo->prepare("SELECT status FROM job_applications WHERE id = ? AND student_id = ?");
        $stmt->execute([$id, $studentId]);
        $app = $stmt->fetch();

        if (!$app) {
            http_response_code(404);
            echo json_encode(['error' => 'Application not found']);
            exit;
        }
        if ($app['status'] !== 'Pending') {
            http_response_code(400);
            echo json_encode(['error' => 'Only pending applications can be deleted']);
            exit;
        }

        $stmt = $pdo->prepare("DELETE FROM job_applications WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Application withdrawn']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>