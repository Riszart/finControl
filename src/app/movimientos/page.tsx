import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import MovimientosClient from "@/components/MovimientosClient";
import type { Categoria, Cuenta, Movimiento, Perfil } from "@/types/database";

export default async function MovimientosPage() {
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

  const [{ data: cuentas }, { data: categorias }, { data: movimientos }] =
    await Promise.all([
      supabase
        .from("cuentas")
        .select("*")
        .eq("activa", true)
        .order("creado_en", { ascending: true })
        .returns<Cuenta[]>(),
      supabase
        .from("categorias")
        .select("*")
        .order("nombre", { ascending: true })
        .returns<Categoria[]>(),
      supabase
        .from("movimientos")
        .select(
          "*, cuentas:cuenta_id(nombre, moneda), cuenta_destino:cuenta_destino_id(nombre), categorias:categoria_id(nombre, color_hex)"
        )
        .order("fecha_movimiento", { ascending: false })
        .limit(100)
        .returns<Movimiento[]>(),
    ]);

  return (
    <AppShell userName={perfil?.nombre_completo ?? user.email ?? "Usuario"}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#0F2744]">Movimientos y Flujo de Caja</h2>
        <p className="text-sm text-slate-500">
          Registra ingresos, gastos y transferencias internas con actualización automática de saldos.
        </p>
      </div>
      <MovimientosClient
        movimientosIniciales={movimientos ?? []}
        cuentas={cuentas ?? []}
        categorias={categorias ?? []}
      />
    </AppShell>
  );
}
