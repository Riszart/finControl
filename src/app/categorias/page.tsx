import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import CategoriasClient from "@/components/CategoriasClient";
import type { Categoria, Perfil } from "@/types/database";

export default async function CategoriasPage() {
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

  const { data: categorias } = await supabase
    .from("categorias")
    .select("*")
    .order("nombre", { ascending: true })
    .returns<Categoria[]>();

  return (
    <AppShell userName={perfil?.nombre_completo ?? user.email ?? "Usuario"}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#0F2744]">Categorías de Ingresos y Gastos</h2>
        <p className="text-sm text-slate-500">
          Personaliza las categorías que usarás para clasificar tus movimientos diarios.
        </p>
      </div>
      <CategoriasClient categoriasIniciales={categorias ?? []} userId={user.id} />
    </AppShell>
  );
}
