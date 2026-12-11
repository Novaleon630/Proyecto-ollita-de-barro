# 🍲 Ollita de Barro

Aplicación web del restaurante familiar **Ollita de Barro** (La Paz, Bolivia). Los clientes pueden ver el menú del día, hacer pedidos para recoger, pagar con QR y reservar mesa. El administrador gestiona platos, pedidos y reservas, y ve reportes de ventas con gráficos, un reporte en PDF y la bitácora de accesos.

Proyecto de la materia **Tecnologías y Aplicaciones Web (TAW)**.


## Tecnologías

| Parte | Tecnologías |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, lucide-react |
| Backend | NestJS 12, TypeScript, TypeORM, class-validator, JWT, bcrypt, pdfkit, Swagger |
| Base de datos | MySQL 8 |

## Funcionalidades

**Clientes y visitantes**
- Menú con almuerzos (lunes a viernes) y especiales (fin de semana).
- Carrito y pedidos para recoger, con pago por QR y seguimiento del estado ("Mis pedidos").
- Reserva de mesa con verificación de disponibilidad.
- Registro con medidor de contraseña (débil, intermedia o fuerte) y recuperación de contraseña por correo.
- Página "Sobre nosotros" con la historia y las fotos del local.

**Administrador**
- CRUD de platos con foto y eliminación lógica (se pueden restaurar).
- Gestión de pedidos y reservas (confirmar, marcar listo, entregado, cancelar...).
- Reportes de ventas con gráficos (7, 30 o 90 días) y descarga del **reporte de ganancias en PDF**.
- **Bitácora de accesos**: quién ingresó y salió, IP, navegador, fecha y hora.

**Seguridad**
- Login con JWT, roles (cliente y administrador) y CAPTCHA.
- Bloqueo de la cuenta por 15 minutos después de 3 intentos fallidos.
- Contraseñas guardadas con bcrypt.
- Validación de todos los datos de entrada en el backend (class-validator) y en los formularios.

## Requisitos del proyecto

| # | Requisito | Dónde está |
|---|---|---|
| 1 | Objetivo definido | Web de pedidos para recoger (pago QR) y reservas de mesa del restaurante, con panel de administración. Página de Inicio y este README |
| 2 | Menú | Barra lateral de navegación que cambia según el rol: visitante, cliente o administrador (`frontend/src/components/Layout.tsx`) |
| 3 | CRUD con eliminación lógica | Admin → Platos: crear, editar, eliminar y **restaurar**. Platos y mesas usan `softDelete` y la columna `eliminadoEn` (`platos.service.ts`, `reservas.service.ts`) |
| 4 | Frontend en React | `frontend/`: React 19 + TypeScript + Vite + Tailwind CSS 4 |
| 5 | Backend en NestJS | `backend/`: módulos `auth`, `users`, `platos`, `pedidos`, `reservas` y `reportes`, con TypeORM y MySQL |
| 6 | Validaciones | DTO con class-validator + `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`) y validaciones en los formularios |
| 7 | Reporte en PDF | Admin → Reportes → "Descargar PDF": reporte de ganancias con pdfkit (`GET /reportes/pdf`, `reportes-pdf.service.ts`) |
| 8 | Gráfico estadístico | Admin → Reportes: ventas por día, platos más vendidos, ventas por categoría y estado de los pedidos (`components/graficos.tsx`) |
| 9 | Contraseña débil, intermedia o fuerte, encriptada | Medidor en el registro (`PasswordMeter.tsx`), el backend rechaza las débiles (`password-strength.ts`) y se guardan con bcrypt |
| 10 | Login, permisos y CAPTCHA | `auth/`: login con JWT, roles cliente y administrador (`@Admin()`, `RolesGuard`, `RutaAdmin`) y CAPTCHA (`captcha.service.ts`) |
| 11 | 3 intentos y bloqueo temporal | `auth.service.ts`: después de 3 contraseñas incorrectas, la cuenta se bloquea 15 minutos |
| 12 | Recuperar contraseña | "¿Se olvidó la contraseña?" en Ingresar → código de 6 dígitos por correo, válido por 10 minutos (`recovery.service.ts`) |
| 13 | Log de acceso | Tabla `logs_acceso` (ingreso y salida, IP, navegador, fecha y hora) y pantalla Admin → Bitácora |
| 14 | Funciona en el celular | Diseño responsive; en el celular la barra lateral se abre con ☰ |
| 15 | Documentación de la API | Swagger en `/docs` ([ver la API publicada](https://ollita-de-barro-api.onrender.com/docs)) |
| 16 | GitHub | Este repositorio |
| 17 | Publicado en un sitio gratuito | Página: https://ollita-de-barro.vercel.app (Vercel) · API: https://ollita-de-barro-api.onrender.com (Render) · Base de datos: TiDB Cloud (MySQL) |
| 18 | Docker | `docker-compose.yml` + `backend/Dockerfile` + `frontend/Dockerfile`: `docker compose up -d --build` levanta MySQL, backend y frontend (http://localhost:8080) |
| 19 | Kubernetes | Carpeta `k8s/` (namespace, MySQL con disco persistente, backend y frontend): `kubectl apply -f k8s/` |
| 20 | Agente inteligente (opcional) | _(no implementado)_ |

## Estructura

```
Proyecto-ollita-de-barro/
├── backend/                 API en NestJS
│   ├── src/
│   │   ├── auth/            login, JWT, roles, CAPTCHA, recuperación, bitácora
│   │   ├── users/           registro y creación del administrador inicial
│   │   ├── platos/          menú (CRUD y fotos)
│   │   ├── pedidos/         pedidos y pagos
│   │   ├── reservas/        mesas y reservas
│   │   ├── reportes/        estadísticas y reporte PDF
│   │   └── main.ts          arranque, CORS, validación y Swagger
│   └── .env.example         variables de entorno de ejemplo
├── frontend/                Interfaz en React
│   ├── src/
│   │   ├── components/      Layout (barra lateral), rutas protegidas, gráficos...
│   │   ├── pages/           una página por pantalla
│   │   ├── context/         sesión y carrito
│   │   └── lib/             llamadas a la API y utilidades
│   └── public/              imágenes públicas (QR de pago, fotos del local)
└── docs/capturas/           capturas de pantalla para este README
```

## Cómo ejecutarlo en tu computadora

### 1. Requisitos

- [Node.js](https://nodejs.org) 22 o superior
- [MySQL](https://dev.mysql.com/downloads/) 8 (o XAMPP/WAMP con MySQL)
- Git

### 2. Clonar el repositorio

```bash
git clone https://github.com/Novaleon630/Proyecto-ollita-de-barro.git
cd Proyecto-ollita-de-barro
```

### 3. Crear la base de datos

En MySQL, crea una base vacía (las tablas se crean solas al iniciar el backend):

```sql
CREATE DATABASE ollita_de_barro;
```

### 4. Backend

```bash
cd backend
npm install
cp .env.example .env      # en Windows: copy .env.example .env
```

Abre `backend/.env` y completa por lo menos `DB_USER`, `DB_PASSWORD`, `DB_NAME` y `JWT_SECRET` (más abajo están todas las variables). Después:

```bash
npm run start:dev
```

La API queda en http://localhost:3000 y su documentación en http://localhost:3000/docs

### 5. Frontend

En otra terminal:

```bash
cd frontend
npm install
npm run dev
```

La página queda en http://localhost:5173

### 6. Primer administrador

La primera vez que arranca, el backend crea un administrador con `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env` (la contraseña no puede ser débil). Después de crearlo, borra `ADMIN_PASSWORD` del `.env`.

## Variables de entorno del backend

| Variable | Para qué sirve | Ejemplo |
|---|---|---|
| `PORT` | Puerto de la API | `3000` |
| `FRONTEND_URL` | Dirección del frontend (CORS) | `http://localhost:5173` |
| `DB_HOST`, `DB_PORT` | Servidor MySQL | `localhost`, `3306` |
| `DB_USER`, `DB_PASSWORD` | Usuario de MySQL | `root`, `tu_clave` |
| `DB_NAME` | Nombre de la base | `ollita_de_barro` |
| `JWT_SECRET` | Clave para firmar los tokens (**obligatoria**, larga y secreta) | `una-frase-larga-y-secreta` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Administrador inicial | `admin@ollita.bo` |
| `ADMIN_NOMBRE`, `ADMIN_TELEFONO` | Datos del administrador inicial (opcional) | `Administrador` |
| `MAIL_USER`, `MAIL_PASS` | Gmail y contraseña de aplicación para enviar el código de recuperación. Sin ellos, en desarrollo el código se muestra en la consola del backend | `ollita@gmail.com` |
| `NOMBRE_RESTAURANTE` | Nombre que aparece en los correos | `Ollita de Barro` |
| `PEDIDO_HORA_DESDE`, `PEDIDO_HORA_HASTA` | Horario para recoger pedidos | `08:00`, `20:00` |
| `PEDIDO_ANTICIPACION_MIN` | Minutos mínimos de anticipación de un pedido | `60` |
| `PEDIDO_VENCE_MIN` | Minutos para pagar antes de que el pedido venza | `30` |
| `RESERVA_HORA_DESDE`, `RESERVA_HORA_HASTA` | Horario de reservas | `08:00`, `20:00` |
| `RESERVA_ANTICIPACION_MIN` | Minutos mínimos de anticipación de una reserva | `120` |
| `RESERVA_DURACION_MIN` | Duración de cada reserva en minutos | `120` |
| `RESERVA_VENCE_HORAS` | Horas para confirmar antes de que venza | `24` |
| `RESERVA_MAX_SIMULTANEAS` | Reservas al mismo tiempo como máximo | `7` |

El frontend usa una sola variable opcional, `VITE_API_URL` (por defecto `http://localhost:3000`), en `frontend/.env`.

## Documentación de la API (Swagger)

Con el backend encendido, abre http://localhost:3000/docs. Para probar las rutas con candado:


## Autor

Proyecto desarrollado por **Novaleon630** para la materia Tecnologías y Aplicaciones Web.
