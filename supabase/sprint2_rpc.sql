-- ============================================================================
-- FINCONTROL WEB — SPRINT 2: FUNCIONES TRANSACCIONALES ACID PARA MOVIMIENTOS
-- Ejecutar este script en Supabase > SQL Editor > New Query > Run
-- ============================================================================

-- 1. REGISTRAR MOVIMIENTO (INGRESO, GASTO O TRANSFERENCIA) CON ACTUALIZACIÓN ATÓMICA
CREATE OR REPLACE FUNCTION public.registrar_movimiento_acid(
    p_tipo VARCHAR,
    p_cuenta_id UUID,
    p_monto NUMERIC,
    p_categoria_id UUID DEFAULT NULL,
    p_cuenta_destino_id UUID DEFAULT NULL,
    p_descripcion VARCHAR DEFAULT NULL,
    p_fecha TIMESTAMPTZ DEFAULT NOW()
) RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_cuenta_origen RECORD;
    v_cuenta_dest RECORD;
    v_mov_id UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada';
    END IF;

    IF p_monto <= 0 THEN
        RAISE EXCEPTION 'El monto debe ser mayor a cero';
    END IF;

    -- Bloquear fila de cuenta principal para evitar condiciones de carrera
    SELECT * INTO v_cuenta_origen
    FROM cuentas
    WHERE id = p_cuenta_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cuenta principal no encontrada';
    END IF;

    IF p_tipo = 'INGRESO' THEN
        UPDATE cuentas
        SET saldo_actual = saldo_actual + p_monto
        WHERE id = p_cuenta_id AND user_id = v_user_id;

    ELSIF p_tipo = 'GASTO' THEN
        UPDATE cuentas
        SET saldo_actual = saldo_actual - p_monto
        WHERE id = p_cuenta_id AND user_id = v_user_id;

    ELSIF p_tipo = 'TRANSFERENCIA' THEN
        IF p_cuenta_destino_id IS NULL OR p_cuenta_destino_id = p_cuenta_id THEN
            RAISE EXCEPTION 'Debes seleccionar una cuenta destino diferente a la de origen';
        END IF;

        SELECT * INTO v_cuenta_dest
        FROM cuentas
        WHERE id = p_cuenta_destino_id AND user_id = v_user_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Cuenta destino no encontrada';
        END IF;

        IF v_cuenta_origen.moneda != v_cuenta_dest.moneda THEN
            RAISE EXCEPTION 'Las transferencias directas requieren cuentas en la misma moneda (% vs %)', v_cuenta_origen.moneda, v_cuenta_dest.moneda;
        END IF;

        UPDATE cuentas
        SET saldo_actual = saldo_actual - p_monto
        WHERE id = p_cuenta_id AND user_id = v_user_id;

        UPDATE cuentas
        SET saldo_actual = saldo_actual + p_monto
        WHERE id = p_cuenta_destino_id AND user_id = v_user_id;
    ELSE
        RAISE EXCEPTION 'Tipo de movimiento inválido';
    END IF;

    INSERT INTO movimientos (
        user_id, cuenta_id, cuenta_destino_id, categoria_id,
        tipo, monto, moneda, descripcion, fecha_movimiento
    ) VALUES (
        v_user_id, p_cuenta_id,
        CASE WHEN p_tipo = 'TRANSFERENCIA' THEN p_cuenta_destino_id ELSE NULL END,
        CASE WHEN p_tipo = 'TRANSFERENCIA' THEN NULL ELSE p_categoria_id END,
        p_tipo, p_monto, v_cuenta_origen.moneda, p_descripcion, COALESCE(p_fecha, NOW())
    ) RETURNING id INTO v_mov_id;

    RETURN v_mov_id;
END;
$$;

-- 2. ELIMINAR MOVIMIENTO REVIRTIENDO EL SALDO DE FORMA ATÓMICA
CREATE OR REPLACE FUNCTION public.eliminar_movimiento_acid(
    p_movimiento_id UUID
) RETURNS VOID LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_mov RECORD;
BEGIN
    SELECT * INTO v_mov
    FROM movimientos
    WHERE id = p_movimiento_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Movimiento no encontrado';
    END IF;

    IF v_mov.tipo = 'INGRESO' THEN
        UPDATE cuentas SET saldo_actual = saldo_actual - v_mov.monto
        WHERE id = v_mov.cuenta_id AND user_id = v_user_id;
    ELSIF v_mov.tipo = 'GASTO' THEN
        UPDATE cuentas SET saldo_actual = saldo_actual + v_mov.monto
        WHERE id = v_mov.cuenta_id AND user_id = v_user_id;
    ELSIF v_mov.tipo = 'TRANSFERENCIA' THEN
        UPDATE cuentas SET saldo_actual = saldo_actual + v_mov.monto
        WHERE id = v_mov.cuenta_id AND user_id = v_user_id;
        UPDATE cuentas SET saldo_actual = saldo_actual - v_mov.monto
        WHERE id = v_mov.cuenta_destino_id AND user_id = v_user_id;
    END IF;

    DELETE FROM movimientos WHERE id = p_movimiento_id AND user_id = v_user_id;
END;
$$;
