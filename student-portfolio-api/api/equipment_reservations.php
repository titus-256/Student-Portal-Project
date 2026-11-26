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
                SELECT er.*, e.name as equipment_name, e.model, e.location as equipment_location,
                       t.name as trade_name, t.icon as trade_icon
                FROM equipment_reservations er
                JOIN equipment e ON er.equipment_id = e.id
                LEFT JOIN trade_categories t ON e.trade_category_id = t.id
                WHERE er.id = ? AND er.student_id = ?
            ");
            $stmt->execute([$id, $studentId]);
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Reservation not found']);
            }
        } else {
            $stmt = $pdo->prepare("
                SELECT er.*, e.name as equipment_name, e.model,
                       t.name as trade_name, t.icon as trade_icon
                FROM equipment_reservations er
                JOIN equipment e ON er.equipment_id = e.id
                LEFT JOIN trade_categories t ON e.trade_category_id = t.id
                WHERE er.student_id = ?
                ORDER BY er.start_time DESC
            ");
            $stmt->execute([$studentId]);
            echo json_encode($stmt->fetchAll());
        }
        break;

    case 'POST':
        if (empty($data['equipment_id']) || empty($data['start_time']) || empty($data['end_time'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Equipment, start time, and end time are required']);
            exit;
        }

        // Validate dates
        $start = strtotime($data['start_time']);
        $end = strtotime($data['end_time']);
        $now = time();

        if (!$start || !$end) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid date format. Use YYYY-MM-DD HH:MM:SS']);
            exit;
        }

        if ($start >= $end) {
            http_response_code(400);
            echo json_encode(['error' => 'End time must be after start time']);
            exit;
        }

        if ($start < $now - 3600) {
            http_response_code(400);
            echo json_encode(['error' => 'Start time cannot be in the past']);
            exit;
        }

        // Check for conflicts with other reservations (any student, same equipment)
        $conflict = $pdo->prepare("
            SELECT id FROM equipment_reservations
            WHERE equipment_id = ?
            AND status IN ('Pending', 'Approved')
            AND (
                (start_time < ? AND end_time > ?) OR
                (start_time < ? AND end_time > ?) OR
                (start_time >= ? AND end_time <= ?)
            )
        ");
        $conflict->execute([
            $data['equipment_id'],
            $data['end_time'], $data['start_time'],
            $data['end_time'], $data['start_time'],
            $data['start_time'], $data['end_time']
        ]);

        if ($conflict->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'Equipment is not available during this time']);
            exit;
        }

        $stmt = $pdo->prepare("
            INSERT INTO equipment_reservations 
            (equipment_id, student_id, start_time, end_time, purpose, status)
            VALUES (?, ?, ?, ?, ?, 'Pending')
        ");
        $stmt->execute([
            $data['equipment_id'],
            $studentId,
            $data['start_time'],
            $data['end_time'],
            $data['purpose'] ?? null
        ]);

        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Reservation submitted for approval'
        ]);
        break;

    case 'PUT':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Reservation ID required']);
            exit;
        }

        // Students can only cancel their own pending reservations
        $stmt = $pdo->prepare("SELECT status FROM equipment_reservations WHERE id = ? AND student_id = ?");
        $stmt->execute([$id, $studentId]);
        $res = $stmt->fetch();

        if (!$res) {
            http_response_code(404);
            echo json_encode(['error' => 'Reservation not found']);
            exit;
        }
        if ($res['status'] !== 'Pending') {
            http_response_code(400);
            echo json_encode(['error' => 'Only pending reservations can be cancelled']);
            exit;
        }
        if (!isset($data['status']) || $data['status'] !== 'Cancelled') {
            http_response_code(400);
            echo json_encode(['error' => 'You can only cancel reservations']);
            exit;
        }

        $stmt = $pdo->prepare("UPDATE equipment_reservations SET status = 'Cancelled' WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Reservation cancelled']);
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Reservation ID required']);
            exit;
        }

        $stmt = $pdo->prepare("SELECT status FROM equipment_reservations WHERE id = ? AND student_id = ?");
        $stmt->execute([$id, $studentId]);
        $res = $stmt->fetch();

        if (!$res) {
            http_response_code(404);
            echo json_encode(['error' => 'Reservation not found']);
            exit;
        }
        if ($res['status'] !== 'Pending' && $res['status'] !== 'Cancelled') {
            http_response_code(400);
            echo json_encode(['error' => 'Only pending or cancelled reservations can be removed']);
            exit;
        }

        $stmt = $pdo->prepare("DELETE FROM equipment_reservations WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Reservation removed']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>