<?php
declare(strict_types=1);

/**
 * Configuración de correo para PHPMailer SMTP.
 * Mueve este archivo a /home/USUARIO/secure/nyxis-mail.php en HostGator
 * y completa con tus credenciales reales.
 */
return [
    // Remitente por defecto
    'from_email' => 'contacto@nyxis.cl',
    'from_name'  => 'Nyxis',

    // Destinatarios por defecto (puedes editar desde send.php también)
    'to'   => ['contacto@nyxis.cl', 'garancibiacl@gmail.com'],
    'bcc'  => [],

    // SMTP
    'smtp' => [
        'enabled'  => true,
        // En HostGator suele ser el mismo dominio o el hostname del servidor cPanel
        'host'     => 'mail.nyxis.cl',
        'port'     => 587,         // 465 para SSL
        'secure'   => 'tls',       // 'ssl' o 'tls'
        'auth'     => true,
        'username' => 'no-reply@nyxis.cl',
        'password' => 'CAMBIA-ESTO',
    ],
];
