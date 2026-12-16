"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Contacto, Cuenta, EstadoObligacion, PrestamoOtorgado } from "@/types/database";
import {
  Plus,
  UserPlus,
  Phone,
  MessageCircle,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp,
  HandCoins,
} from "lucide-react";

export default function CobranzasClient({
  prestamosIniciales,
  contactosIniciales,
  cuentas,
  userId,
}: {
  prestamosIniciales: PrestamoOtorgado[];
  contactosIniciales: Contacto[];
  cuentas: Cuenta[];
  userId: string;
}) {
  const router = useRouter();
  const [contactos, setContactos] = useState<Contacto[]>(contactosIniciales);
  const [filtroEstado, setFiltroEstado] = useState<"TODOS" | EstadoObligacion>("TODOS");
  const [expandidoId, setExpandidoId] = useState<string | null>(null);

  // Modal nuevo contacto
  const [modalContacto, setModalContacto] = useState(false);
  const [cNombre, setCNombre] = useState("");
  const [cTelefono, setCTelefono] = useState("");
  const [cRelacion, setCRelacion] = useState("");
  const [cNotas, setCNotas] = useState("");
  const [guardandoContacto, setGuardandoContacto] = useState(false);

  // Modal nuevo préstamo
  const [modalPrestamo, setModalPrestamo] = useState(false);
  const [pContactoId, setPContactoId] = useState(contactosIniciales[0]?.id ?? "");
  const [pCuentaId, setPCuentaId] = useState(cuentas[0]?.id ?? "");
  const [pMonto, setPMonto] = useState("");
  const [pTieneInteres, setPTieneInteres] = useState(false);
  const [pInteresMonto, setPInteresMonto] = useState("0");
  const [pMotivo, setPMotivo] = useState("");
  const [pFechaLimite, setPFechaLimite] = useState("");
  const [guardandoPrestamo, setGuardandoPrestamo] = useState(false);

  // Modal registrar abono / adelanto
  const [prestamoAbono, setPrestamoAbono] = useState<PrestamoOtorgado | null>(null);
  const [aMonto, setAMonto] = useState("");
  const [aCuentaId, setACuentaId] = useState(cuentas[0]?.id ?? "");
  const [aNota, setANota] = useState("");
  const [guardandoAbono, setGuardandoAbono] = useState(false);

  const filtrados = prestamosIniciales.filter(
    (p) => filtroEstado === "TODOS" || p.estado === filtroEstado
  );

  async function handleCrearContacto(e: React.FormEvent) {
    e.preventDefault();
    setGuardandoContacto(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("contactos")
      .insert({
        user_id: userId,
        nombre: cNombre.trim(),
        telefono: cTelefono.trim() || null,
        relacion: cRelacion.trim() || null,
        notas: cNotas.trim() || null,
      })
      .select()
      .single<Contacto>();

    setGuardandoContacto(false);
    if (!error && data) {
      setContactos((prev) => [...prev, data].sort((a, b) => a.nombre.localeCompare(b.nombre)));
      setPContactoId(data.id);
      setCNombre("");
      setCTelefono("");
      setCRelacion("");
      setCNotas("");
      setModalContacto(false);
      router.refresh();
    } else if (error) {
      alert(error.message);
    }
  }

  async function handleCrearPrestamo(e: React.FormEvent) {
    e.preventDefault();
    if (!pContactoId) {
      alert("Primero crea o selecciona un contacto.");
      return;
    }
    setGuardandoPrestamo(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("crear_prestamo_acid", {
      p_contacto_id: pContactoId,
      p_cuenta_origen_id: pCuentaId,
      p_monto_prestado: Number(pMonto),
      p_tiene_interes: pTieneInteres,
      p_interes_monto: pTieneInteres ? Number(pInteresMonto) || 0 : 0,
      p_motivo: pMotivo.trim() || null,
      p_fecha_limite_pago: pFechaLimite || null,
    });

    setGuardandoPrestamo(false);
    if (error) {
      alert(error.message);
      return;
    }
    setPMonto("");
    setPMotivo("");
    setPTieneInteres(false);
    setPInteresMonto("0");
    setPFechaLimite("");
    setModalPrestamo(false);
    router.refresh();
  }

  async function handleRegistrarAbono(e: React.FormEvent) {
    e.preventDefault();
    if (!prestamoAbono) return;
    setGuardandoAbono(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("registrar_abono_prestamo", {
      p_prestamo_id: prestamoAbono.id,
      p_cuenta_destino_id: aCuentaId,
      p_monto_abono: Number(aMonto),
      p_nota: aNota.trim() || null,
    });

    setGuardandoAbono(false);
    if (error) {
      alert(error.message);
      return;
    }
    setPrestamoAbono(null);
    setAMonto("");
    setANota("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Acciones superiores */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setModalPrestamo(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0F2744] hover:bg-[#1A5F7A] text-white text-sm font-semibold rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> Prestar Dinero
          </button>
          <button
            onClick={() => setModalContacto(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-xl transition"
          >
            <UserPlus className="w-4 h-4 text-[#1A5F7A]" /> Nuevo Contacto
          </button>
        </div>

        {/* Filtros de estado */}
        <div className="flex flex-wrap gap-1.5">
          {(["TODOS", "PENDIENTE", "PARCIAL", "PAGADO"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFiltroEstado(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                filtroEstado === st
                  ? "bg-[#1A5F7A] text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {st === "TODOS"
                ? "Todos"
                : st === "PENDIENTE"
                ? "Pendientes"
                : st === "PARCIAL"
                ? "Con Adelantos"
                : "Liquidados"}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de préstamos otorgados */}
      {filtrados.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          No hay préstamos registrados en este filtro. Usa <strong>Prestar Dinero</strong> para llevar el control exacto.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtrados.map((p) => {
            const totalExigible = Number(p.monto_prestado) + Number(p.interes_monto || 0);
            const cobrado = Number(p.monto_cobrado || 0);
            const restante = Math.max(0, totalExigible - cobrado);
            const pct = totalExigible > 0 ? Math.min(100, Math.round((cobrado / totalExigible) * 100)) : 0;
            const simb = p.moneda === "USD" ? "$" : "S/";
            const telClean = (p.contactos?.telefono ?? "").replace(/\D/g, "");
            const abonos = p.abonos_prestamos ?? [];
            const abierto = expandidoId === p.id;

            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl p-5 shadow-sm border ${
                  p.estado === "PAGADO" ? "border-emerald-200 bg-emerald-50/20" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <HandCoins className="w-5 h-5 text-[#1A5F7A]" />
                      <h4 className="font-bold text-slate-900">
                        {p.contactos?.nombre ?? "Contacto"}
                      </h4>
                      {p.contactos?.relacion && (
                        <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                          {p.contactos.relacion}
                        </span>
                      )}
                    </div>
                    {p.motivo && (
                      <p className="text-xs text-slate-500 mt-1">{p.motivo}</p>
                    )}
                  </div>

                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      p.estado === "PAGADO"
                        ? "bg-emerald-100 text-emerald-800"
                        : p.estado === "PARCIAL"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-sky-100 text-[#0F2744]"
                    }`}
                  >
                    {p.estado}
                  </span>
                </div>

                {/* Contacto directo */}
                {p.contactos?.telefono && (
                  <div className="flex items-center gap-3 mt-2 text-xs">
                    <a
                      href={`tel:${p.contactos.telefono}`}
                      className="text-slate-600 hover:text-[#0F2744] flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5" /> {p.contactos.telefono}
                    </a>
                    {telClean && (
                      <a
                        href={`https://wa.me/51${telClean}?text=${encodeURIComponent(
                          `Hola ${p.contactos.nombre}, te recuerdo el saldo pendiente de ${simb} ${restante.toFixed(2)}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 font-semibold flex items-center gap-1 hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                  </div>
                )}

                {/* Progreso de cobro */}
                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-600">
                      Cobrado: {simb} {cobrado.toFixed(2)} ({pct}%)
                    </span>
                    <span className="text-emerald-700">
                      Restante: {simb} {restante.toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Prestado: {simb} {Number(p.monto_prestado).toFixed(2)}
                    {p.tiene_interes ? ` + Interés: ${simb} ${Number(p.interes_monto).toFixed(2)}` : ""}
                    {p.fecha_limite_pago ? ` • Límite: ${p.fecha_limite_pago}` : ""}
                  </p>
                </div>

                {/* Botones */}
                <div className="mt-4 flex items-center justify-between gap-2">
                  {p.estado === "PAGADO" ? (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Totalmente Cobrado
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        setPrestamoAbono(p);
                        setAMonto(String(restante));
                        setACuentaId(cuentas[0]?.id ?? "");
                      }}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition"
                    >
                      + Registrar Adelanto / Abono
                    </button>
                  )}

                  <button
                    onClick={() => setExpandidoId(abierto ? null : p.id)}
                    className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                  >
                    Historial ({abonos.length})
                    {abierto ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Acordeón de historial de abonos */}
                {abierto && (
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                    {abonos.length === 0 ? (
                      <p className="text-xs text-slate-400">Sin adelantos registrados aún.</p>
                    ) : (
                      abonos.map((ab) => (
                        <div
                          key={ab.id}
                          className="text-xs flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg"
                        >
                          <div>
                            <p className="font-semibold text-slate-800">
                              +{simb} {Number(ab.monto_abono).toFixed(2)}
                            </p>
                            <p className="text-slate-500">
                              {new Date(ab.fecha_abono).toLocaleDateString("es-PE")} • {ab.cuentas?.nombre ?? "Cuenta"}
                              {ab.nota ? ` • ${ab.nota}` : ""}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nuevo Contacto */}
      {modalContacto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0F2744]">Nuevo Contacto (Deudor)</h3>
              <button onClick={() => setModalContacto(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCrearContacto} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Nombre completo o alias"
                value={cNombre}
                onChange={(e) => setCNombre(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <input
                type="tel"
                placeholder="Teléfono / WhatsApp (opcional)"
                value={cTelefono}
                onChange={(e) => setCTelefono(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <input
                type="text"
                placeholder="Relación (Ej. Hermano, Primo, Amigo)"
                value={cRelacion}
                onChange={(e) => setCRelacion(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <textarea
                placeholder="Notas adicionales..."
                value={cNotas}
                onChange={(e) => setCNotas(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <button
                type="submit"
                disabled={guardandoContacto}
                className="w-full py-2.5 bg-[#0F2744] hover:bg-[#1A5F7A] text-white font-bold rounded-xl"
              >
                {guardandoContacto ? "Guardando..." : "Guardar Contacto"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nuevo Préstamo */}
      {modalPrestamo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0F2744]">Registrar Dinero Prestado</h3>
              <button onClick={() => setModalPrestamo(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCrearPrestamo} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  ¿A quién le prestaste?
                </label>
                <select
                  required
                  value={pContactoId}
                  onChange={(e) => setPContactoId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  {contactos.length === 0 && (
                    <option value="">Crea un contacto primero</option>
                  )}
                  {contactos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} {c.relacion ? `(${c.relacion})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  ¿De qué cuenta salió el dinero?
                </label>
                <select
                  required
                  value={pCuentaId}
                  onChange={(e) => setPCuentaId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  {cuentas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.moneda} {Number(c.saldo_actual).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="number"
                step="0.01"
                required
                placeholder="Monto prestado"
                value={pMonto}
                onChange={(e) => setPMonto(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-lg font-bold"
              />
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="chk-pint"
                  checked={pTieneInteres}
                  onChange={(e) => setPTieneInteres(e.target.checked)}
                />
                <label htmlFor="chk-pint" className="text-xs font-medium text-slate-700">
                  Aplica interés fijo adicional
                </label>
                {pTieneInteres && (
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Monto interés"
                    value={pInteresMonto}
                    onChange={(e) => setPInteresMonto(e.target.value)}
                    className="w-28 px-2 py-1 border border-slate-300 rounded-lg text-xs"
                  />
                )}
              </div>
              <input
                type="text"
                placeholder="Motivo / nota (opcional)"
                value={pMotivo}
                onChange={(e) => setPMotivo(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Fecha límite de devolución (opcional)
                </label>
                <input
                  type="date"
                  value={pFechaLimite}
                  onChange={(e) => setPFechaLimite(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={guardandoPrestamo}
                className="w-full py-2.5 bg-[#0F2744] hover:bg-[#1A5F7A] text-white font-bold rounded-xl"
              >
                {guardandoPrestamo ? "Procesando..." : "Guardar Préstamo"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Registrar Abono */}
      {prestamoAbono && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#0F2744]">
                Abono de: {prestamoAbono.contactos?.nombre}
              </h3>
              <button onClick={() => setPrestamoAbono(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRegistrarAbono} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Monto recibido ({prestamoAbono.moneda})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={aMonto}
                  onChange={(e) => setAMonto(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-lg font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  ¿A qué cuenta ingresó el dinero?
                </label>
                <select
                  required
                  value={aCuentaId}
                  onChange={(e) => setACuentaId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                >
                  {cuentas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.moneda} {Number(c.saldo_actual).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Nota (ej. Adelanto por Yape)"
                value={aNota}
                onChange={(e) => setANota(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <button
                type="submit"
                disabled={guardandoAbono}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl"
              >
                {guardandoAbono ? "Aplicando..." : "Confirmar Abono"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
