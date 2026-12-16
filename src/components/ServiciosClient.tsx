"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Categoria, Cuenta, Moneda, ServicioRecurrente, TipoServicio } from "@/types/database";
import { Plus, Trash2, CheckCircle2, AlertTriangle, CalendarClock, X } from "lucide-react";

export default function ServiciosClient({
  serviciosIniciales,
  cuentas,
  categorias,
  userId,
  diasAlerta,
}: {
  serviciosIniciales: ServicioRecurrente[];
  cuentas: Cuenta[];
  categorias: Categoria[];
  userId: string;
  diasAlerta: number;
}) {
  const router = useRouter();
  const [servicios, setServicios] = useState<ServicioRecurrente[]>(serviciosIniciales);
  const [tab, setTab] = useState<"TODOS" | TipoServicio>("TODOS");

  // Form nuevo servicio
  const [nombre, setNombre] = useState("");
  const [tipoServicio, setTipoServicio] = useState<TipoServicio>("SERVICIO_BASICO");
  const [montoEstimado, setMontoEstimado] = useState("");
  const [moneda, setMoneda] = useState<Moneda>("PEN");
  const [diaVenc, setDiaVenc] = useState("15");
  const [proxVenc, setProxVenc] = useState(() => new Date().toISOString().slice(0, 10));
  const [catId, setCatId] = useState("");
  const [cuentaPredId, setCuentaPredId] = useState(cuentas[0]?.id ?? "");
  const [loading, setLoading] = useState(false);

  // Modal de pago
  const [pagarSrv, setPagarSrv] = useState<ServicioRecurrente | null>(null);
  const [montoReal, setMontoReal] = useState("");
  const [cuentaPagoId, setCuentaPagoId] = useState(cuentas[0]?.id ?? "");
  const [pagando, setPagando] = useState(false);

  const filtrados = servicios.filter((s) => tab === "TODOS" || s.tipo_servicio === tab);

  function diasRestantes(fechaStr: string) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const f = new Date(`${fechaStr}T00:00:00`);
    return Math.ceil((f.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  }

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("servicios_recurrentes")
      .insert({
        user_id: userId,
        nombre,
        tipo_servicio: tipoServicio,
        monto_estimado: Number(montoEstimado) || 0,
        moneda,
        dia_vencimiento: Number(diaVenc) || 1,
        proximo_vencimiento: proxVenc,
        categoria_id: catId || null,
        cuenta_predeterminada_id: cuentaPredId || null,
        estado_mes: "PENDIENTE",
      })
      .select()
      .single<ServicioRecurrente>();

    setLoading(false);
    if (!error && data) {
      setServicios((prev) => [...prev, data].sort((a, b) => a.proximo_vencimiento.localeCompare(b.proximo_vencimiento)));
      setNombre("");
      setMontoEstimado("");
      router.refresh();
    }
  }

  async function handlePagar(e: React.FormEvent) {
    e.preventDefault();
    if (!pagarSrv) return;
    setPagando(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("pagar_servicio_acid", {
      p_servicio_id: pagarSrv.id,
      p_cuenta_origen_id: cuentaPagoId,
      p_monto_real: Number(montoReal),
    });

    setPagando(false);
    if (error) {
      alert(error.message);
      return;
    }

    setServicios((prev) =>
      prev.map((s) =>
        s.id === pagarSrv.id
          ? { ...s, estado_mes: "PAGADO", proximo_vencimiento: data.proximo_vencimiento }
          : s
      )
    );
    setPagarSrv(null);
    router.refresh();
  }

  async function handleEliminar(id: string) {
    if (!confirm("¿Eliminar este servicio recurrente?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("servicios_recurrentes").delete().eq("id", id);
    if (!error) {
      setServicios((prev) => prev.filter((s) => s.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Formulario de creación */}
      <form
        onSubmit={handleCrear}
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
      >
        <h3 className="font-bold text-[#0F2744] flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#1A5F7A]" />
          Programar Servicio Básico o Suscripción
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Ej. Luz Enel, Agua, Netflix..."
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={tipoServicio}
            onChange={(e) => setTipoServicio(e.target.value as TipoServicio)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="SERVICIO_BASICO">Servicio Básico (Luz/Agua/Int.)</option>
            <option value="SUSCRIPCION">Suscripción Automática</option>
          </select>
          <input
            type="number"
            step="0.01"
            required
            placeholder="Monto estimado"
            value={montoEstimado}
            onChange={(e) => setMontoEstimado(e.target.value)}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Día de vencimiento mensual
            </label>
            <input
              type="number"
              min="1"
              max="31"
              required
              value={diaVenc}
              onChange={(e) => setDiaVenc(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Próximo vencimiento
            </label>
            <input
              type="date"
              required
              value={proxVenc}
              onChange={(e) => setProxVenc(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Categoría de gasto
            </label>
            <select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Sin categoría</option>
              {categorias.filter((c) => c.tipo === "GASTO").map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Cuenta sugerida
            </label>
            <select
              value={cuentaPredId}
              onChange={(e) => setCuentaPredId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              {cuentas.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 bg-[#0F2744] hover:bg-[#1A5F7A] text-white text-sm font-semibold rounded-lg transition"
        >
          {loading ? "Guardando..." : "Agregar Servicio / Suscripción"}
        </button>
      </form>

      {/* Pestañas */}
      <div className="flex gap-2">
        {(["TODOS", "SERVICIO_BASICO", "SUSCRIPCION"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              tab === t
                ? "bg-[#0F2744] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t === "TODOS" ? "Todos" : t === "SERVICIO_BASICO" ? "Servicios Básicos" : "Suscripciones"}
          </button>
        ))}
      </div>

      {/* Lista de servicios */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtrados.map((s) => {
          const dias = diasRestantes(s.proximo_vencimiento);
          const vencido = dias < 0;
          const porVencer = dias >= 0 && dias <= diasAlerta;

          return (
            <div
              key={s.id}
              className={`bg-white rounded-2xl p-5 shadow-sm border flex flex-col justify-between ${
                vencido ? "border-rose-300" : porVencer ? "border-amber-300" : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {s.tipo_servicio === "SERVICIO_BASICO" ? "Servicio Básico" : "Suscripción"}
                  </span>
                  <button
                    onClick={() => handleEliminar(s.id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h4 className="font-bold text-slate-900 mt-3 text-base">{s.nombre}</h4>
                <p className="text-2xl font-bold text-[#0F2744] mt-1">
                  {s.moneda === "USD" ? "$" : "S/"} {Number(s.monto_estimado).toFixed(2)}
                </p>

                <div className="mt-3 text-xs flex items-center gap-1.5">
                  {vencido ? (
                    <span className="text-rose-700 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Vencido hace {Math.abs(dias)} día(s)
                    </span>
                  ) : porVencer ? (
                    <span className="text-amber-700 font-semibold flex items-center gap-1">
                      <CalendarClock className="w-3.5 h-3.5" /> Vence en {dias} día(s) ({s.proximo_vencimiento})
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Próximo pago: {s.proximo_vencimiento}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() => {
                  setPagarSrv(s);
                  setMontoReal(String(s.monto_estimado));
                  setCuentaPagoId(s.cuenta_predeterminada_id ?? cuentas[0]?.id ?? "");
                }}
                className="mt-4 w-full py-2 bg-[#1A5F7A] hover:bg-[#0F2744] text-white text-xs font-bold rounded-xl transition"
              >
                Marcar como Pagado (+1 mes)
              </button>
            </div>
          );
        })}
      </div>

      {/* Modal de Pago */}
      {pagarSrv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0F2744]">Confirmar Pago: {pagarSrv.nombre}</h3>
              <button onClick={() => setPagarSrv(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePagar} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Monto real pagado ({pagarSrv.moneda})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={montoReal}
                  onChange={(e) => setMontoReal(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-lg font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cuenta con la que pagaste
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
              <button
                type="submit"
                disabled={pagando}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition"
              >
                {pagando ? "Procesando..." : "Confirmar y Reprogramar +1 Mes"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
