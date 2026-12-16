"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Perfil } from "@/types/database";
import { Save, CheckCircle2 } from "lucide-react";

export default function PerfilClient({ perfil }: { perfil: Perfil }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(perfil.nombre_completo);
  const [tcUsd, setTcUsd] = useState(String(perfil.tipo_cambio_usd));
  const [diasAlerta, setDiasAlerta] = useState(String(perfil.dias_anticipacion_alerta));
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    const supabase = createClient();

    const { error } = await supabase
      .from("perfiles")
      .update({
        nombre_completo: nombre,
        tipo_cambio_usd: Number(tcUsd) || 3.75,
        dias_anticipacion_alerta: Number(diasAlerta) || 3,
      })
      .eq("id", perfil.id);

    setLoading(false);
    if (!error) {
      setSaved(true);
      router.refresh();
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-xl space-y-4"
    >
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Nombre o alias visible
        </label>
        <input
          type="text"
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Tipo de cambio referencial (1 USD en Soles PEN)
        </label>
        <input
          type="number"
          step="0.0001"
          min="1"
          required
          value={tcUsd}
          onChange={(e) => setTcUsd(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Días de anticipación para alertas de vencimiento
        </label>
        <input
          type="number"
          min="1"
          max="30"
          required
          value={diasAlerta}
          onChange={(e) => setDiasAlerta(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F2744] hover:bg-[#1A5F7A] text-white text-sm font-semibold rounded-lg transition disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {loading ? "Guardando..." : "Guardar Configuración"}
        </button>

        {saved && (
          <span className="text-sm text-emerald-700 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" /> Cambios guardados
          </span>
        )}
      </div>
    </form>
  );
}
