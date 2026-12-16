"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Cuenta, Moneda, TipoCuenta } from "@/types/database";
import { Plus, Trash2, Wallet } from "lucide-react";

export default function CuentasClient({
  cuentasIniciales,
  userId,
}: {
  cuentasIniciales: Cuenta[];
  userId: string;
}) {
  const router = useRouter();
  const [cuentas, setCuentas] = useState<Cuenta[]>(cuentasIniciales);
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState<TipoCuenta>("DEBITO");
  const [moneda, setMoneda] = useState<Moneda>("PEN");
  const [saldo, setSaldo] = useState("0");
  const [loading, setLoading] = useState(false);

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("cuentas")
      .insert({
        user_id: userId,
        nombre,
        tipo,
        moneda,
        saldo_actual: Number(saldo) || 0,
      })
      .select()
      .single<Cuenta>();

    if (!error && data) {
      setCuentas((prev) => [...prev, data]);
      setNombre("");
      setSaldo("0");
      router.refresh();
    }
    setLoading(false);
  }

  async function handleEliminar(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from("cuentas").delete().eq("id", id);
    if (!error) {
      setCuentas((prev) => prev.filter((c) => c.id !== id));
      router.refresh();
    } else {
      alert("No puedes eliminar una cuenta que ya tiene movimientos registrados.");
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCrear}
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
      >
        <h3 className="font-bold text-[#0F2744] mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#1A5F7A]" />
          Nueva Cuenta o Fuente de Dinero
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            type="text"
            required
            placeholder="Ej. Interbank Débito, Yape..."
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoCuenta)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="DEBITO">Tarjeta de Débito</option>
            <option value="BILLETERA_DIGITAL">Billetera Digital (Yape/Plin)</option>
            <option value="EFECTIVO">Efectivo</option>
            <option value="CREDITO">Tarjeta de Crédito</option>
          </select>
          <select
            value={moneda}
            onChange={(e) => setMoneda(e.target.value as Moneda)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="PEN">Soles (PEN S/)</option>
            <option value="USD">Dólares (USD $)</option>
          </select>
          <input
            type="number"
            step="0.01"
            placeholder="Saldo inicial"
            value={saldo}
            onChange={(e) => setSaldo(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="mt-4 px-5 py-2 bg-[#0F2744] hover:bg-[#1A5F7A] text-white text-sm font-semibold rounded-lg transition disabled:opacity-60"
        >
          {loading ? "Guardando..." : "Agregar Cuenta"}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cuentas.map((c) => (
          <div
            key={c.id}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#1A5F7A]" />
                <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                  {c.tipo.replace("_", " ")}
                </span>
              </div>
              <button
                onClick={() => handleEliminar(c.id)}
                title="Eliminar cuenta"
                className="text-slate-400 hover:text-red-600 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4">
              <p className="font-semibold text-slate-800">{c.nombre}</p>
              <p className="text-2xl font-bold text-[#0F2744] mt-1">
                {c.moneda === "USD" ? "$" : "S/"}{" "}
                {Number(c.saldo_actual).toLocaleString("es-PE", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
