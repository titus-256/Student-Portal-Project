<?php
// =============================================
// api/generate_pdf.php — Generate Portfolio PDF
// =============================================

date_default_timezone_set('Africa/Kampala');
require_once __DIR__ . '/../config/database.php';

function respond($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function getAuthToken() {
    $headers = getallheaders();
    $token = '';
    foreach ($headers as $name => $value) {
        if (strtolower($name) === 'authorization') {
            $token = trim($value);
            break;
        }
    }
    if (stripos($token, 'Bearer ') === 0) {
        $token = trim(substr($token, 7));
    }
    return $token;
}

$token = getAuthToken();
if (empty($token)) respond(['error' => 'Authentication required'], 401);

$stmt = $pdo->prepare("SELECT id FROM students WHERE token = ? AND token_expiry > NOW() LIMIT 1");
$stmt->execute([$token]);
$student = $stmt->fetch();

if (!$student) respond(['error' => 'Invalid token'], 401);

$studentId = (int) $student['id'];

// ── Fetch complete portfolio ──
$stmt = $pdo->prepare("SELECT * FROM students WHERE id = ?");
$stmt->execute([$studentId]);
$profile = $stmt->fetch();

$stmt = $pdo->prepare("SELECT * FROM education WHERE student_id = ? ORDER BY start_date DESC");
$stmt->execute([$studentId]);
$education = $stmt->fetchAll();

$stmt = $pdo->prepare("SELECT * FROM experience WHERE student_id = ? ORDER BY start_date DESC");
$stmt->execute([$studentId]);
$experience = $stmt->fetchAll();

$stmt = $pdo->prepare("SELECT * FROM skills WHERE student_id = ? ORDER BY proficiency_level DESC");
$stmt->execute([$studentId]);
$skills = $stmt->fetchAll();

$stmt = $pdo->prepare("SELECT * FROM projects WHERE student_id = ? ORDER BY created_at DESC");
$stmt->execute([$studentId]);
$projects = $stmt->fetchAll();

$stmt = $pdo->prepare("SELECT * FROM certifications WHERE student_id = ? ORDER BY issue_date DESC");
$stmt->execute([$studentId]);
$certifications = $stmt->fetchAll();

$stmt = $pdo->prepare("SELECT * FROM achievements WHERE student_id = ? ORDER BY issue_date DESC");
$stmt->execute([$studentId]);
$achievements = $stmt->fetchAll();

$stmt = $pdo->prepare("SELECT * FROM languages WHERE student_id = ?");
$stmt->execute([$studentId]);
$languages = $stmt->fetchAll();

// ── Return all data as JSON (frontend generates PDF) ──
respond([
    'success' => true,
    'data' => [
        'profile' => $profile,
        'education' => $education,
        'experience' => $experience,
        'skills' => $skills,
        'projects' => $projects,
        'certifications' => $certifications,
        'achievements' => $achievements,
        'languages' => $languages,
        'generated_at' => date('Y-m-d H:i:s'),
    ],
]);
?>