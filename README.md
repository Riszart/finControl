# FinControl Web — Sprint 2 (Movimientos, Transferencias, Multi-moneda y Dashboard Analítico)

## Novedades del Sprint 2
1. **Funciones Transaccionales ACID (`supabase/sprint2_rpc.sql`)**:
   - `registrar_movimiento_acid`: Registra ingresos, gastos y transferencias internas actualizando saldos en una sola transacción atómica.
   - `eliminar_movimiento_acid`: Elimina un movimiento y revierte automáticamente el saldo afectado.
2. **Módulo de Movimientos (`/movimientos`)**:
   - Modal rápido para registrar **Gasto**, **Ingreso** o **Transferencia entre cuentas propias** (ej. Débito a Yape o Efectivo).
   - Historial con filtros por tipo, cuenta, categoría y búsqueda por texto.
3. **Dashboard Analítico (`/dashboard`)**:
   - Cálculo real de **Ingresos del Mes**, **Gastos del Mes**, **Balance Neto** y gráfico de barras de **Dónde va tu dinero por categoría**.
4. **Ajustes Multi-Moneda (`/perfil`)**:
   - Configuración del tipo de cambio USD → PEN y días de anticipación para alertas.

## Cómo actualizar desde el Sprint 1
1. Abre **Supabase > SQL Editor > New Query**, pega el contenido de `supabase/sprint2_rpc.sql` y pulsa **Run**.
2. Reemplaza la carpeta `src/` (y `public/`) con los archivos de este ZIP (manteniendo tu `.env.local`).
3. Ejecuta `npm run dev`.
