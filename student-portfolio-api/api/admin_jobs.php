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
                SELECT j.*, p.company_name as partner_name
                FROM job_listings j
                JOIN industry_partners p ON j.industry_partner_id = p.id
                WHERE j.id = ?
            ");
            $stmt->execute([$id]);
            $job = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$job) respond(['error' => 'Job not found'], 404);
            respond($job);
        } else {
            $stmt = $pdo->prepare("
                SELECT j.*, p.company_name as partner_name,
                       (SELECT COUNT(*) FROM job_applications WHERE job_listing_id = j.id) as application_count
                FROM job_listings j
                JOIN industry_partners p ON j.industry_partner_id = p.id
                ORDER BY j.created_at DESC
            ");
            $stmt->execute();
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        if (empty($data['title']) || empty($data['industry_partner_id'])) {
            respond(['error' => 'Title and partner are required'], 400);
        }
        $stmt = $pdo->prepare("
            INSERT INTO job_listings 
            (industry_partner_id, title, description, requirements, location, employment_type, salary_range, application_deadline, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['industry_partner_id'],
            $data['title'],
            $data['description'] ?? null,
            $data['requirements'] ?? null,
            $data['location'] ?? null,
            $data['employment_type'] ?? 'Internship',
            $data['salary_range'] ?? null,
            $data['application_deadline'] ?? null,
            $data['is_active'] ?? 1
        ]);
        logAdminAction($pdo, $admin['id'], 'CREATE_JOB', "Created job: {$data['title']}");
        respond(['success' => true, 'id' => $pdo->lastInsertId(), 'message' => 'Job listing created']);
        break;

    case 'PUT':
        if (!$id) respond(['error' => 'Job ID required'], 400);
        $allowed = ['title','description','requirements','location','employment_type','salary_range','application_deadline','is_active'];
        $fields = []; $params = [];
        foreach ($allowed as $f) {
            if (array_key_exists($f, $data)) { $fields[] = "$f = ?"; $params[] = $data[$f]; }
        }
        if (empty($fields)) respond(['error' => 'No fields to update'], 400);
        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE job_listings SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        logAdminAction($pdo, $admin['id'], 'UPDATE_JOB', "Updated job #$id");
        respond(['success' => true, 'message' => 'Job updated']);
        break;

    case 'DELETE':
        if (!$id) respond(['error' => 'Job ID required'], 400);
        $stmt = $pdo->prepare("DELETE FROM job_listings WHERE id = ?");
        $stmt->execute([$id]);
        logAdminAction($pdo, $admin['id'], 'DELETE_JOB', "Deleted job #$id");
        respond(['success' => true, 'message' => 'Job deleted']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>