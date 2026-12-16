"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Download } from "lucide-react";

export default function ExportBackupButton() {
  const [loading, setLoading] = useState(false);

  async function handleExport() {
    setLoading(true);
    const supabase = createClient();

    const [
      { data: cuentas },
      { data: categorias },
      { data: movimientos },
      { data: servicios },
      { data: deudas },
      { data: pagosDeudas },
      { data: contactos },
      { data: prestamos },
      { data: abonos },
    ] = await Promise.all([
      supabase.from("cuentas").select("*"),
      supabase.from("categorias").select("*"),
      supabase.from("movimientos").select("*"),
      supabase.from("servicios_recurrentes").select("*"),
      supabase.from("deudas_por_pagar").select("*"),
      supabase.from("pagos_deudas").select("*"),
      supabase.from("contactos").select("*"),
      supabase.from("prestamos_otorgados").select("*"),
      supabase.from("abonos_prestamos").select("*"),
    ]);

    const backup = {
      exportado_en: new Date().toISOString(),
      sistema: "FinControl Web",
      datos: {
        cuentas,
        categorias,
        movimientos,
        servicios,
        deudas,
        pagosDeudas,
        contactos,
        prestamos,
        abonos,
      },
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fincontrol-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setLoading(false);
  }

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-xl transition"
    >
      <Download className="w-4 h-4 text-[#1A5F7A]" />
      {loading ? "Generando respaldo..." : "Descargar Copia de Seguridad (JSON)"}
    </button>
  );
}
