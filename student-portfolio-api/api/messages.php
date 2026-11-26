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
        $action = $_GET['action'] ?? '';

        // GET CONVERSATIONS (list of people you've chatted with)
        if ($action === 'conversations') {
            $stmt = $pdo->prepare("
                SELECT 
                    CASE 
                        WHEN m.sender_id = ? THEN m.receiver_id
                        ELSE m.sender_id
                    END as other_user_id,
                    MAX(m.created_at) as last_message_time,
                    SUBSTRING_INDEX(
                        GROUP_CONCAT(m.message ORDER BY m.created_at DESC SEPARATOR '|||'), 
                        '|||', 1
                    ) as last_message,
                    SUM(CASE WHEN m.receiver_id = ? AND m.is_read = 0 THEN 1 ELSE 0 END) as unread_count
                FROM messages m
                WHERE m.sender_id = ? OR m.receiver_id = ?
                GROUP BY other_user_id
                ORDER BY last_message_time DESC
            ");
            $stmt->execute([$studentId, $studentId, $studentId, $studentId]);
            $conversations = $stmt->fetchAll();

            // Attach names
            foreach ($conversations as &$conv) {
                $s = $pdo->prepare("SELECT id, name, student_id, profile_image FROM students WHERE id = ?");
                $s->execute([$conv['other_user_id']]);
                $conv['other_user'] = $s->fetch();
                $conv['unread_count'] = (int)$conv['unread_count'];
            }

            echo json_encode($conversations);
            exit;
        }

        // GET MESSAGES IN A CONVERSATION (with another user)
        if ($action === 'thread' && isset($_GET['with']) && ctype_digit((string)$_GET['with'])) {
            $otherId = (int)$_GET['with'];
            $stmt = $pdo->prepare("
                SELECT * FROM messages
                WHERE (sender_id = ? AND receiver_id = ?)
                   OR (sender_id = ? AND receiver_id = ?)
                ORDER BY created_at ASC
            ");
            $stmt->execute([$studentId, $otherId, $otherId, $studentId]);
            $messages = $stmt->fetchAll();

            // Mark all messages from other user as read
            $mark = $pdo->prepare("
                UPDATE messages SET is_read = 1
                WHERE sender_id = ? AND receiver_id = ? AND is_read = 0
            ");
            $mark->execute([$otherId, $studentId]);

            echo json_encode($messages);
            exit;
        }

        // GET SPECIFIC MESSAGE
        if ($id) {
            $stmt = $pdo->prepare("
                SELECT * FROM messages WHERE id = ? AND (sender_id = ? OR receiver_id = ?)
            ");
            $stmt->execute([$id, $studentId, $studentId]);
            $msg = $stmt->fetch();
            if ($msg) {
                echo json_encode($msg);
            } else {
                http_response_code(404);
                echo json_encode(['error' => 'Message not found']);
            }
            exit;
        }

        // GET UNREAD COUNT
        if ($action === 'unread_count') {
            $stmt = $pdo->prepare("SELECT COUNT(*) as count FROM messages WHERE receiver_id = ? AND is_read = 0");
            $stmt->execute([$studentId]);
            echo json_encode(['unread_count' => (int)$stmt->fetch()['count']]);
            exit;
        }

        // Default: all received messages
        $stmt = $pdo->prepare("
            SELECT m.*, s.name as sender_name 
            FROM messages m
            JOIN students s ON m.sender_id = s.id
            WHERE m.receiver_id = ?
            ORDER BY m.created_at DESC
        ");
        $stmt->execute([$studentId]);
        echo json_encode($stmt->fetchAll());
        break;

    case 'POST':
        if (empty($data['message']) || empty($data['receiver_id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Message and receiver are required']);
            exit;
        }

        if ((int)$data['receiver_id'] === $studentId) {
            http_response_code(400);
            echo json_encode(['error' => 'You cannot message yourself']);
            exit;
        }

        // Verify receiver exists
        $check = $pdo->prepare("SELECT id FROM students WHERE id = ?");
        $check->execute([$data['receiver_id']]);
        if (!$check->fetch()) {
            http_response_code(404);
            echo json_encode(['error' => 'Receiver not found']);
            exit;
        }

        $stmt = $pdo->prepare("
            INSERT INTO messages (sender_id, receiver_id, subject, message, parent_message_id)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $studentId,
            $data['receiver_id'],
            $data['subject'] ?? null,
            $data['message'],
            $data['parent_message_id'] ?? null
        ]);

        echo json_encode([
            'success' => true,
            'id' => $pdo->lastInsertId(),
            'message' => 'Message sent successfully'
        ]);
        break;

    case 'PUT':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Message ID required']);
            exit;
        }

        if (isset($data['is_read'])) {
            // Only receiver can mark as read
            $stmt = $pdo->prepare("UPDATE messages SET is_read = ? WHERE id = ? AND receiver_id = ?");
            $stmt->execute([$data['is_read'], $id, $studentId]);
            echo json_encode(['success' => true, 'message' => 'Message updated']);
        } else {
            http_response_code(400);
            echo json_encode(['error' => 'Only is_read can be updated']);
        }
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Message ID required']);
            exit;
        }

        $stmt = $pdo->prepare("DELETE FROM messages WHERE id = ? AND sender_id = ?");
        $stmt->execute([$id, $studentId]);
        echo json_encode(['success' => true, 'message' => 'Message deleted']);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>