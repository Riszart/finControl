import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import PerfilClient from "@/components/PerfilClient";
import ExportBackupButton from "@/components/ExportBackupButton";
import type { Perfil } from "@/types/database";

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("*")
    .eq("id", user.id)
    .single<Perfil>();

  if (!perfil) redirect("/dashboard");

  return (
    <AppShell userName={perfil.nombre_completo}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#0F2744]">Ajustes, Multi-Moneda y Respaldos</h2>
        <p className="text-sm text-slate-500">
          Configura el tipo de cambio USD → PEN, tus alertas y descarga tu copia de seguridad.
        </p>
      </div>
      <div className="space-y-6">
        <PerfilClient perfil={perfil} />
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-xl">
          <h3 className="font-bold text-[#0F2744] mb-1">Copia de Seguridad Personal</h3>
          <p className="text-xs text-slate-500 mb-4">
            Descarga en un solo archivo JSON todas tus cuentas, movimientos, servicios, deudas y cobranzas.
          </p>
          <ExportBackupButton />
        </div>
      </div>
    </AppShell>
  );
}
