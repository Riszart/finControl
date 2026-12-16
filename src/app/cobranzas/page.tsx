import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import CobranzasClient from "@/components/CobranzasClient";
import type { Contacto, Cuenta, Perfil, PrestamoOtorgado } from "@/types/database";

export default async function CobranzasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: perfil }, { data: cuentas }, { data: contactos }, { data: prestamos }] =
    await Promise.all([
      supabase.from("perfiles").select("*").eq("id", user.id).single<Perfil>(),
      supabase.from("cuentas").select("*").eq("activa", true).order("creado_en").returns<Cuenta[]>(),
      supabase.from("contactos").select("*").order("nombre").returns<Contacto[]>(),
      supabase
        .from("prestamos_otorgados")
        .select(
          "*, contactos:contacto_id(*), abonos_prestamos(*, cuentas:cuenta_destino_id(nombre))"
        )
        .order("fecha_prestamo", { ascending: false })
        .returns<PrestamoOtorgado[]>(),
    ]);

  return (
    <AppShell userName={perfil?.nombre_completo ?? user.email ?? "Usuario"}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#0F2744]">Cobranzas (Dinero Prestado)</h2>
        <p className="text-sm text-slate-500">
          Lleva el control de tu agenda de deudores, préstamos otorgados y adelantos parciales.
        </p>
      </div>
      <CobranzasClient
        prestamosIniciales={prestamos ?? []}
        contactosIniciales={contactos ?? []}
        cuentas={cuentas ?? []}
        userId={user.id}
      />
    </AppShell>
  );
}
