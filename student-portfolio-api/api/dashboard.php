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
$studentId = authenticate($pdo);

// Only admin can view dashboard
if (!isAdmin($pdo, $studentId)) {
    http_response_code(403);
    echo json_encode(['error' => 'Admin access required']);
    exit();
}

if ($method !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit();
}

$dashboard = [];

// 1. Student statistics
$stmt = $pdo->query("SELECT COUNT(*) as total FROM students");
$dashboard['total_students'] = $stmt->fetch()['total'];

$stmt = $pdo->query("SELECT COUNT(*) as total FROM students WHERE enrollment_status = 'Active'");
$dashboard['active_students'] = $stmt->fetch()['total'];

$stmt = $pdo->query("SELECT COUNT(*) as total FROM students WHERE enrollment_status = 'Graduated'");
$dashboard['graduated_students'] = $stmt->fetch()['total'];

// 2. Course statistics
$stmt = $pdo->query("SELECT COUNT(*) as total FROM courses");
$dashboard['total_courses'] = $stmt->fetch()['total'];

// 3. Trade categories
$stmt = $pdo->query("SELECT COUNT(*) as total FROM trade_categories");
$dashboard['total_trades'] = $stmt->fetch()['total'];

// 4. Industry partners
$stmt = $pdo->query("SELECT COUNT(*) as total FROM industry_partners");
$dashboard['total_partners'] = $stmt->fetch()['total'];

// 5. Job listings
$stmt = $pdo->query("SELECT COUNT(*) as total FROM job_listings WHERE is_active = 1");
$dashboard['active_jobs'] = $stmt->fetch()['total'];

// 6. Job applications
$stmt = $pdo->query("SELECT COUNT(*) as total FROM job_applications");
$dashboard['total_applications'] = $stmt->fetch()['total'];

$stmt = $pdo->query("SELECT COUNT(*) as total FROM job_applications WHERE status = 'Pending'");
$dashboard['pending_applications'] = $stmt->fetch()['total'];

$stmt = $pdo->query("SELECT COUNT(*) as total FROM job_applications WHERE status = 'Accepted'");
$dashboard['placed_students'] = $stmt->fetch()['total'];

// 7. Equipment statistics
$stmt = $pdo->query("SELECT COUNT(*) as total FROM equipment WHERE status = 'Available'");
$dashboard['available_equipment'] = $stmt->fetch()['total'];

$stmt = $pdo->query("SELECT COUNT(*) as total FROM equipment_reservations WHERE status = 'Approved'");
$dashboard['active_reservations'] = $stmt->fetch()['total'];

// 8. Portfolio analytics
$stmt = $pdo->query("SELECT SUM(views) as total_views, SUM(downloads) as total_downloads, SUM(shares) as total_shares, SUM(likes) as total_likes FROM portfolio_analytics");
$analytics = $stmt->fetch();
$dashboard['total_views'] = $analytics['total_views'] ?? 0;
$dashboard['total_downloads'] = $analytics['total_downloads'] ?? 0;
$dashboard['total_shares'] = $analytics['total_shares'] ?? 0;
$dashboard['total_likes'] = $analytics['total_likes'] ?? 0;

// 9. Recent activity
$stmt = $pdo->query("
    SELECT * FROM activity_logs 
    ORDER BY created_at DESC 
    LIMIT 20
");
$dashboard['recent_activity'] = $stmt->fetchAll();

// 10. Top students by portfolio engagement
$stmt = $pdo->query("
    SELECT s.name, s.student_id, pa.views, pa.downloads, pa.shares, pa.likes
    FROM portfolio_analytics pa
    JOIN students s ON pa.student_id = s.id
    ORDER BY (pa.views + pa.downloads + pa.shares + pa.likes) DESC
    LIMIT 10
");
$dashboard['top_students'] = $stmt->fetchAll();

// 11. Jobs by trade
$stmt = $pdo->query("
    SELECT tc.name as trade, COUNT(jl.id) as job_count
    FROM trade_categories tc
    LEFT JOIN courses c ON tc.id = c.trade_category_id
    LEFT JOIN students s ON c.id = s.course_id
    LEFT JOIN job_applications ja ON s.id = ja.student_id
    LEFT JOIN job_listings jl ON ja.job_listing_id = jl.id
    GROUP BY tc.id
    ORDER BY job_count DESC
");
$dashboard['jobs_by_trade'] = $stmt->fetchAll();

// 12. Enrollment by trade
$stmt = $pdo->query("
    SELECT tc.name as trade, COUNT(s.id) as student_count
    FROM trade_categories tc
    LEFT JOIN courses c ON tc.id = c.trade_category_id
    LEFT JOIN students s ON c.id = s.course_id
    WHERE s.enrollment_status = 'Active'
    GROUP BY tc.id
    ORDER BY student_count DESC
");
$dashboard['enrollment_by_trade'] = $stmt->fetchAll();

echo json_encode([
    'success' => true,
    'data' => $dashboard
]);
?>