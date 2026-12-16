import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import DeudasClient from "@/components/DeudasClient";
import type { Cuenta, DeudaPorPagar, Perfil } from "@/types/database";

export default async function DeudasPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: perfil }, { data: cuentas }, { data: deudas }] = await Promise.all([
    supabase.from("perfiles").select("*").eq("id", user.id).single<Perfil>(),
    supabase.from("cuentas").select("*").eq("activa", true).order("creado_en").returns<Cuenta[]>(),
    supabase
      .from("deudas_por_pagar")
      .select("*")
      .order("fecha_vencimiento", { ascending: true })
      .returns<DeudaPorPagar[]>(),
  ]);

  return (
    <AppShell userName={perfil?.nombre_completo ?? user.email ?? "Usuario"}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#0F2744]">Deudas por Pagar y Tarjetas</h2>
        <p className="text-sm text-slate-500">
          Controla fechas de corte y vencimiento de tarjetas de crédito y préstamos recibidos con intereses opcionales.
        </p>
      </div>
      <DeudasClient
        deudasIniciales={deudas ?? []}
        cuentas={cuentas ?? []}
        userId={user.id}
      />
    </AppShell>
  );
}
