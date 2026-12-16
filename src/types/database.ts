export type Moneda = "PEN" | "USD";
export type TipoCuenta = "DEBITO" | "BILLETERA_DIGITAL" | "EFECTIVO" | "CREDITO";
export type TipoCategoria = "INGRESO" | "GASTO";
export type TipoMovimiento = "INGRESO" | "GASTO" | "TRANSFERENCIA";
export type TipoServicio = "SERVICIO_BASICO" | "SUSCRIPCION";
export type TipoDeuda = "TARJETA_CREDITO" | "PRESTAMO_PERSONAL";
export type EstadoObligacion = "PENDIENTE" | "PARCIAL" | "PAGADO";

export interface Perfil {
  id: string;
  nombre_completo: string;
  moneda_principal: Moneda;
  tipo_cambio_usd: number;
  dias_anticipacion_alerta: number;
  creado_en: string;
}

export interface Cuenta {
  id: string;
  user_id: string;
  nombre: string;
  tipo: TipoCuenta;
  moneda: Moneda;
  saldo_actual: number;
  color_hex: string;
  activa: boolean;
  creado_en: string;
}

export interface Categoria {
  id: string;
  user_id: string;
  nombre: string;
  tipo: TipoCategoria;
  icono: string;
  color_hex: string;
}

export interface Movimiento {
  id: string;
  user_id: string;
  cuenta_id: string;
  cuenta_destino_id: string | null;
  categoria_id: string | null;
  tipo: TipoMovimiento;
  monto: number;
  moneda: Moneda;
  descripcion: string | null;
  fecha_movimiento: string;
  cuentas?: { nombre: string; moneda: Moneda } | null;
  cuenta_destino?: { nombre: string } | null;
  categorias?: { nombre: string; color_hex: string } | null;
}

export interface ServicioRecurrente {
  id: string;
  user_id: string;
  categoria_id: string | null;
  cuenta_predeterminada_id: string | null;
  nombre: string;
  tipo_servicio: TipoServicio;
  monto_estimado: number;
  moneda: Moneda;
  dia_vencimiento: number;
  proximo_vencimiento: string;
  estado_mes: "PENDIENTE" | "PAGADO";
  activo: boolean;
}

export interface PagoDeuda {
  id: string;
  user_id: string;
  deuda_id: string;
  cuenta_origen_id: string;
  monto_pagado: number;
  fecha_pago: string;
  nota: string | null;
}

export interface DeudaPorPagar {
  id: string;
  user_id: string;
  tipo_deuda: TipoDeuda;
  acreedor: string;
  descripcion: string | null;
  moneda: Moneda;
  monto_capital: number;
  tiene_interes: boolean;
  tasa_interes_porcentaje: number;
  monto_total_pagar: number;
  monto_pagado: number;
  dia_corte: number | null;
  fecha_vencimiento: string;
  estado: EstadoObligacion;
  pagos_deudas?: PagoDeuda[];
}

export interface Contacto {
  id: string;
  user_id: string;
  nombre: string;
  telefono: string | null;
  relacion: string | null;
  notas: string | null;
  creado_en: string;
}

export interface AbonoPrestamo {
  id: string;
  user_id: string;
  prestamo_id: string;
  cuenta_destino_id: string;
  monto_abono: number;
  fecha_abono: string;
  nota: string | null;
  cuentas?: { nombre: string } | null;
}

export interface PrestamoOtorgado {
  id: string;
  user_id: string;
  contacto_id: string;
  cuenta_origen_id: string;
  motivo: string | null;
  moneda: Moneda;
  monto_prestado: number;
  tiene_interes: boolean;
  interes_monto: number;
  monto_cobrado: number;
  fecha_prestamo: string;
  fecha_limite_pago: string | null;
  estado: EstadoObligacion;
  contactos?: Contacto | null;
  abonos_prestamos?: AbonoPrestamo[];
}
