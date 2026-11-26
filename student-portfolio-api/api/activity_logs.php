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

function logActivity($pdo, $student_id, $action, $description = null) {
    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $user_agent = $_SERVER['HTTP_USER_AGENT'] ?? null;
    $stmt = $pdo->prepare("
        INSERT INTO activity_logs (student_id, action, description, ip_address, user_agent) 
        VALUES (?, ?, ?, ?, ?)
    ");
    $stmt->execute([$student_id, $action, $description, $ip, $user_agent]);
}

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && ctype_digit((string) $_GET['id']) ? (int) $_GET['id'] : null;
$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) $data = [];

$studentId = authenticate($pdo);

// Only admin can view activity logs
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

$limit = isset($_GET['limit']) && ctype_digit((string) $_GET['limit']) ? (int) $_GET['limit'] : 50;
$offset = isset($_GET['offset']) && ctype_digit((string) $_GET['offset']) ? (int) $_GET['offset'] : 0;
$user_id = isset($_GET['user_id']) && ctype_digit((string) $_GET['user_id']) ? (int) $_GET['user_id'] : null;
$action = isset($_GET['action']) ? $_GET['action'] : null;

$sql = "
    SELECT al.*, s.name as student_name, s.email as student_email
    FROM activity_logs al
    LEFT JOIN students s ON al.student_id = s.id
    WHERE 1=1
";
$params = [];

if ($user_id) {
    $sql .= " AND al.student_id = ?";
    $params[] = $user_id;
}
if ($action) {
    $sql .= " AND al.action = ?";
    $params[] = $action;
}

$sql .= " ORDER BY al.created_at DESC LIMIT ? OFFSET ?";
$params[] = $limit;
$params[] = $offset;

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$logs = $stmt->fetchAll();

// Get total count
$count_sql = "
    SELECT COUNT(*) as total FROM activity_logs al
    WHERE 1=1
";
$count_params = [];
if ($user_id) {
    $count_sql .= " AND al.student_id = ?";
    $count_params[] = $user_id;
}
if ($action) {
    $count_sql .= " AND al.action = ?";
    $count_params[] = $action;
}

$stmt = $pdo->prepare($count_sql);
$stmt->execute($count_params);
$total = $stmt->fetch()['total'];

echo json_encode([
    'success' => true,
    'data' => $logs,
    'pagination' => [
        'total' => (int) $total,
        'limit' => $limit,
        'offset' => $offset
    ]
]);
?>