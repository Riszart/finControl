-- ============================================================================
-- FINCONTROL WEB — SPRINT 4: FUNCIONES TRANSACCIONALES ACID (COBRANZAS)
-- Ejecutar este script en Supabase > SQL Editor > New Query > Run
-- ============================================================================

-- 1. OTORGAR PRÉSTAMO A UN CONTACTO (Descuenta cuenta origen y crea cuenta por cobrar)
CREATE OR REPLACE FUNCTION public.crear_prestamo_acid(
    p_contacto_id UUID,
    p_cuenta_origen_id UUID,
    p_monto_prestado NUMERIC,
    p_tiene_interes BOOLEAN DEFAULT FALSE,
    p_interes_monto NUMERIC DEFAULT 0.00,
    p_motivo VARCHAR DEFAULT NULL,
    p_fecha_prestamo DATE DEFAULT CURRENT_DATE,
    p_fecha_limite_pago DATE DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_cuenta RECORD;
    v_contacto RECORD;
    v_prestamo_id UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada';
    END IF;

    IF p_monto_prestado <= 0 THEN
        RAISE EXCEPTION 'El monto del préstamo debe ser mayor a cero';
    END IF;

    SELECT * INTO v_contacto
    FROM contactos
    WHERE id = p_contacto_id AND user_id = v_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Contacto no encontrado';
    END IF;

    SELECT * INTO v_cuenta
    FROM cuentas
    WHERE id = p_cuenta_origen_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cuenta de origen no encontrada';
    END IF;

    -- 1. Descontar saldo de la cuenta origen
    UPDATE cuentas
    SET saldo_actual = saldo_actual - p_monto_prestado
    WHERE id = p_cuenta_origen_id AND user_id = v_user_id;

    -- 2. Crear el préstamo otorgado en estado PENDIENTE
    INSERT INTO prestamos_otorgados (
        user_id, contacto_id, cuenta_origen_id, motivo, moneda,
        monto_prestado, tiene_interes, interes_monto, monto_cobrado,
        fecha_prestamo, fecha_limite_pago, estado
    ) VALUES (
        v_user_id, p_contacto_id, p_cuenta_origen_id, p_motivo, v_cuenta.moneda,
        p_monto_prestado, COALESCE(p_tiene_interes, FALSE),
        CASE WHEN p_tiene_interes THEN COALESCE(p_interes_monto, 0) ELSE 0 END,
        0.00, COALESCE(p_fecha_prestamo, CURRENT_DATE), p_fecha_limite_pago, 'PENDIENTE'
    ) RETURNING id INTO v_prestamo_id;

    -- 3. Registrar la salida de dinero en movimientos
    INSERT INTO movimientos (
        user_id, cuenta_id, tipo, monto, moneda, descripcion, fecha_movimiento
    ) VALUES (
        v_user_id, p_cuenta_origen_id, 'GASTO', p_monto_prestado, v_cuenta.moneda,
        'Préstamo otorgado a ' || v_contacto.nombre || COALESCE(' — ' || p_motivo, ''),
        COALESCE(p_fecha_prestamo::TIMESTAMPTZ, NOW())
    );

    RETURN v_prestamo_id;
END;
$$;

-- 2. REGISTRAR ABONO / ADELANTO PARCIAL (Actualiza cuenta destino y estado PARCIAL/PAGADO)
CREATE OR REPLACE FUNCTION public.registrar_abono_prestamo(
    p_prestamo_id UUID,
    p_cuenta_destino_id UUID,
    p_monto_abono NUMERIC,
    p_nota VARCHAR DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_prestamo RECORD;
    v_cuenta RECORD;
    v_contacto_nombre VARCHAR(100);
    v_total_exigible NUMERIC;
    v_nuevo_cobrado NUMERIC;
    v_nuevo_estado VARCHAR(20);
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada';
    END IF;

    IF p_monto_abono <= 0 THEN
        RAISE EXCEPTION 'El monto del abono debe ser mayor a cero';
    END IF;

    SELECT p.*, c.nombre AS contacto_nombre
    INTO v_prestamo
    FROM prestamos_otorgados p
    JOIN contactos c ON c.id = p.contacto_id
    WHERE p.id = p_prestamo_id AND p.user_id = v_user_id AND p.estado != 'PAGADO'
    FOR UPDATE OF p;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Préstamo no encontrado o ya liquidado';
    END IF;

    v_total_exigible := v_prestamo.monto_prestado + COALESCE(v_prestamo.interes_monto, 0);
    v_nuevo_cobrado := v_prestamo.monto_cobrado + p_monto_abono;

    IF v_nuevo_cobrado > v_total_exigible THEN
        RAISE EXCEPTION 'El abono supera el saldo pendiente (restante: %)', (v_total_exigible - v_prestamo.monto_cobrado);
    END IF;

    SELECT * INTO v_cuenta
    FROM cuentas
    WHERE id = p_cuenta_destino_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cuenta destino no encontrada';
    END IF;

    v_nuevo_estado := CASE WHEN v_nuevo_cobrado >= v_total_exigible THEN 'PAGADO' ELSE 'PARCIAL' END;

    -- 1. Registrar abono
    INSERT INTO abonos_prestamos (user_id, prestamo_id, cuenta_destino_id, monto_abono, nota)
    VALUES (v_user_id, p_prestamo_id, p_cuenta_destino_id, p_monto_abono, p_nota);

    -- 2. Actualizar préstamo
    UPDATE prestamos_otorgados
    SET monto_cobrado = v_nuevo_cobrado, estado = v_nuevo_estado
    WHERE id = p_prestamo_id AND user_id = v_user_id;

    -- 3. Sumar saldo a la cuenta destino
    UPDATE cuentas
    SET saldo_actual = saldo_actual + p_monto_abono
    WHERE id = p_cuenta_destino_id AND user_id = v_user_id;

    -- 4. Registrar ingreso en movimientos
    INSERT INTO movimientos (user_id, cuenta_id, tipo, monto, moneda, descripcion)
    VALUES (
        v_user_id, p_cuenta_destino_id, 'INGRESO', p_monto_abono, v_cuenta.moneda,
        'Abono de ' || v_prestamo.contacto_nombre || COALESCE(' — ' || p_nota, '')
    );

    RETURN jsonb_build_object(
        'estado', v_nuevo_estado,
        'saldo_restante', (v_total_exigible - v_nuevo_cobrado),
        'monto_cobrado', v_nuevo_cobrado
    );
END;
$$;
