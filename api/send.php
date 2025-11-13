<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

// CORS
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = [
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'https://nyxis.cl',
    'https://www.nyxis.cl',
];

header('Vary: Origin');
if ($origin) {
    if (in_array($origin, $allowedOrigins, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
    } else {
        header('Access-Control-Allow-Origin: *');
    }
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Método no permitido']);
    exit;
}

/**
 * @param array<string, mixed> $data
 */
function respond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

// Parse payload: accept JSON and x-www-form-urlencoded
$contentType = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
$payload = null;
if (str_starts_with($contentType, 'application/json')) {
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw ?: 'null', true);
    if (is_array($decoded)) {
        $payload = $decoded;
    }
} elseif (str_starts_with($contentType, 'application/x-www-form-urlencoded')) {
    $payload = $_POST;
}

if (!is_array($payload)) {
    respond(400, ['ok' => false, 'error' => 'Payload inválido']);
}

$honeypot = trim((string)($payload['empresa'] ?? ''));
if ($honeypot !== '') {
    respond(200, ['ok' => true]);
}

$nombre = trim((string)($payload['nombre'] ?? ''));
$email = trim((string)($payload['email'] ?? ''));
$telefono = trim((string)($payload['telefono'] ?? ''));
$mensaje = trim((string)($payload['mensaje'] ?? ''));

$errors = [];
if ($nombre === '' || mb_strlen($nombre) < 3) {
    $errors['nombre'] = 'Ingresa tu nombre (mínimo 3 caracteres).';
} elseif (mb_strlen($nombre) > 120) {
    $errors['nombre'] = 'El nombre no puede superar 120 caracteres.';
}

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Ingresa un correo válido.';
} elseif (mb_strlen($email) > 180) {
    $errors['email'] = 'El correo es demasiado largo.';
}

if ($telefono !== '') {
    if (!preg_match('/^[+0-9 ()-]{7,40}$/', $telefono)) {
        $errors['telefono'] = 'El teléfono solo puede contener números y símbolos + ( ) - .';
    } elseif (mb_strlen($telefono) > 40) {
        $errors['telefono'] = 'El teléfono es demasiado largo.';
    }
}

if ($mensaje === '' || mb_strlen($mensaje) < 10) {
    $errors['mensaje'] = 'Cuéntanos más detalles (mínimo 10 caracteres).';
} elseif (mb_strlen($mensaje) > 2000) {
    $errors['mensaje'] = 'El mensaje no puede superar 2000 caracteres.';
}

if ($errors) {
    respond(422, ['ok' => false, 'errors' => $errors]);
}

try {
    /** @var array{dsn:string,user:string,pass:string} $dbConfig */
    $configPath = __DIR__ . '/../../secure/nyxis-db.php';
    if (!file_exists($configPath)) {
        $user = function_exists('get_current_user') ? get_current_user() : '';
        if ($user) {
            $alt = '/home/' . $user . '/secure/nyxis-db.php';
            if (file_exists($alt)) {
                $configPath = $alt;
            }
        }
    }
    $dbConfig = require $configPath;
    $pdo = new PDO(
        $dbConfig['dsn'],
        $dbConfig['user'],
        $dbConfig['pass'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
} catch (Throwable $e) {
    error_log('DB connection failed: ' . $e->getMessage());
    respond(500, ['ok' => false, 'error' => 'No se pudo procesar tu solicitud.']);
}

$ip = $_SERVER['HTTP_CF_CONNECTING_IP']
    ?? $_SERVER['HTTP_X_FORWARDED_FOR']
    ?? $_SERVER['REMOTE_ADDR']
    ?? null;
if ($ip && str_contains($ip, ',')) {
    $ip = trim(explode(',', $ip)[0]);
}
$ip = $ip ? substr($ip, 0, 45) : null;
$userAgent = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);

$sql = 'INSERT INTO leads (nombre, email, telefono, mensaje, ip, user_agent)
        VALUES (:nombre, :email, :telefono, :mensaje, :ip, :user_agent)';

try {
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':nombre' => $nombre,
        ':email' => $email,
        ':telefono' => $telefono !== '' ? $telefono : null,
        ':mensaje' => $mensaje,
        ':ip' => $ip,
        ':user_agent' => $userAgent,
    ]);
} catch (Throwable $e) {
    error_log('DB insert failed: ' . $e->getMessage());
    respond(500, ['ok' => false, 'error' => 'No se pudo guardar tu solicitud.']);
}

// Send notification email (best-effort) via PHPMailer SMTP if available
$subject = 'Nuevo contacto desde la web — ' . $nombre;
$plain = "Nombre: {$nombre}\nEmail: {$email}\nTelefono: {$telefono}\nIP: " . ($ip ?? '-') . "\n\nMensaje:\n{$mensaje}\n";

// Load mail config
$mailCfgPath = __DIR__ . '/../../secure/nyxis-mail.php';
if (!file_exists($mailCfgPath)) {
  $usr = function_exists('get_current_user') ? get_current_user() : '';
  if ($usr) {
    $alt = '/home/' . $usr . '/secure/nyxis-mail.php';
    if (file_exists($alt)) { $mailCfgPath = $alt; }
  }
}
$mailCfg = file_exists($mailCfgPath) ? (require $mailCfgPath) : null;

$sent = false;
try {
  // Try to load PHPMailer from common locations (Composer or bundled src)
  if (file_exists(__DIR__ . '/vendor/autoload.php')) {
    require_once __DIR__ . '/vendor/autoload.php';
  } elseif (file_exists(dirname(__DIR__) . '/vendor/autoload.php')) {
    require_once dirname(__DIR__) . '/vendor/autoload.php';
  } elseif (file_exists(__DIR__ . '/lib/PHPMailer/src/PHPMailer.php')) {
    require_once __DIR__ . '/lib/PHPMailer/src/PHPMailer.php';
    require_once __DIR__ . '/lib/PHPMailer/src/SMTP.php';
    require_once __DIR__ . '/lib/PHPMailer/src/Exception.php';
  }

  if (class_exists('PHPMailer\\PHPMailer\\PHPMailer')) {
    $fromEmail = $mailCfg['from_email'] ?? 'no-reply@nyxis.cl';
    $fromName  = $mailCfg['from_name']  ?? 'Nyxis';
    $tos = $mailCfg['to'] ?? ['contacto@nyxis.cl', 'garancibiacl@gmail.com'];
    $bccs = $mailCfg['bcc'] ?? [];

    $mailer = new PHPMailer\PHPMailer\PHPMailer(true);
    if (!empty($mailCfg['smtp']['enabled'])) {
      $mailer->isSMTP();
      $mailer->Host       = (string)($mailCfg['smtp']['host'] ?? 'localhost');
      $mailer->Port       = (int)($mailCfg['smtp']['port'] ?? 587);
      $secure             = (string)($mailCfg['smtp']['secure'] ?? 'tls');
      if ($secure === 'ssl' || $secure === 'tls') { $mailer->SMTPSecure = $secure; }
      $mailer->SMTPAuth   = (bool)($mailCfg['smtp']['auth'] ?? true);
      $mailer->Username   = (string)($mailCfg['smtp']['username'] ?? '');
      $mailer->Password   = (string)($mailCfg['smtp']['password'] ?? '');
    }
    $mailer->CharSet = 'UTF-8';
    $mailer->setFrom($fromEmail, $fromName);
    foreach ($tos as $addr) { $mailer->addAddress($addr); }
    foreach ($bccs as $addr) { $mailer->addBCC($addr); }
    if ($email) { $mailer->addReplyTo($email, $nombre ?: $email); }
    $mailer->Subject = $subject;
    $mailer->Body    = $plain;
    $mailer->AltBody = $plain;
    $sent = $mailer->send();
  }
} catch (Throwable $e) {
  error_log('mail_error: ' . $e->getMessage());
}

if (!$sent) {
  // Fallback to PHP mail()
  $toLine = 'contacto@nyxis.cl, garancibiacl@gmail.com';
  if (is_array($mailCfg['to'] ?? null)) { $toLine = implode(', ', $mailCfg['to']); }
  $headers = [];
  $headers[] = 'From: ' . (($mailCfg['from_name'] ?? 'Nyxis') . ' <' . ($mailCfg['from_email'] ?? 'no-reply@nyxis.cl') . '>');
  if ($email) { $headers[] = 'Reply-To: ' . $email; }
  $headers[] = 'MIME-Version: 1.0';
  $headers[] = 'Content-Type: text/plain; charset=UTF-8';
  try { @mail($toLine, $subject, $plain, implode("\r\n", $headers)); } catch (Throwable $e) { /* ignore */ }
}

respond(200, ['ok' => true]);
