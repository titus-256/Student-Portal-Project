<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/admin_helpers.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) && ctype_digit((string) $_GET['id']) ? (int) $_GET['id'] : null;
$data = getJsonBody();
$action = $_GET['action'] ?? '';

$admin = authenticateAdmin($pdo);

switch ($method) {
    case 'GET':
        if ($id) {
            // Get single student with related data
            $stmt = $pdo->prepare("
                SELECT s.*, 
                       (SELECT COUNT(*) FROM projects WHERE student_id = s.id) as project_count,
                       (SELECT COUNT(*) FROM skills WHERE student_id = s.id) as skill_count,
                       (SELECT COUNT(*) FROM certifications WHERE student_id = s.id) as cert_count,
                       (SELECT COUNT(*) FROM job_applications WHERE student_id = s.id) as application_count
                FROM students s
                WHERE s.id = ?
            ");
            $stmt->execute([$id]);
            $student = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$student) {
                respond(['error' => 'Student not found'], 404);
            }

            respond($student);
        } else {
            // List all students
            $search = $_GET['search'] ?? '';
            $status = $_GET['status'] ?? '';

            $sql = "
                SELECT s.id, s.name, s.email, s.student_id, s.department, s.year,
                       s.enrollment_status, s.profile_image, s.phone, s.created_at,
                       (SELECT COUNT(*) FROM projects WHERE student_id = s.id) as project_count,
                       (SELECT COUNT(*) FROM job_applications WHERE student_id = s.id) as application_count
                FROM students s
                WHERE 1=1
            ";
            $params = [];

            if (!empty($search)) {
                $sql .= " AND (s.name LIKE ? OR s.email LIKE ? OR s.student_id LIKE ?)";
                $s = '%' . $search . '%';
                $params[] = $s;
                $params[] = $s;
                $params[] = $s;
            }

            if (!empty($status)) {
                $sql .= " AND s.enrollment_status = ?";
                $params[] = $status;
            }

            $sql .= " ORDER BY s.created_at DESC";

            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            respond($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'PUT':
        if (!$id) {
            respond(['error' => 'Student ID required'], 400);
        }

        // Admin can update enrollment status and basic info
        $allowed = ['name', 'email', 'department', 'year', 'enrollment_status', 'phone', 'bio'];
        $fields = [];
        $params = [];

        foreach ($allowed as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "$field = ?";
                $params[] = $data[$field];
            }
        }

        if (empty($fields)) {
            respond(['error' => 'No fields to update'], 400);
        }

        $params[] = $id;
        $stmt = $pdo->prepare("UPDATE students SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);

        logAdminAction($pdo, $admin['id'], 'UPDATE_STUDENT', "Updated student #$id");
        respond(['success' => true, 'message' => 'Student updated successfully']);
        break;

    case 'DELETE':
        if (!$id) {
            respond(['error' => 'Student ID required'], 400);
        }

        // Check if it's the last admin's target or self...
        $stmt = $pdo->prepare("DELETE FROM students WHERE id = ?");
        $stmt->execute([$id]);

        logAdminAction($pdo, $admin['id'], 'DELETE_STUDENT', "Deleted student #$id");
        respond(['success' => true, 'message' => 'Student deleted successfully']);
        break;

    default:
        respond(['error' => 'Method not allowed'], 405);
}
?>