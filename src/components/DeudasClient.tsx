"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Cuenta, DeudaPorPagar, Moneda, TipoDeuda } from "@/types/database";
import { Plus, Trash2, CreditCard, X, CheckCircle2 } from "lucide-react";

export default function DeudasClient({
  deudasIniciales,
  cuentas,
  userId,
}: {
  deudasIniciales: DeudaPorPagar[];
  cuentas: Cuenta[];
  userId: string;
}) {
  const router = useRouter();
  const [deudas, setDeudas] = useState<DeudaPorPagar[]>(deudasIniciales);

  // Form nueva deuda
  const [tipoDeuda, setTipoDeuda] = useState<TipoDeuda>("TARJETA_CREDITO");
  const [acreedor, setAcreedor] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [moneda, setMoneda] = useState<Moneda>("PEN");
  const [capital, setCapital] = useState("");
  const [tieneInteres, setTieneInteres] = useState(false);
  const [tasaInteres, setTasaInteres] = useState("0");
  const [diaCorte, setDiaCorte] = useState("");
  const [fechaVenc, setFechaVenc] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);

  // Modal abonar deuda
  const [deudaPagar, setDeudaPagar] = useState<DeudaPorPagar | null>(null);
  const [montoPago, setMontoPago] = useState("");
  const [cuentaPagoId, setCuentaPagoId] = useState(cuentas[0]?.id ?? "");
  const [notaPago, setNotaPago] = useState("");
  const [pagando, setPagando] = useState(false);

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const cap = Number(capital) || 0;
    const tasa = tieneInteres ? Number(tasaInteres) || 0 : 0;
    const total = Number((cap * (1 + tasa / 100)).toFixed(2));

    const supabase = createClient();
    const { data, error } = await supabase
      .from("deudas_por_pagar")
      .insert({
        user_id: userId,
        tipo_deuda: tipoDeuda,
        acreedor,
        descripcion: descripcion.trim() || null,
        moneda,
        monto_capital: cap,
        tiene_interes: tieneInteres,
        tasa_interes_porcentaje: tasa,
        monto_total_pagar: total,
        monto_pagado: 0,
        dia_corte: tipoDeuda === "TARJETA_CREDITO" && diaCorte ? Number(diaCorte) : null,
        fecha_vencimiento: fechaVenc,
        estado: "PENDIENTE",
      })
      .select()
      .single<DeudaPorPagar>();

    setLoading(false);
    if (!error && data) {
      setDeudas((prev) => [data, ...prev]);
      setAcreedor("");
      setDescripcion("");
      setCapital("");
      setTieneInteres(false);
      setTasaInteres("0");
      router.refresh();
    }
  }

  async function handlePagar(e: React.FormEvent) {
    e.preventDefault();
    if (!deudaPagar) return;
    setPagando(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("pagar_deuda_acid", {
      p_deuda_id: deudaPagar.id,
      p_cuenta_origen_id: cuentaPagoId,
      p_monto_pagado: Number(montoPago),
      p_nota: notaPago.trim() || null,
    });

    setPagando(false);
    if (error) {
      alert(error.message);
      return;
    }

    setDeudas((prev) =>
      prev.map((d) =>
        d.id === deudaPagar.id
          ? {
              ...d,
              monto_pagado: Number(d.monto_pagado) + Number(montoPago),
              estado: data.estado,
            }
          : d
      )
    );
    setDeudaPagar(null);
    setNotaPago("");
    router.refresh();
  }

  async function handleEliminar(id: string) {
    if (!confirm("¿Eliminar este registro de deuda?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("deudas_por_pagar").delete().eq("id", id);
    if (!error) {
      setDeudas((prev) => prev.filter((d) => d.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCrear}
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
      >
        <h3 className="font-bold text-[#0F2744] flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#1A5F7A]" />
          Registrar Tarjeta de Crédito o Préstamo Recibido
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={tipoDeuda}
            onChange={(e) => setTipoDeuda(e.target.value as TipoDeuda)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="TARJETA_CREDITO">Tarjeta de Crédito</option>
            <option value="PRESTAMO_PERSONAL">Préstamo Personal Recibido</option>
          </select>
          <input
            type="text"
            required
            placeholder="Ej. Visa BCP, Préstamo Tío Luis..."
            value={acreedor}
            onChange={(e) => setAcreedor(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="number"
            step="0.01"
            required
            placeholder="Monto capital"
            value={capital}
            onChange={(e) => setCapital(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={moneda}
            onChange={(e) => setMoneda(e.target.value as Moneda)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="PEN">Soles (PEN)</option>
            <option value="USD">Dólares (USD)</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Fecha límite de pago
            </label>
            <input
              type="date"
              required
              value={fechaVenc}
              onChange={(e) => setFechaVenc(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          {tipoDeuda === "TARJETA_CREDITO" && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Día de corte/cierre (opcional)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                placeholder="Ej. 10"
                value={diaCorte}
                onChange={(e) => setDiaCorte(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          )}
          <div className="flex items-center gap-2 py-2">
            <input
              type="checkbox"
              id="chk-interes"
              checked={tieneInteres}
              onChange={(e) => setTieneInteres(e.target.checked)}
            />
            <label htmlFor="chk-interes" className="text-xs font-medium text-slate-700">
              Aplica interés (%)
            </label>
            {tieneInteres && (
              <input
                type="number"
                step="0.01"
                value={tasaInteres}
                onChange={(e) => setTasaInteres(e.target.value)}
                className="w-20 px-2 py-1 border border-slate-300 rounded-lg text-xs"
                placeholder="%"
              />
            )}
          </div>
          <input
            type="text"
            placeholder="Nota opcional..."
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 bg-[#0F2744] hover:bg-[#1A5F7A] text-white text-sm font-semibold rounded-lg transition"
        >
          {loading ? "Guardando..." : "Registrar Deuda"}
        </button>
      </form>

      {/* Lista de deudas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {deudas.map((d) => {
          const restante = Math.max(0, Number(d.monto_total_pagar) - Number(d.monto_pagado));
          const pct = Number(d.monto_total_pagar) > 0
            ? Math.min(100, Math.round((Number(d.monto_pagado) / Number(d.monto_total_pagar)) * 100))
            : 0;
          const pagada = d.estado === "PAGADO";

          return (
            <div
              key={d.id}
              className={`bg-white rounded-2xl p-5 shadow-sm border ${
                pagada ? "border-emerald-200 bg-emerald-50/30" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#1A5F7A]" />
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {d.tipo_deuda === "TARJETA_CREDITO" ? "Tarjeta Crédito" : "Préstamo Personal"}
                  </span>
                </div>
                <button
                  onClick={() => handleEliminar(d.id)}
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <h4 className="font-bold text-slate-900 mt-3">{d.acreedor}</h4>
              <p className="text-xs text-slate-500">
                Vence: {d.fecha_vencimiento}
                {d.dia_corte ? ` • Corte: día ${d.dia_corte}` : ""}
                {d.tiene_interes ? ` • Interés: ${d.tasa_interes_porcentaje}%` : " • Sin interés"}
              </p>

              <div className="mt-4">
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">
                    Pagado: {d.moneda === "USD" ? "$" : "S/"} {Number(d.monto_pagado).toFixed(2)} ({pct}%)
                  </span>
                  <span className="text-rose-700">
                    Restante: {d.moneda === "USD" ? "$" : "S/"} {restante.toFixed(2)}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${pagada ? "bg-emerald-600" : "bg-[#1A5F7A]"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {pagada ? (
                <div className="mt-4 text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Deuda Liquidada
                </div>
              ) : (
                <button
                  onClick={() => {
                    setDeudaPagar(d);
                    setMontoPago(String(restante));
                    setCuentaPagoId(cuentas[0]?.id ?? "");
                  }}
                  className="mt-4 w-full py-2 bg-[#0F2744] hover:bg-[#1A5F7A] text-white text-xs font-bold rounded-xl transition"
                >
                  Registrar Pago / Cuota
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal pago deuda */}
      {deudaPagar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0F2744]">Pagar: {deudaPagar.acreedor}</h3>
              <button onClick={() => setDeudaPagar(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePagar} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Monto a pagar ({deudaPagar.moneda})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={montoPago}
                  onChange={(e) => setMontoPago(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-lg font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cuenta origen
                </label>
                <select
                  required
                  value={cuentaPagoId}
                  onChange={(e) => setCuentaPagoId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  {cuentas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.moneda} {Number(c.saldo_actual).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nota (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej. Cuota 1 de 3"
                  value={notaPago}
                  onChange={(e) => setNotaPago(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={pagando}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition"
              >
                {pagando ? "Procesando..." : "Confirmar Pago"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
