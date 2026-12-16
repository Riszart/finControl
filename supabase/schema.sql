-- ============================================================================
-- FINCONTROL WEB — ESQUEMA COMPLETO POSTGRESQL / SUPABASE (SPRINT 1 A 4)
-- Incluye: 10 Tablas 3FN, Políticas RLS estrictas, Trigger Onboarding y RPCs
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PERFILES DE USUARIO
CREATE TABLE IF NOT EXISTS perfiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre_completo VARCHAR(100) NOT NULL DEFAULT 'Usuario',
    moneda_principal CHAR(3) NOT NULL DEFAULT 'PEN' CHECK (moneda_principal IN ('PEN', 'USD')),
    tipo_cambio_usd NUMERIC(8, 4) NOT NULL DEFAULT 3.7500 CHECK (tipo_cambio_usd > 0),
    dias_anticipacion_alerta INT NOT NULL DEFAULT 3 CHECK (dias_anticipacion_alerta BETWEEN 1 AND 30),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CUENTAS DE LIQUIDEZ
CREATE TABLE IF NOT EXISTS cuentas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre VARCHAR(80) NOT NULL,
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('DEBITO', 'BILLETERA_DIGITAL', 'EFECTIVO', 'CREDITO')),
    moneda CHAR(3) NOT NULL DEFAULT 'PEN' CHECK (moneda IN ('PEN', 'USD')),
    saldo_actual NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    color_hex VARCHAR(7) DEFAULT '#1A5F7A',
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CATEGORÍAS
CREATE TABLE IF NOT EXISTS categorias (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre VARCHAR(60) NOT NULL,
    tipo VARCHAR(15) NOT NULL CHECK (tipo IN ('INGRESO', 'GASTO')),
    icono VARCHAR(30) DEFAULT 'wallet',
    color_hex VARCHAR(7) DEFAULT '#0F2744'
);

-- 4. MOVIMIENTOS FINANCIEROS
CREATE TABLE IF NOT EXISTS movimientos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    cuenta_id UUID NOT NULL REFERENCES cuentas(id) ON DELETE RESTRICT,
    cuenta_destino_id UUID REFERENCES cuentas(id) ON DELETE RESTRICT,
    categoria_id UUID REFERENCES categorias(id) ON DELETE SET NULL,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('INGRESO', 'GASTO', 'TRANSFERENCIA')),
    monto NUMERIC(12, 2) NOT NULL CHECK (monto > 0),
    moneda CHAR(3) NOT NULL DEFAULT 'PEN' CHECK (moneda IN ('PEN', 'USD')),
    descripcion VARCHAR(200),
    fecha_movimiento TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. SERVICIOS BÁSICOS Y SUSCRIPCIONES
CREATE TABLE IF NOT EXISTS servicios_recurrentes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    categoria_id UUID REFERENCES categorias(id) ON DELETE SET NULL,
    cuenta_predeterminada_id UUID REFERENCES cuentas(id) ON DELETE SET NULL,
    nombre VARCHAR(100) NOT NULL,
    tipo_servicio VARCHAR(25) NOT NULL CHECK (tipo_servicio IN ('SERVICIO_BASICO', 'SUSCRIPCION')),
    monto_estimado NUMERIC(12, 2) NOT NULL CHECK (monto_estimado >= 0),
    moneda CHAR(3) NOT NULL DEFAULT 'PEN' CHECK (moneda IN ('PEN', 'USD')),
    dia_vencimiento INT NOT NULL CHECK (dia_vencimiento BETWEEN 1 AND 31),
    proximo_vencimiento DATE NOT NULL,
    estado_mes VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado_mes IN ('PENDIENTE', 'PAGADO')),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- 6. DEUDAS POR PAGAR
CREATE TABLE IF NOT EXISTS deudas_por_pagar (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    tipo_deuda VARCHAR(25) NOT NULL CHECK (tipo_deuda IN ('TARJETA_CREDITO', 'PRESTAMO_PERSONAL')),
    acreedor VARCHAR(100) NOT NULL,
    descripcion VARCHAR(200),
    moneda CHAR(3) NOT NULL DEFAULT 'PEN' CHECK (moneda IN ('PEN', 'USD')),
    monto_capital NUMERIC(12, 2) NOT NULL CHECK (monto_capital > 0),
    tiene_interes BOOLEAN NOT NULL DEFAULT FALSE,
    tasa_interes_porcentaje NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    monto_total_pagar NUMERIC(12, 2) NOT NULL CHECK (monto_total_pagar >= monto_capital),
    monto_pagado NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    dia_corte INT CHECK (dia_corte BETWEEN 1 AND 31),
    fecha_vencimiento DATE NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'PARCIAL', 'PAGADO'))
);

-- 7. HISTORIAL DE PAGOS A DEUDAS PROPIAS
CREATE TABLE IF NOT EXISTS pagos_deudas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    deuda_id UUID NOT NULL REFERENCES deudas_por_pagar(id) ON DELETE CASCADE,
    cuenta_origen_id UUID NOT NULL REFERENCES cuentas(id) ON DELETE RESTRICT,
    monto_pagado NUMERIC(12, 2) NOT NULL CHECK (monto_pagado > 0),
    fecha_pago TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    nota VARCHAR(150)
);

-- 8. CONTACTOS (Deudores)
CREATE TABLE IF NOT EXISTS contactos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(25),
    relacion VARCHAR(50),
    notas TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. PRÉSTAMOS OTORGADOS (Cuentas por Cobrar)
CREATE TABLE IF NOT EXISTS prestamos_otorgados (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    contacto_id UUID NOT NULL REFERENCES contactos(id) ON DELETE RESTRICT,
    cuenta_origen_id UUID NOT NULL REFERENCES cuentas(id) ON DELETE RESTRICT,
    motivo VARCHAR(200),
    moneda CHAR(3) NOT NULL DEFAULT 'PEN' CHECK (moneda IN ('PEN', 'USD')),
    monto_prestado NUMERIC(12, 2) NOT NULL CHECK (monto_prestado > 0),
    tiene_interes BOOLEAN NOT NULL DEFAULT FALSE,
    interes_monto NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (interes_monto >= 0),
    monto_cobrado NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (monto_cobrado >= 0),
    fecha_prestamo DATE NOT NULL DEFAULT CURRENT_DATE,
    fecha_limite_pago DATE,
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'PARCIAL', 'PAGADO'))
);

-- 10. ABONOS / ADELANTOS RECIBIDOS
CREATE TABLE IF NOT EXISTS abonos_prestamos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    prestamo_id UUID NOT NULL REFERENCES prestamos_otorgados(id) ON DELETE CASCADE,
    cuenta_destino_id UUID NOT NULL REFERENCES cuentas(id) ON DELETE RESTRICT,
    monto_abono NUMERIC(12, 2) NOT NULL CHECK (monto_abono > 0),
    fecha_abono TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    nota VARCHAR(150)
);

-- ============================================================================
-- AISLAMIENTO ESTRICTO MULTI-USUARIO (ROW LEVEL SECURITY - RLS)
-- ============================================================================
ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuentas ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE servicios_recurrentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE deudas_por_pagar ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos_deudas ENABLE ROW LEVEL SECURITY;
ALTER TABLE contactos ENABLE ROW LEVEL SECURITY;
ALTER TABLE prestamos_otorgados ENABLE ROW LEVEL SECURITY;
ALTER TABLE abonos_prestamos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "RLS_perfiles" ON perfiles FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "RLS_cuentas" ON cuentas FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "RLS_categorias" ON categorias FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "RLS_movimientos" ON movimientos FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "RLS_servicios" ON servicios_recurrentes FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "RLS_deudas" ON deudas_por_pagar FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "RLS_pagos_deudas" ON pagos_deudas FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "RLS_contactos" ON contactos FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "RLS_prestamos" ON prestamos_otorgados FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "RLS_abonos" ON abonos_prestamos FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- TRIGGER AUTOMÁTICO DE ONBOARDING AL REGISTRARSE UN NUEVO USUARIO
-- Crea su perfil, sus cuentas base (Débito, Yape, Efectivo) y categorías iniciales
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    INSERT INTO public.perfiles (id, nombre_completo)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nombre_completo', 'Mi Cuenta'));

    -- Cuentas sugeridas iniciales (pueden editarse o eliminarse)
    INSERT INTO public.cuentas (user_id, nombre, tipo, moneda, saldo_actual, color_hex) VALUES
        (NEW.id, 'Tarjeta Débito Principal', 'DEBITO', 'PEN', 0.00, '#0F2744'),
        (NEW.id, 'Yape / Billetera Digital', 'BILLETERA_DIGITAL', 'PEN', 0.00, '#7C3AED'),
        (NEW.id, 'Efectivo en Mano', 'EFECTIVO', 'PEN', 0.00, '#15803D');

    -- Categorías predeterminadas
    INSERT INTO public.categorias (user_id, nombre, tipo, icono, color_hex) VALUES
        (NEW.id, 'Alimentación', 'GASTO', 'utensils', '#EA580C'),
        (NEW.id, 'Transporte', 'GASTO', 'car', '#0284C7'),
        (NEW.id, 'Servicios Básicos (Luz/Agua)', 'GASTO', 'zap', '#D97706'),
        (NEW.id, 'Suscripciones', 'GASTO', 'repeat', '#7C3AED'),
        (NEW.id, 'Salud y Otros', 'GASTO', 'heart', '#DC2626'),
        (NEW.id, 'Sueldo', 'INGRESO', 'briefcase', '#15803D'),
        (NEW.id, 'Ingresos Extra', 'INGRESO', 'plus-circle', '#0D9488'),
        (NEW.id, 'Cobro de Préstamo', 'INGRESO', 'hand-coins', '#2563EB');

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- FUNCIÓN TRANSACCIONAL (RPC) PARA ABONOS DE PRÉSTAMOS (LISTA PARA SPRINT 4)
-- ============================================================================
CREATE OR REPLACE FUNCTION registrar_abono_prestamo(
    p_prestamo_id UUID,
    p_cuenta_destino_id UUID,
    p_monto_abono NUMERIC,
    p_nota VARCHAR DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_total_exigible NUMERIC;
    v_nuevo_cobrado NUMERIC;
    v_nuevo_estado VARCHAR(20);
BEGIN
    SELECT (monto_prestado + interes_monto), (monto_cobrado + p_monto_abono)
    INTO v_total_exigible, v_nuevo_cobrado
    FROM prestamos_otorgados
    WHERE id = p_prestamo_id AND user_id = v_user_id AND estado != 'PAGADO'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Préstamo no encontrado o ya liquidado';
    END IF;

    IF p_monto_abono <= 0 OR v_nuevo_cobrado > v_total_exigible THEN
        RAISE EXCEPTION 'El monto de abono excede el saldo pendiente';
    END IF;

    v_nuevo_estado := CASE WHEN v_nuevo_cobrado = v_total_exigible THEN 'PAGADO' ELSE 'PARCIAL' END;

    INSERT INTO abonos_prestamos (user_id, prestamo_id, cuenta_destino_id, monto_abono, nota)
    VALUES (v_user_id, p_prestamo_id, p_cuenta_destino_id, p_monto_abono, p_nota);

    UPDATE prestamos_otorgados
    SET monto_cobrado = v_nuevo_cobrado, estado = v_nuevo_estado
    WHERE id = p_prestamo_id AND user_id = v_user_id;

    UPDATE cuentas
    SET saldo_actual = saldo_actual + p_monto_abono
    WHERE id = p_cuenta_destino_id AND user_id = v_user_id;

    INSERT INTO movimientos (user_id, cuenta_id, tipo, monto, descripcion)
    VALUES (v_user_id, p_cuenta_destino_id, 'INGRESO', p_monto_abono, COALESCE(p_nota, 'Abono de préstamo recibido'));

    RETURN jsonb_build_object('estado', v_nuevo_estado, 'saldo_restante', v_total_exigible - v_nuevo_cobrado);
END;
$$;
