-- ============================================================================
-- FINCONTROL WEB — SPRINT 3: FUNCIONES TRANSACCIONALES ACID
-- Módulos: Servicios Básicos / Suscripciones y Deudas por Pagar / Tarjetas
-- Ejecutar este script en Supabase > SQL Editor > New Query > Run
-- ============================================================================

-- 1. PAGAR SERVICIO BÁSICO O SUSCRIPCIÓN Y AVANZAR VENCIMIENTO +1 MES
CREATE OR REPLACE FUNCTION public.pagar_servicio_acid(
    p_servicio_id UUID,
    p_cuenta_origen_id UUID,
    p_monto_real NUMERIC,
    p_fecha_pago DATE DEFAULT CURRENT_DATE
) RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_srv RECORD;
    v_cuenta RECORD;
    v_siguiente_fecha DATE;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada';
    END IF;

    IF p_monto_real <= 0 THEN
        RAISE EXCEPTION 'El monto debe ser mayor a cero';
    END IF;

    SELECT * INTO v_srv
    FROM servicios_recurrentes
    WHERE id = p_servicio_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Servicio o suscripción no encontrado';
    END IF;

    SELECT * INTO v_cuenta
    FROM cuentas
    WHERE id = p_cuenta_origen_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cuenta de origen no encontrada';
    END IF;

    -- 1. Descontar saldo de la cuenta de origen
    UPDATE cuentas
    SET saldo_actual = saldo_actual - p_monto_real
    WHERE id = p_cuenta_origen_id AND user_id = v_user_id;

    -- 2. Registrar el gasto en el historial de movimientos
    INSERT INTO movimientos (
        user_id, cuenta_id, categoria_id, tipo, monto, moneda, descripcion, fecha_movimiento
    ) VALUES (
        v_user_id,
        p_cuenta_origen_id,
        v_srv.categoria_id,
        'GASTO',
        p_monto_real,
        v_cuenta.moneda,
        'Pago de ' || v_srv.nombre,
        COALESCE(p_fecha_pago::TIMESTAMPTZ, NOW())
    );

    -- 3. Calcular próximo vencimiento (+1 mes) manteniendo el día pactado
    v_siguiente_fecha := (v_srv.proximo_vencimiento + INTERVAL '1 month')::DATE;

    UPDATE servicios_recurrentes
    SET estado_mes = 'PAGADO',
        proximo_vencimiento = v_siguiente_fecha
    WHERE id = p_servicio_id AND user_id = v_user_id;

    RETURN jsonb_build_object(
        'ok', true,
        'proximo_vencimiento', v_siguiente_fecha
    );
END;
$$;

-- 2. REGISTRAR PAGO O AMORTIZACIÓN DE DEUDA PROPIA / TARJETA DE CRÉDITO
CREATE OR REPLACE FUNCTION public.pagar_deuda_acid(
    p_deuda_id UUID,
    p_cuenta_origen_id UUID,
    p_monto_pagado NUMERIC,
    p_nota VARCHAR DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_deuda RECORD;
    v_cuenta RECORD;
    v_nuevo_pagado NUMERIC;
    v_nuevo_estado VARCHAR(20);
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada';
    END IF;

    IF p_monto_pagado <= 0 THEN
        RAISE EXCEPTION 'El monto de pago debe ser mayor a cero';
    END IF;

    SELECT * INTO v_deuda
    FROM deudas_por_pagar
    WHERE id = p_deuda_id AND user_id = v_user_id AND estado != 'PAGADO'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Deuda no encontrada o ya pagada';
    END IF;

    v_nuevo_pagado := v_deuda.monto_pagado + p_monto_pagado;

    IF v_nuevo_pagado > v_deuda.monto_total_pagar THEN
        RAISE EXCEPTION 'El pago supera el saldo pendiente de la deuda (restante: %)', (v_deuda.monto_total_pagar - v_deuda.monto_pagado);
    END IF;

    SELECT * INTO v_cuenta
    FROM cuentas
    WHERE id = p_cuenta_origen_id AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cuenta de origen no encontrada';
    END IF;

    v_nuevo_estado := CASE
        WHEN v_nuevo_pagado >= v_deuda.monto_total_pagar THEN 'PAGADO'
        ELSE 'PARCIAL'
    END;

    -- 1. Registrar en historial de pagos_deudas
    INSERT INTO pagos_deudas (user_id, deuda_id, cuenta_origen_id, monto_pagado, nota)
    VALUES (v_user_id, p_deuda_id, p_cuenta_origen_id, p_monto_pagado, p_nota);

    -- 2. Actualizar deuda
    UPDATE deudas_por_pagar
    SET monto_pagado = v_nuevo_pagado,
        estado = v_nuevo_estado
    WHERE id = p_deuda_id AND user_id = v_user_id;

    -- 3. Descontar saldo de cuenta origen
    UPDATE cuentas
    SET saldo_actual = saldo_actual - p_monto_pagado
    WHERE id = p_cuenta_origen_id AND user_id = v_user_id;

    -- 4. Registrar el gasto en movimientos
    INSERT INTO movimientos (user_id, cuenta_id, tipo, monto, moneda, descripcion)
    VALUES (
        v_user_id,
        p_cuenta_origen_id,
        'GASTO',
        p_monto_pagado,
        v_cuenta.moneda,
        'Pago deuda: ' || v_deuda.acreedor || COALESCE(' — ' || p_nota, '')
    );

    RETURN jsonb_build_object(
        'estado', v_nuevo_estado,
        'saldo_restante', (v_deuda.monto_total_pagar - v_nuevo_pagado)
    );
END;
$$;
