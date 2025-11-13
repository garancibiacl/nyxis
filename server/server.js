import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import nodemailer from 'nodemailer';
import mysql from 'mysql2/promise';
import { z } from 'zod';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);

// Security headers
app.use(helmet({
  contentSecurityPolicy: false
}));

// Parse JSON
app.use(express.json({ limit: '200kb' }));

// CORS restrict to nyxis.cl
const allowed = (process.env.ALLOWED_ORIGINS || 'https://nyxis.cl,https://www.nyxis.cl')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: function(origin, cb){
    if (!origin) return cb(null, false); // block non-browser by default
    if (allowed.includes(origin)) return cb(null, true);
    return cb(new Error('CORS not allowed'), false);
  },
  methods: ['POST','OPTIONS'],
  allowedHeaders: ['Content-Type'],
  credentials: false,
  maxAge: 600
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: Number(process.env.RATE_WINDOW_MS || 60_000),
  max: Number(process.env.RATE_MAX || 5),
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/contact', limiter);

// Zod schema
const phoneRegex = /^[+0-9 ()-]{7,40}$/;
const schema = z.object({
  nombre: z.string().min(2).max(80).regex(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/u),
  email: z.string().email(),
  telefono: z
    .string()
    .trim()
    .max(40)
    .refine(val => !val || phoneRegex.test(val), 'telefono_invalido')
    .optional()
    .default(''),
  mensaje: z.string().min(10).max(2000)
});

let mysqlPool = null;
function getPool() {
  if (mysqlPool) return mysqlPool;
  const {
    DB_HOST,
    DB_PORT,
    DB_NAME,
    DB_USER,
    DB_PASS,
    DB_SSL
  } = process.env;
  if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASS) {
    console.warn('MySQL credentials missing, skipping DB inserts');
    return null;
  }
  mysqlPool = mysql.createPool({
    host: DB_HOST,
    port: Number(DB_PORT || 3306),
    database: DB_NAME,
    user: DB_USER,
    password: DB_PASS,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL || 5),
    ssl: DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });
  return mysqlPool;
}

// Nodemailer transporter (Office 365)
function createTransport(){
  const host = process.env.SMTP_HOST || 'smtp.office365.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE || 'false') === 'true';
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) throw new Error('SMTP credentials missing');
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    tls: { ciphers: 'TLSv1.2', rejectUnauthorized: true }
  });
}

app.options('/api/contact', (req, res) => {
  res.setHeader('Allow', 'POST, OPTIONS');
  res.sendStatus(204);
});

app.post('/api/contact', async (req, res) => {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: 'invalid_payload' });
    }
    const { nombre, email, telefono, mensaje } = parsed.data;

    const transporter = createTransport();

    const from = process.env.MAIL_FROM || process.env.SMTP_USER;
    const to = process.env.MAIL_TO || from;

    const subject = `Nuevo contacto desde la web — ${nombre}`;
    const text = `Nombre: ${nombre}\nEmail: ${email}\n\nMensaje:\n${mensaje}`;
    const html = `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.45;color:#111">
        <h2 style="margin:0 0 8px">Nuevo contacto desde la web</h2>
        <p style="margin:0 0 6px"><strong>Nombre:</strong> ${escapeHtml(nombre)}</p>
        <p style="margin:0 0 12px"><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p style="margin:0 0 6px"><strong>Mensaje:</strong></p>
        <p style="white-space:pre-wrap">${escapeHtml(mensaje)}</p>
      </div>`;

    await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
      replyTo: email
    });

    await persistLead({
      nombre,
      email,
      telefono: telefono || null,
      mensaje,
      ip: getClientIp(req),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 255)
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error('contact_error', err?.message || err);
    const code = /CORS/.test(String(err)) ? 403 : 500;
    return res.status(code).json({ ok: false, error: 'send_failed' });
  }
});

// Healthcheck
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Start server
const PORT = Number(process.env.PORT || 3001);
app.listen(PORT, () => {
  console.log(`Contact server running on http://localhost:${PORT}`);
});

function escapeHtml(str=''){
  return String(str)
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'",'&#39;');
}

async function persistLead(payload) {
  const pool = getPool();
  if (!pool) return;
  try {
    await pool.execute(
      `INSERT INTO leads (nombre, email, telefono, mensaje, ip, user_agent)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        payload.nombre,
        payload.email,
        payload.telefono || null,
        payload.mensaje,
        payload.ip || null,
        payload.userAgent || null
      ]
    );
  } catch (error) {
    console.error('db_insert_error', error?.message || error);
  }
}

function getClientIp(req) {
  const header =
    req.headers['cf-connecting-ip'] ||
    req.headers['x-forwarded-for'] ||
    req.headers['x-real-ip'];
  if (header) return String(header).split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || null;
}
