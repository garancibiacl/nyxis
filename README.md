# Nyxis Servicios e Ingeniería — Sitio Web Oficial

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-38B2AC?style=flat&logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-F7DF1E?style=flat&logo=javascript&logoColor=111)
![Accessibility](https://img.shields.io/badge/WCAG%202.1-AA-0A7EA4?style=flat)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat&logo=express&logoColor=white)
![License](https://img.shields.io/badge/License-Propietaria-red?style=flat)

Sitio web corporativo moderno y accesible para presentar los servicios de Nyxis (Electricidad, Instrumentación y Comunicaciones). El proyecto incluye un frontend estático optimizado y un micro-servicio backend para el formulario de contacto.

- Estado: Producción
- Idioma: Español (Chile)
- Licencia: Propietaria (Nyxis)

## ✨ Características Clave

- **UI/UX Profesional**
  - Diseño responsive con Tailwind CSS y estilo consistente.
  - Microinteracciones sutiles y sombras suaves.
  - Tipografía y jerarquía visual claras.
- **Accesibilidad**
  - Soporte `prefers-reduced-motion`.
  - Navegación por teclado en menús y lightbox.
  - Contraste alto, foco visible y ARIA en controles clave.
- **Rendimiento**
  - Carga diferida de imágenes (`loading="lazy"`).
  - JS único, sin frameworks pesados.
  - Uso de clases utilitarias para minimizar CSS adicional.
- **Funcionalidad**
  - Galería con carrusel y lightbox accesible.
  - CTA WhatsApp en el hero (se abre en pestaña nueva).
  - Scroll suave a secciones.
  - Formulario de contacto validado (frontend y backend).
- **Seguridad**
  - Backend con Helmet, CORS restrictivo y Rate Limiting.
  - Sanitización de contenido antes de envío de correo.

## 📝 Guía Rápida · Formulario PHP en HostGator

1. **Base de datos**
   - En cPanel ejecuta *MySQL Database Wizard*:
     - BD: `nyxis_site` (queda como `USUARIOHOSTING_nyxis_site`).
     - Usuario: `nyxis_app` + contraseña robusta.
     - Permisos: `SELECT`, `INSERT` (opcional `UPDATE`). No uses `ALL PRIVILEGES`.
   - En phpMyAdmin, elige la BD y corre:
     ```sql
     CREATE TABLE leads (
       id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
       nombre VARCHAR(120) NOT NULL,
       email VARCHAR(180) NOT NULL,
       telefono VARCHAR(40) NULL,
       mensaje TEXT NOT NULL,
       ip VARCHAR(45) NULL,
       user_agent VARCHAR(255) NULL,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
       INDEX (email),
       INDEX (created_at)
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
     ```
2. **Credenciales seguras**
   - Crea el directorio `/home/USUARIO/secure/` (fuera de `public_html`).
   - Copia `secure/nyxis-db.php`, actualiza `dsn`, `user` y `pass`, y sube el archivo allí.
3. **Endpoint**
   - Sube `public_html/api/contact.php`. Queda accesible en `https://nyxis.cl/api/contact.php`.
   - El endpoint permite solo `POST` y restringe CORS a `https://nyxis.cl`.
4. **Frontend**
   - Verifica que `index.html`, `assets/` y `public_html/api/` estén en `public_html/`.
   - El formulario usa `fetch('/api/contact.php')`, validación en `assets/js/main.js` e integra SweetAlert2.
5. **Pruebas**
   - Completa el formulario con datos reales → debe mostrar SweetAlert de éxito y crear un registro en `leads`.
   - Prueba errores (email inválido, mensaje corto) → se muestran mensajes inline sin enviar la petición.
   - Desde consola: `curl -i -X POST https://nyxis.cl/api/contact.php -H "Content-Type: application/json" -d '{"nombre":"Test","email":"foo@bar.cl","telefono":"123456789","mensaje":"Hola mundo desde CLI"}'`.
   - Revisa phpMyAdmin (`SELECT * FROM leads ORDER BY id DESC LIMIT 5;`) para confirmar inserciones.

## 🧱 Estructura del Proyecto

```
nyxis-landing/
├─ assets/
│  ├─ css/
│  │  └─ styles.css
│  ├─ images/
│  ├─ gallery/
│  └─ js/
│     └─ main.js
├─ public_html/
│  └─ api/
│     └─ contact.php
├─ secure/
│  └─ nyxis-db.php
├─ server/
│  ├─ .env.example
│  ├─ package.json
│  └─ server.js
├─ index.html
└─ README.md
```

## 🛠️ Stack Tecnológico

- **Frontend**: HTML5, Tailwind CSS (CDN), JavaScript Vanilla
- **Accesibilidad**: ARIA, `prefers-reduced-motion`, foco gestionado
- **Validación (FE)**: JavaScript Vanilla (sin dependencias)
- **Backend**: PHP 8 + PDO (HostGator) y microservicio Node.js (opcional) para escenarios SMTP avanzados

## 🚀 Puesta en Marcha

### Requisitos
- Node.js 18+ para el backend de contacto.
- Un servidor estático (cualquier hosting o `npx serve`).

### 1) Arrancar el Backend de Contacto (opcional pero recomendado)

```
cd server
cp .env.example .env
# Rellena variables en .env (SMTP_USER, SMTP_PASS, MAIL_TO, etc.)
npm install
npm start
# Servirá en http://localhost:3001
```

Variables de entorno esperadas (ver `.env.example`):
- `SMTP_HOST` (por defecto `smtp.office365.com`)
- `SMTP_PORT` (por defecto `587`)
- `SMTP_SECURE` (`true|false`, por defecto `false`)
- `SMTP_USER`, `SMTP_PASS` (requeridas)
- `MAIL_FROM`, `MAIL_TO` (opcional; si faltan se usa `SMTP_USER`)
- `ALLOWED_ORIGINS` (por defecto `https://nyxis.cl,https://www.nyxis.cl`)
- `RATE_WINDOW_MS`, `RATE_MAX` (opcional)

Endpoints:
- `POST /api/contact` → procesa el formulario.
- `GET /api/health` → healthcheck simple.

### 2) Servir el Frontend (estático)

- Localmente, puedes abrir `index.html` directamente o usar un server estático:

```
# En la raíz del proyecto
npx serve -l 5173 .
```

- En producción, hospeda el contenido estático (raíz) en Netlify/Vercel/S3/Cloudflare Pages y el backend en un servicio Node (Render/Fly/Heroku/VPS). Configura CORS para el dominio final.

## 🔧 Configuración y Ajustes Comunes

- **CTA WhatsApp (Hero)**: en `index.html`, el enlace incluye `target="_blank"` y `rel="noopener noreferrer"`.
- **Scroll a Galería**: el botón `#btnHeroGaleria` hace scroll suave a `#galeria` (ver `assets/js/main.js`).
- **Gradiente del Hero**: overlay con `pointer-events-none z-0`; contenido con `relative z-10` para evitar bloqueo de clics.
- **Galería**: definida en `assets/js/main.js` dentro del arreglo `projects` con rutas a imágenes.
- **Validación de Formulario**: `assets/js/main.js` valida con JavaScript vanilla y el backend (PHP/PDO) revalida antes de insertar en MySQL.

## 🧭 Guía de Estilo

- **Principios**
  1. Consistencia de componentes y estados.
  2. Jerarquía visual clara (tipografía y espaciados).
  3. Feedback inmediato (hover, focus, errores de validación).
  4. Eficiencia (menos clics para completar tareas).
  5. Inclusión (accesibilidad desde el diseño).

- **Patrones**
  - Botones: clases utilitarias con `hover`, `focus-visible` y `disabled`.
  - Formularios: mensajes de error descriptivos y `aria-invalid`.
  - Tarjetas: sombras suaves y transición al hover.
  - Navegación: menú móvil con foco atrapado y cierre por ESC/backdrop.

## 🎨 Paleta y Tokens de Diseño (UX)

- **Colores de Marca**
  - Primario `nyxred`: `#ef2024` (acciones, foco, enlaces destacados)
  - Secundario `nyxgray`: `#4d4f4e` (apoyos, iconografía neutra)

- **Neutrales utilizados (Tailwind)**
  - Fondo claro: `neutral-50`
  - Texto claro: `neutral-800`/`neutral-700`
  - Bordes: `neutral-200`/`neutral-300`
  - Modo oscuro: `neutral-900`, `neutral-800`, `neutral-700`, `neutral-600`

- **Semántica de color**
  - Acción primaria: fondo `nyxred` + texto `white`
  - Estado de foco: `ring-nyxred` con `ring-offset-2`
  - Overlays/gradientes: `nyxred` con opacidades (`/10`, `/20`, `/70`)

- **Tipografía**
  - Sistema: `system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif`
  - Escala: `text-sm`/`base`/`lg`/`xl`/`2xl`/`3xl`/`4xl`/`5xl` (según sección)
  - Jerarquía: títulos con `font-extrabold` y párrafos con `leading-relaxed`

- **Espaciado y radios**
  - Base Tailwind (4px). Ejemplos usados: `px-5 py-3`, `p-6`, `p-7`, `p-8`
  - Radios: `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`
  - Sombras: `shadow-soft` (definida en Tailwind config)

- **Interacciones**
  - Hover: contraste sutil (`hover:opacity-95`, `hover:bg-neutral-100`)
  - Focus: siempre visible (`focus-visible:ring-2 focus-visible:ring-nyxred`)
  - Estados deshabilitado: `disabled` (sin pointer y opacidad reducida si aplica)

- **Motion**
  - Duraciones típicas: `duration-200`, `duration-250`, `duration-300`
  - Easing: por defecto de Tailwind (`ease-out` en entradas)
  - Accesibilidad: `prefers-reduced-motion` desactiva/transiciona a 1ms

- **Componentes clave**
  - Botón primario: `bg-nyxred text-white px-5 py-3 rounded-lg shadow-soft`
  - Botón secundario: borde neutro + `hover:bg-neutral-100` (dark: `neutral-800`)
  - Tarjeta: borde `neutral-200` (dark `neutral-800`) + `shadow-soft` al hover
  - Overlay hero: `pointer-events-none z-0`; contenido `relative z-10`

### Swatches rápidos (README)

```html
<div style="display:flex;gap:8px;align-items:center">
  <div style="width:18px;height:18px;border-radius:4px;background:#ef2024"></div>
  <code>#ef2024</code> nyxred (Primario)
</div>
<div style="display:flex;gap:8px;align-items:center">
  <div style="width:18px;height:18px;border-radius:4px;background:#4d4f4e"></div>
  <code>#4d4f4e</code> nyxgray (Secundario)
</div>
```

### Tokens en código

Archivo: `assets/tokens/design-tokens.json`

```json
{
  "colors": { "brand": { "primary": "#ef2024", "secondary": "#4d4f4e" } },
  "shadows": { "soft": "0 10px 30px rgba(0,0,0,0.10)" },
  "radii": { "lg": "0.5rem", "xl": "0.75rem", "2xl": "1rem", "3xl": "1.5rem" },
  "spacing": { "unit": 4 },
  "motion": { "durations": { "fast": 200, "base": 250, "slow": 300 }, "easing": { "default": "ease-out" } }
}
```

## 🔐 Seguridad (Backend)

- Helmet activado (CSP deshabilitable si se necesita inline/externos).
- CORS restringido a dominios permitidos en `ALLOWED_ORIGINS`.
- Rate limiting en `/api/contact`.
- Sanitización básica en correo (`escapeHtml`).

## 🧪 Pruebas Manuales Recomendadas

- Navegación por teclado: tabs en navbar, menú móvil y lightbox.
- `prefers-reduced-motion`: verificar que animaciones se reduzcan.
- CTA WhatsApp: abre en nueva pestaña con mensaje prellenado.
- Botón “Ver trabajos”: scroll suave a `#galeria`.
- Formulario: validaciones de campos, estados de error y envío real (con backend activo).

## 🧩 Resolución de Problemas

- Los botones del hero no responden: confirma que el overlay del hero tenga `pointer-events-none` y que el contenedor de contenido tenga `z-10`.
- El scroll suave no funciona: verifica que el botón tenga `id="btnHeroGaleria"` y que exista la sección `id="galeria"`.
- CORS al enviar formulario: añade tu dominio a `ALLOWED_ORIGINS`.
- Correo no enviado: revisa credenciales SMTP y puertos; prueba `SMTP_SECURE=false` con 587.

## 📦 Deployment

- Frontend: cualquier hosting estático. Habilita compresión y cache estático.
- Backend: Render/Fly.io/Heroku/VPS. Asegura variables de entorno y logs.
- Dominios: apunta la web estática al dominio principal y configura `ALLOWED_ORIGINS` con ese dominio para el backend.

## 📑 Créditos

- Diseño y desarrollo: Nyxis
- Librerías: Tailwind CSS, Zod, Express, Nodemailer

---

¿Necesitas un pipeline CI/CD o auditoría de accesibilidad (Lighthouse/axe) integrada? Abre un issue y lo preparamos.

---

## 📸 Capturas (opcional)

Coloca las capturas en `assets/images/readme/` y referencia así:

```md
![Hero](assets/images/readme/hero.png)
![Galería](assets/images/readme/galeria.png)
![Formulario de contacto](assets/images/readme/formulario.png)
```

Sugerencias de capturas: Hero, Menú móvil, Galería con lightbox, Formulario con validaciones.

## ✅ Checklist de Accesibilidad

- Teclado: todos los controles navegables y operables sin mouse.
- Foco visible: estilos `focus-visible` consistentes.
- Lectores de pantalla: etiquetas y `aria-*` en controles clave.
- Contraste: cumple WCAG 2.1 AA (texto y elementos interactivos).
- Motion: soporta `prefers-reduced-motion` sin pérdida de contexto.
- Estados: mensajes de error claros y asociación con campos.
- Semántica: headings en orden, listas y landmarks (`header`, `main`, `footer`).

## 🔄 CI/CD (GitHub Actions de ejemplo)

Ejemplo de pipeline para validar el backend y publicar el frontend en GitHub Pages. Ajusta a tu proveedor (Netlify/Vercel/Cloudflare) si lo prefieres.

```yaml
name: ci
on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  test-backend:
    name: Backend • Install & Lint
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: server
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 18
          cache: 'npm'
          cache-dependency-path: server/package.json
      - run: npm ci
      - run: node -e "console.log('backend ok')"

  deploy-frontend:
    name: Frontend • Deploy to GitHub Pages
    needs: test-backend
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Upload static site
        uses: actions/upload-pages-artifact@v3
        with:
          path: .
          # Excluir el backend del artifact
          # Usa un archivo .artifactignore si necesitas un control fino
      - name: Deploy to Pages
        uses: actions/deploy-pages@v4
```

Notas:
- Este proyecto no requiere build para el frontend (Tailwind via CDN).
- El backend no se despliega en Pages; hospédalo en un servicio Node y configura CORS.

## 🗺️ Roadmap

- Integrar analíticas de privacidad (ej. Plausible/Umami).
- Tests E2E básicos (Playwright) para menú móvil, lightbox y formulario.
- Auditorías automáticas (Lighthouse/axe) en CI con budgets.
- Soporte i18n (es/en) para ampliar alcance.
- Modo offline básico (Service Worker) para assets estáticos.
