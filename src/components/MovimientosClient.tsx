"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Categoria, Cuenta, Movimiento, TipoMovimiento } from "@/types/database";
import QuickMovementModal from "./QuickMovementModal";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ArrowLeftRight,
  Trash2,
  Filter,
} from "lucide-react";

export default function MovimientosClient({
  movimientosIniciales,
  cuentas,
  categorias,
}: {
  movimientosIniciales: Movimiento[];
  cuentas: Cuenta[];
  categorias: Categoria[];
}) {
  const router = useRouter();
  const [filtroTipo, setFiltroTipo] = useState<string>("TODOS");
  const [filtroCuenta, setFiltroCuenta] = useState<string>("TODAS");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("TODAS");
  const [busqueda, setBusqueda] = useState("");
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);

  const filtrados = movimientosIniciales.filter((m) => {
    if (filtroTipo !== "TODOS" && m.tipo !== filtroTipo) return false;
    if (
      filtroCuenta !== "TODAS" &&
      m.cuenta_id !== filtroCuenta &&
      m.cuenta_destino_id !== filtroCuenta
    ) {
      return false;
    }
    if (filtroCategoria !== "TODAS" && m.categoria_id !== filtroCategoria) return false;
    if (
      busqueda.trim() &&
      !(m.descripcion ?? "").toLowerCase().includes(busqueda.toLowerCase()) &&
      !(m.categorias?.nombre ?? "").toLowerCase().includes(busqueda.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  async function handleEliminar(id: string) {
    if (!confirm("¿Eliminar este movimiento y revertir el saldo de la cuenta?")) return;
    setEliminandoId(id);
    const supabase = createClient();
    const { error } = await supabase.rpc("eliminar_movimiento_acid", {
      p_movimiento_id: id,
    });
    setEliminandoId(null);
    if (!error) {
      router.refresh();
    } else {
      alert(error.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <QuickMovementModal
            cuentas={cuentas}
            categorias={categorias}
            defaultTipo="GASTO"
            buttonLabel="Nuevo Gasto"
          />
          <QuickMovementModal
            cuentas={cuentas}
            categorias={categorias}
            defaultTipo="INGRESO"
            buttonLabel="Nuevo Ingreso"
          />
          <QuickMovementModal
            cuentas={cuentas}
            categorias={categorias}
            defaultTipo="TRANSFERENCIA"
            buttonLabel="Transferir"
          />
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0F2744] uppercase mb-3">
          <Filter className="w-3.5 h-3.5" /> Filtros del Historial
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="TODOS">Todos los tipos</option>
            <option value="GASTO">Solo Gastos</option>
            <option value="INGRESO">Solo Ingresos</option>
            <option value="TRANSFERENCIA">Solo Transferencias</option>
          </select>

          <select
            value={filtroCuenta}
            onChange={(e) => setFiltroCuenta(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="TODAS">Todas las cuentas</option>
            {cuentas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>

          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="TODAS">Todas las categorías</option>
            {categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nombre}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Buscar por nota o categoría..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
      </div>

      {/* Tabla / Lista de Movimientos */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {filtrados.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No hay movimientos registrados con los filtros seleccionados.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtrados.map((m) => {
              const isGasto = m.tipo === "GASTO";
              const isIngreso = m.tipo === "INGRESO";
              const simbolo = m.moneda === "USD" ? "$" : "S/";
              const fechaStr = new Date(m.fecha_movimiento).toLocaleDateString("es-PE", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              });

              return (
                <div
                  key={m.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isGasto && (
                      <ArrowDownCircle className="w-8 h-8 text-rose-600 shrink-0" />
                    )}
                    {isIngreso && (
                      <ArrowUpCircle className="w-8 h-8 text-emerald-600 shrink-0" />
                    )}
                    {m.tipo === "TRANSFERENCIA" && (
                      <ArrowLeftRight className="w-8 h-8 text-[#1A5F7A] shrink-0" />
                    )}

                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 text-sm truncate">
                        {m.tipo === "TRANSFERENCIA"
                          ? `${m.cuentas?.nombre ?? "Origen"} → ${
                              m.cuenta_destino?.nombre ?? "Destino"
                            }`
                          : m.descripcion || m.categorias?.nombre || "Movimiento"}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {fechaStr} •{" "}
                        {m.tipo === "TRANSFERENCIA"
                          ? "Transferencia interna"
                          : `${m.categorias?.nombre ?? "General"} • ${
                              m.cuentas?.nombre ?? ""
                            }`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-bold text-sm sm:text-base ${
                        isGasto
                          ? "text-rose-600"
                          : isIngreso
                          ? "text-emerald-600"
                          : "text-[#0F2744]"
                      }`}
                    >
                      {isGasto ? "-" : isIngreso ? "+" : ""}
                      {simbolo}{" "}
                      {Number(m.monto).toLocaleString("es-PE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <button
                      onClick={() => handleEliminar(m.id)}
                      disabled={eliminandoId === m.id}
                      title="Eliminar y revertir saldo"
                      className="p-1.5 text-slate-400 hover:text-red-600 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
