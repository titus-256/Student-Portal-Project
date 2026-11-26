<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/admin_helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    respond(['error' => 'Method not allowed'], 405);
}

$admin = authenticateAdmin($pdo);

$stats = [];

// Students
$stats['total_students'] = (int) $pdo->query("SELECT COUNT(*) FROM students")->fetchColumn();
$stats['active_students'] = (int) $pdo->query("SELECT COUNT(*) FROM students WHERE enrollment_status = 'Active'")->fetchColumn();

// Vocational
$stats['total_trade_categories'] = (int) $pdo->query("SELECT COUNT(*) FROM trade_categories")->fetchColumn();
$stats['total_courses'] = (int) $pdo->query("SELECT COUNT(*) FROM courses")->fetchColumn();

// Career
$stats['total_partners'] = (int) $pdo->query("SELECT COUNT(*) FROM industry_partners WHERE is_active = 1")->fetchColumn();
$stats['active_jobs'] = (int) $pdo->query("SELECT COUNT(*) FROM job_listings WHERE is_active = 1")->fetchColumn();
$stats['total_applications'] = (int) $pdo->query("SELECT COUNT(*) FROM job_applications")->fetchColumn();
$stats['pending_applications'] = (int) $pdo->query("SELECT COUNT(*) FROM job_applications WHERE status = 'Pending'")->fetchColumn();

// Equipment
$stats['total_equipment'] = (int) $pdo->query("SELECT COUNT(*) FROM equipment WHERE is_active = 1")->fetchColumn();
$stats['available_equipment'] = (int) $pdo->query("SELECT COUNT(*) FROM equipment WHERE status = 'Available' AND is_active = 1")->fetchColumn();
$stats['pending_reservations'] = (int) $pdo->query("SELECT COUNT(*) FROM equipment_reservations WHERE status = 'Pending'")->fetchColumn();

// Engagement
$engagement = $pdo->query("
    SELECT COALESCE(SUM(views),0) as views, 
           COALESCE(SUM(downloads),0) as downloads,
           COALESCE(SUM(shares),0) as shares,
           COALESCE(SUM(likes),0) as likes
    FROM portfolio_analytics
")->fetch(PDO::FETCH_ASSOC);
$stats['total_views'] = (int) $engagement['views'];
$stats['total_downloads'] = (int) $engagement['downloads'];
$stats['total_shares'] = (int) $engagement['shares'];
$stats['total_likes'] = (int) $engagement['likes'];

// Certifications pending verification
$stats['pending_certifications'] = (int) $pdo->query("SELECT COUNT(*) FROM certifications WHERE is_verified = 0")->fetchColumn();
$stats['pending_achievements'] = (int) $pdo->query("SELECT COUNT(*) FROM achievements WHERE is_verified = 0")->fetchColumn();

// Recent activity
$recent = $pdo->query("
    SELECT al.*, s.name as student_name 
    FROM activity_logs al
    LEFT JOIN students s ON al.student_id = s.id
    ORDER BY al.created_at DESC
    LIMIT 10
")->fetchAll(PDO::FETCH_ASSOC);
$stats['recent_activity'] = $recent;

// Recent applications
$recentApps = $pdo->query("
    SELECT ja.id, ja.status, ja.created_at, 
           s.name as student_name, 
           jl.title as job_title, 
           ip.company_name
    FROM job_applications ja
    JOIN students s ON ja.student_id = s.id
    JOIN job_listings jl ON ja.job_listing_id = jl.id
    JOIN industry_partners ip ON jl.industry_partner_id = ip.id
    ORDER BY ja.created_at DESC
    LIMIT 5
")->fetchAll(PDO::FETCH_ASSOC);
$stats['recent_applications'] = $recentApps;

// Recent reservations
$recentReservations = $pdo->query("
    SELECT er.id, er.status, er.start_time, er.end_time, er.created_at,
           s.name as student_name,
           e.name as equipment_name
    FROM equipment_reservations er
    JOIN students s ON er.student_id = s.id
    JOIN equipment e ON er.equipment_id = e.id
    ORDER BY er.created_at DESC
    LIMIT 5
")->fetchAll(PDO::FETCH_ASSOC);
$stats['recent_reservations'] = $recentReservations;

respond(['success' => true, 'data' => $stats]);
?>