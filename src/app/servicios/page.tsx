import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import ServiciosClient from "@/components/ServiciosClient";
import type { Categoria, Cuenta, Perfil, ServicioRecurrente } from "@/types/database";

export default async function ServiciosPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: perfil }, { data: cuentas }, { data: categorias }, { data: servicios }] =
    await Promise.all([
      supabase.from("perfiles").select("*").eq("id", user.id).single<Perfil>(),
      supabase.from("cuentas").select("*").eq("activa", true).order("creado_en").returns<Cuenta[]>(),
      supabase.from("categorias").select("*").order("nombre").returns<Categoria[]>(),
      supabase
        .from("servicios_recurrentes")
        .select("*")
        .order("proximo_vencimiento", { ascending: true })
        .returns<ServicioRecurrente[]>(),
    ]);

  return (
    <AppShell userName={perfil?.nombre_completo ?? user.email ?? "Usuario"}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#0F2744]">Servicios Básicos y Suscripciones</h2>
        <p className="text-sm text-slate-500">
          Controla luz, agua, internet y tus suscripciones digitales con reprogramación mensual automática.
        </p>
      </div>
      <ServiciosClient
        serviciosIniciales={servicios ?? []}
        cuentas={cuentas ?? []}
        categorias={categorias ?? []}
        userId={user.id}
        diasAlerta={perfil?.dias_anticipacion_alerta ?? 3}
      />
    </AppShell>
  );
}
