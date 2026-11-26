<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/admin_helpers.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && ctype_digit((string) $_GET['id']) ? (int) $_GET['id'] : null;
$data = getJsonBody();

$admin = authenticateAdmin($pdo);

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = $pdo->prepare("
                SELECT a.*, j.title as job_title, p.company_name as partner_name,
                       s.name as student_name, s.student_id, s.email as student_email,
                       s.profile_image as student_image
                FROM job_applications a
                JOIN job_listings j ON a.job_listing_id = j.id
                JOIN industry_partners p ON j.industry_partner_id = p.id
                JOIN students s ON a.student_id = s.id
                WHERE a.id = ?
            ");
            $stmt->execute([$id]);
            $app = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$app) respond(['error' => 'Application not found'], 404);
            respond($app);
        } else {
            $status = $_GET['status'] ?? '';
            $sql = "
                SELECT a.*, j.title as job_title, p.company_name as partner_name,
                       s.name as student_name, s.student_id
                FROM job_applications a
                JOIN job_listings j ON a.job_listing_id = j.id
                JOIN industry_partners p ON j.industry_partner_id = p.id
                JOIN students s ON a.student_id = s.id
                WHERE 1=1
            ";
            $params = [];
            if (!empty($status)) { $sql .= " AND a.status = ?"; $params[] = $status; }
            $sql .= " ORDER BY a.created_at DESC";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'PUT':
        if (!$id) respond(['error' => 'Application ID required'], 400);
        $allowed = ['status', 'interview_date', 'feedback'];
        $fields = []; $params = [];
        foreach ($allowed as $f) {
            if (array_key_exists($f, $data)) { $fields[] = "$f = ?"; $params[] = $data[$f]; }
        }
        if (empty($fields)) respond(['error' => 'No fields to update'], 400);
        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE job_applications SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        logAdminAction($pdo, $admin['id'], 'UPDATE_APPLICATION', "Updated application #$id");
        respond(['success' => true, 'message' => 'Application updated']);
        break;

    case 'DELETE':
        if (!$id) respond(['error' => 'Application ID required'], 400);
        $stmt = $pdo->prepare("DELETE FROM job_applications WHERE id = ?");
        $stmt->execute([$id]);
        logAdminAction($pdo, $admin['id'], 'DELETE_APPLICATION', "Deleted application #$id");
        respond(['success' => true, 'message' => 'Application deleted']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>