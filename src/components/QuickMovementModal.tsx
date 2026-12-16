"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Categoria, Cuenta, TipoMovimiento } from "@/types/database";
import { Plus, X, ArrowDownCircle, ArrowUpCircle, ArrowLeftRight } from "lucide-react";

export default function QuickMovementModal({
  cuentas,
  categorias,
  defaultTipo = "GASTO",
  buttonLabel = "Registrar Movimiento",
}: {
  cuentas: Cuenta[];
  categorias: Categoria[];
  defaultTipo?: TipoMovimiento;
  buttonLabel?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tipo, setTipo] = useState<TipoMovimiento>(defaultTipo);
  const [monto, setMonto] = useState("");
  const [cuentaId, setCuentaId] = useState(cuentas[0]?.id ?? "");
  const [cuentaDestinoId, setCuentaDestinoId] = useState(cuentas[1]?.id ?? "");
  const [categoriaId, setCategoriaId] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoriasFiltradas = categorias.filter((c) => c.tipo === tipo);

  function openModal(initialType: TipoMovimiento) {
    setTipo(initialType);
    setCuentaId(cuentas[0]?.id ?? "");
    setCuentaDestinoId(cuentas.find((c) => c.id !== cuentas[0]?.id)?.id ?? "");
    const firstCat = categorias.find((c) => c.tipo === initialType);
    setCategoriaId(firstCat?.id ?? "");
    setMonto("");
    setDescripcion("");
    setError(null);
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const numericMonto = Number(monto);
    if (!numericMonto || numericMonto <= 0) {
      setError("Ingresa un monto válido mayor a 0.");
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const { error: rpcError } = await supabase.rpc("registrar_movimiento_acid", {
      p_tipo: tipo,
      p_cuenta_id: cuentaId,
      p_monto: numericMonto,
      p_categoria_id: tipo === "TRANSFERENCIA" ? null : categoriaId || null,
      p_cuenta_destino_id: tipo === "TRANSFERENCIA" ? cuentaDestinoId : null,
      p_descripcion: descripcion.trim() || null,
      p_fecha: new Date(`${fecha}T12:00:00`).toISOString(),
    });

    if (rpcError) {
      setError(rpcError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => openModal(defaultTipo)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0F2744] hover:bg-[#1A5F7A] text-white text-sm font-semibold rounded-xl shadow-sm transition"
      >
        <Plus className="w-4 h-4" />
        {buttonLabel}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4">
          <div className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0F2744]">Nuevo Movimiento</h3>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selector segmentado de Tipo */}
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => {
                  setTipo("GASTO");
                  const fc = categorias.find((c) => c.tipo === "GASTO");
                  setCategoriaId(fc?.id ?? "");
                }}
                className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
                  tipo === "GASTO"
                    ? "bg-rose-600 text-white shadow"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ArrowDownCircle className="w-4 h-4" /> Gasto
              </button>
              <button
                type="button"
                onClick={() => {
                  setTipo("INGRESO");
                  const fc = categorias.find((c) => c.tipo === "INGRESO");
                  setCategoriaId(fc?.id ?? "");
                }}
                className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
                  tipo === "INGRESO"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ArrowUpCircle className="w-4 h-4" /> Ingreso
              </button>
              <button
                type="button"
                onClick={() => setTipo("TRANSFERENCIA")}
                className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
                  tipo === "TRANSFERENCIA"
                    ? "bg-[#0F2744] text-white shadow"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" /> Transferir
              </button>
            </div>

            {error && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Monto
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  autoFocus
                  placeholder="0.00"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xl font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A5F7A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {tipo === "INGRESO" ? "Cuenta destino" : "Cuenta origen"}
                  </label>
                  <select
                    required
                    value={cuentaId}
                    onChange={(e) => setCuentaId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
                  >
                    {cuentas.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} ({c.moneda} {Number(c.saldo_actual).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>

                {tipo === "TRANSFERENCIA" ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Cuenta destino
                    </label>
                    <select
                      required
                      value={cuentaDestinoId}
                      onChange={(e) => setCuentaDestinoId(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
                    >
                      {cuentas
                        .filter((c) => c.id !== cuentaId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} ({c.moneda} {Number(c.saldo_actual).toFixed(2)})
                          </option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Categoría
                    </label>
                    <select
                      value={categoriaId}
                      onChange={(e) => setCategoriaId(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
                    >
                      <option value="">Sin categoría</option>
                      {categoriasFiltradas.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Fecha
                  </label>
                  <input
                    type="date"
                    required
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Descripción / Nota
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Almuerzo menú, Pasaje, Yapeo..."
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#0F2744] hover:bg-[#1A5F7A] text-white font-bold rounded-xl transition disabled:opacity-60 mt-2"
              >
                {loading ? "Procesando..." : "Guardar y Actualizar Saldo"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
