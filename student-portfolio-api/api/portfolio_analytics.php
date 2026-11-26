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
$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) $data = [];

$studentId = authenticate($pdo);

switch ($method) {
    case 'GET':
        // Ensure analytics row exists for this student
        $check = $pdo->prepare("SELECT id FROM portfolio_analytics WHERE student_id = ?");
        $check->execute([$studentId]);
        if (!$check->fetch()) {
            $init = $pdo->prepare("INSERT INTO portfolio_analytics (student_id) VALUES (?)");
            $init->execute([$studentId]);
        }

        // Get this student's analytics
        $stmt = $pdo->prepare("
            SELECT pa.*, s.name, s.student_id, s.profile_image
            FROM portfolio_analytics pa
            JOIN students s ON pa.student_id = s.id
            WHERE pa.student_id = ?
        ");
        $stmt->execute([$studentId]);
        $stats = $stmt->fetch();

        if (!$stats) {
            http_response_code(404);
            echo json_encode(['error' => 'Analytics not found']);
            exit;
        }

        // Calculate this student's rank based on total engagement
        $totalEngagement = (int)$stats['views'] + (int)$stats['downloads'] 
                         + (int)$stats['shares'] + (int)$stats['likes'];
        
        $rankStmt = $pdo->prepare("
            SELECT COUNT(*) + 1 as rank FROM portfolio_analytics
            WHERE (views + downloads + shares + likes) > ?
        ");
        $rankStmt->execute([$totalEngagement]);
        $rank = $rankStmt->fetch()['rank'];

        // Get total students with analytics
        $totalStmt = $pdo->query("SELECT COUNT(*) as total FROM portfolio_analytics");
        $total = $totalStmt->fetch()['total'];

        echo json_encode([
            'views' => (int)$stats['views'],
            'downloads' => (int)$stats['downloads'],
            'shares' => (int)$stats['shares'],
            'likes' => (int)$stats['likes'],
            'last_viewed' => $stats['last_viewed'],
            'total_engagement' => $totalEngagement,
            'rank' => (int)$rank,
            'total_students' => (int)$total,
            'created_at' => $stats['created_at'],
        ]);
        break;

    case 'POST':
        $action = $_GET['action'] ?? '';

        switch ($action) {
            case 'view':
                $pdo->prepare("UPDATE portfolio_analytics SET views = views + 1, last_viewed = NOW() WHERE student_id = ?")
                    ->execute([$studentId]);
                break;
            case 'download':
                $pdo->prepare("UPDATE portfolio_analytics SET downloads = downloads + 1 WHERE student_id = ?")
                    ->execute([$studentId]);
                break;
            case 'share':
                $pdo->prepare("UPDATE portfolio_analytics SET shares = shares + 1 WHERE student_id = ?")
                    ->execute([$studentId]);
                break;
            case 'like':
                $pdo->prepare("UPDATE portfolio_analytics SET likes = likes + 1 WHERE student_id = ?")
                    ->execute([$studentId]);
                break;
            default:
                http_response_code(400);
                echo json_encode(['error' => 'Invalid action. Use: view, download, share, or like']);
                exit;
        }

        // Return updated stats
        $stmt = $pdo->prepare("SELECT * FROM portfolio_analytics WHERE student_id = ?");
        $stmt->execute([$studentId]);
        $updated = $stmt->fetch();

        echo json_encode([
            'success' => true,
            'data' => $updated,
            'message' => 'Analytics updated'
        ]);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>