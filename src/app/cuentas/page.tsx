import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import CuentasClient from "@/components/CuentasClient";
import type { Cuenta, Perfil } from "@/types/database";

export default async function CuentasPage() {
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

  const { data: cuentas } = await supabase
    .from("cuentas")
    .select("*")
    .order("creado_en", { ascending: true })
    .returns<Cuenta[]>();

  return (
    <AppShell userName={perfil?.nombre_completo ?? user.email ?? "Usuario"}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#0F2744]">Mis Cuentas y Liquidez</h2>
        <p className="text-sm text-slate-500">
          Administra tus tarjetas de débito, billeteras digitales (Yape/Plin) y efectivo en PEN o USD.
        </p>
      </div>
      <CuentasClient cuentasIniciales={cuentas ?? []} userId={user.id} />
    </AppShell>
  );
}
