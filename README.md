# Intelligent CRM — Deyac

> CRM inteligente para gestión y prospección comercial de leads con investigación automática vía Grok API y mensajes personalizados.

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | Vue 3 + Vite + Tailwind CSS |
| Backend | Node.js + Express |
| Base de datos | PostgreSQL (Supabase) |
| Auth | Supabase Auth |
| Colas | BullMQ + Redis |
| IA | xAI Grok API |
| Email | Resend |

## Estructura del monorepo

```
CRM-Leads-Deyac/
├── frontend/        # Vue 3 + Vite (puerto 5173)
├── backend/         # Node.js + Express (puerto 3000)
├── database/        # Migraciones SQL
└── docs/            # Documentación
```

## Inicio rápido

### Requisitos previos

- Node.js 20+
- Una cuenta de [Supabase](https://supabase.com)
- Un servidor Redis (local con Docker o [Upstash](https://upstash.com))
- API Key de [xAI Grok](https://x.ai/api)
- API Key de [Resend](https://resend.com)

### 1. Configurar variables de entorno

```bash
# Backend
cp backend/.env.example backend/.env
# Editar backend/.env con tus credenciales

# Frontend
cp frontend/.env.example frontend/.env
# Editar frontend/.env con tu URL de Supabase y anon key
```

### 2. Configurar base de datos

Ejecuta las migraciones en orden en el SQL Editor de Supabase:

```
database/migrations/001_create_companies.sql
database/migrations/002_create_leads.sql
database/migrations/003_create_research.sql
database/migrations/004_create_messages.sql
database/migrations/005_create_activity_log.sql
database/migrations/006_create_rls_policies.sql
```

### 3. Instalar dependencias

```bash
# Frontend
cd frontend && npm install

# Backend
cd backend && npm install
```

### 4. Levantar el proyecto

```bash
# Terminal 1 — Backend (API + Workers)
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Abre http://localhost:5173

### 5. Configurar el formulario existente

Modifica el `fetch` de tu formulario HTML para enviar al nuevo endpoint:

```js
// Antes (Apps Script)
fetch('https://script.google.com/macros/s/...', { ... })

// Ahora (CRM)
const body = JSON.stringify({ first_name, last_name, email, phone, source: 'form-contacto' })
const signature = await hmacSha256(body, WEBHOOK_SECRET) // Ver docs/webhook-setup.md

fetch('https://tu-backend.com/api/webhooks/lead', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Webhook-Secret': signature,
  },
  body,
})
```

## Flujo de trabajo

```
Lead llega por formulario
  → Webhook valida firma HMAC
  → Se crea/actualiza lead en BD
  → Research worker investiga con Grok
  → Message worker genera email personalizado
  → Usuario aprueba/edita en el CRM
  → Email worker envía con Resend
```

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Desarrollo con hot reload |
| `npm run build` | Build de producción (frontend) |
| `npm start` | Producción (backend) |
| `npm run lint` | Linting |
| `npm run format` | Formateo con Prettier |

## Variables de entorno

Ver [backend/.env.example](backend/.env.example) y [frontend/.env.example](frontend/.env.example)

## Fases de desarrollo

- [x] **Fase 0** — Setup inicial y arquitectura base ✅
- [ ] **Fase 1** — Auth + layout del CRM
- [ ] **Fase 2** — Webhook + recepción de leads
- [ ] **Fase 3** — Gestión de empresas
- [ ] **Fase 4** — Investigación con Grok
- [ ] **Fase 5** — Generación y aprobación de mensajes
- [ ] **Fase 6** — Envío de emails
- [ ] **Fase 7** — Dashboard e historial
- [ ] **Fase 8** — Pulido y producción
