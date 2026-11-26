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
                SELECT e.*, t.name as trade_name, t.icon as trade_icon,
                       (SELECT COUNT(*) FROM equipment_reservations 
                        WHERE equipment_id = e.id 
                        AND status IN ('Pending', 'Approved')
                        AND end_time > NOW()) as active_reservations
                FROM equipment e
                LEFT JOIN trade_categories t ON e.trade_category_id = t.id
                WHERE e.id = ? AND e.is_active = 1
            ");
            $stmt->execute([$id]);
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Equipment not found']);
            }
        } else {
            $trade_id = isset($_GET['trade_id']) && ctype_digit((string) $_GET['trade_id'])
                ? (int) $_GET['trade_id'] : null;

            $sql = "
                SELECT e.*, t.name as trade_name, t.icon as trade_icon,
                       (SELECT COUNT(*) FROM equipment_reservations 
                        WHERE equipment_id = e.id 
                        AND status IN ('Pending', 'Approved')
                        AND end_time > NOW()) as active_reservations
                FROM equipment e
                LEFT JOIN trade_categories t ON e.trade_category_id = t.id
                WHERE e.is_active = 1
            ";
            $params = [];

            if ($trade_id) {
                $sql .= " AND e.trade_category_id = ?";
                $params[] = $trade_id;
            }

            $sql .= " ORDER BY e.status, e.name";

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