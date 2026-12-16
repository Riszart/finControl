# FinControl Web

Sistema web responsivo (**PWA**) de gestión financiera personal, control de deudas, servicios recurrentes y cobranzas con soporte multiusuario aislado en la nube mediante **PostgreSQL Row Level Security (RLS)**.

## Funcionalidades principales

* **Autenticación y privacidad en la nube (RLS):** Registro e inicio de sesión independiente (`/login`, `/registro`). Cada usuario opera exclusivamente sobre sus propios datos mediante políticas `auth.uid() = user_id` en PostgreSQL.
* **Dashboard ejecutivo (`/dashboard`):** Liquidez total consolidada en Soles (`PEN`) con conversión referencial a Dólares (`USD`), ingresos y gastos del mes, balance neto, distribución de gastos por categoría, total *Me Deben*, total *Por Pagar* y bandeja de alertas próximas.
* **Movimientos y flujo de caja (`/movimientos`):** Registro rápido de gastos, ingresos y transferencias entre cuentas propias mediante transacciones atómicas en PostgreSQL (`registrar_movimiento_acid` y `eliminar_movimiento_acid` con reversión automática de saldos), además de historial con filtros combinables.
* **Cobranzas y dinero prestado (`/cobranzas`):** Agenda privada de contactos (con enlace directo de llamada y WhatsApp), registro de préstamos otorgados con interés opcional, adelantos/abonos parciales (`registrar_abono_prestamo`), estados automáticos (`PENDIENTE` → `PARCIAL` → `PAGADO`) e historial desplegable por préstamo.
* **Servicios básicos y suscripciones (`/servicios`):** Control de recibos (luz, agua, internet) y suscripciones automáticas con alertas visuales de vencimiento y reprogramación automática `+1 mes` al marcar como pagado (`pagar_servicio_acid`).
* **Deudas por pagar y tarjetas (`/deudas`):** Gestión de tarjetas de crédito (día de corte y fecha límite de pago) y préstamos personales recibidos con interés porcentual opcional y registro de cuotas o pagos totales (`pagar_deuda_acid`).
* **Cuentas y liquidez (`/cuentas`):** Administración de tarjetas de débito, billeteras digitales (Yape/Plin), efectivo y tarjetas de crédito en `PEN` o `USD`.
* **Categorías (`/categorias`):** Gestión de categorías personalizables de ingresos y gastos.
* **Ajustes y respaldos (`/perfil`):** Configuración del nombre visible, tipo de cambio referencial `USD → PEN`, días de anticipación para alertas y descarga de copia de seguridad completa en formato `JSON`.

## Tecnologías utilizadas

* **Frontend / Framework:** Next.js 15 (App Router), React 19, TypeScript
* **Estilos e iconos:** Tailwind CSS, Lucide React
* **Backend y Base de Datos:** Supabase (PostgreSQL, Auth, SSR y Row Level Security)
* **PWA:** Web App Manifest (`public/manifest.json`)
* **Despliegue:** Vercel

## Estructura del proyecto

```text
fincontrol-web/
├── public/
│   └── manifest.json
├── supabase/
│   ├── schema.sql          # Tablas 3FN, RLS y trigger de onboarding
│   ├── sprint2_rpc.sql     # Funciones ACID de movimientos
│   ├── sprint3_rpc.sql     # Funciones ACID de servicios y deudas
│   └── sprint4_rpc.sql     # Funciones ACID de cobranzas y abonos
├── src/
│   ├── app/                # Rutas Next.js (dashboard, movimientos, cobranzas, servicios, deudas, cuentas, categorias, perfil, login, registro)
│   ├── components/         # AppShell, modales y clientes interactivos por módulo
│   ├── lib/supabase/       # Clientes browser y server de Supabase
│   ├── types/database.ts   # Tipos TypeScript de las entidades
│   └── middleware.ts       # Protección de rutas privadas y manejo de sesión
├── .env.example
└── package.json
