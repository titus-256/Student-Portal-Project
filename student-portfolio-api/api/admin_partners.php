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
            $stmt = $pdo->prepare("SELECT * FROM industry_partners WHERE id = ?");
            $stmt->execute([$id]);
            $p = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$p) respond(['error' => 'Partner not found'], 404);
            respond($p);
        } else {
            $stmt = $pdo->prepare("
                SELECT p.*, 
                       (SELECT COUNT(*) FROM job_listings WHERE industry_partner_id = p.id) as job_count
                FROM industry_partners p
                ORDER BY p.company_name
            ");
            $stmt->execute();
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        if (empty($data['company_name'])) respond(['error' => 'Company name is required'], 400);
        $stmt = $pdo->prepare("
            INSERT INTO industry_partners 
            (company_name, contact_person, contact_email, contact_phone, address, industry_sector, website, partnership_type, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['company_name'],
            $data['contact_person'] ?? null,
            $data['contact_email'] ?? null,
            $data['contact_phone'] ?? null,
            $data['address'] ?? null,
            $data['industry_sector'] ?? null,
            $data['website'] ?? null,
            $data['partnership_type'] ?? 'Internship',
            $data['is_active'] ?? 1
        ]);
        logAdminAction($pdo, $admin['id'], 'CREATE_PARTNER', "Added partner: {$data['company_name']}");
        respond(['success' => true, 'id' => $pdo->lastInsertId(), 'message' => 'Partner added']);
        break;

    case 'PUT':
        if (!$id) respond(['error' => 'Partner ID required'], 400);
        $allowed = ['company_name','contact_person','contact_email','contact_phone','address','industry_sector','website','partnership_type','is_active'];
        $fields = []; $params = [];
        foreach ($allowed as $f) {
            if (array_key_exists($f, $data)) { $fields[] = "$f = ?"; $params[] = $data[$f]; }
        }
        if (empty($fields)) respond(['error' => 'No fields to update'], 400);
        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE industry_partners SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        logAdminAction($pdo, $admin['id'], 'UPDATE_PARTNER', "Updated partner #$id");
        respond(['success' => true, 'message' => 'Partner updated']);
        break;

    case 'DELETE':
        if (!$id) respond(['error' => 'Partner ID required'], 400);
        $stmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM job_listings WHERE industry_partner_id = ?");
        $stmt->execute([$id]);
        if ((int)$stmt->fetch()['cnt'] > 0) respond(['error' => 'Cannot delete: partner has job listings'], 400);
        $stmt = $pdo->prepare("DELETE FROM industry_partners WHERE id = ?");
        $stmt->execute([$id]);
        logAdminAction($pdo, $admin['id'], 'DELETE_PARTNER', "Deleted partner #$id");
        respond(['success' => true, 'message' => 'Partner deleted']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>