"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Categoria, TipoCategoria } from "@/types/database";
import { Plus, Trash2, Tags } from "lucide-react";

export default function CategoriasClient({
  categoriasIniciales,
  userId,
}: {
  categoriasIniciales: Categoria[];
  userId: string;
}) {
  const router = useRouter();
  const [categorias, setCategorias] = useState<Categoria[]>(categoriasIniciales);
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState<TipoCategoria>("GASTO");
  const [loading, setLoading] = useState(false);

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("categorias")
      .insert({ user_id: userId, nombre, tipo })
      .select()
      .single<Categoria>();

    if (!error && data) {
      setCategorias((prev) => [...prev, data]);
      setNombre("");
      router.refresh();
    }
    setLoading(false);
  }

  async function handleEliminar(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from("categorias").delete().eq("id", id);
    if (!error) {
      setCategorias((prev) => prev.filter((c) => c.id !== id));
      router.refresh();
    }
  }

  const gastos = categorias.filter((c) => c.tipo === "GASTO");
  const ingresos = categorias.filter((c) => c.tipo === "INGRESO");

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCrear}
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          required
          placeholder="Nombre de categoría (ej. Educación, Gimnasio...)"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoCategoria)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
        >
          <option value="GASTO">Gasto</option>
          <option value="INGRESO">Ingreso</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 bg-[#0F2744] hover:bg-[#1A5F7A] text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Agregar
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-rose-700 mb-3 flex items-center gap-2">
            <Tags className="w-4 h-4" /> Categorías de Gastos ({gastos.length})
          </h3>
          <ul className="divide-y divide-slate-100">
            {gastos.map((c) => (
              <li key={c.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-800">{c.nombre}</span>
                <button
                  onClick={() => handleEliminar(c.id)}
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-emerald-700 mb-3 flex items-center gap-2">
            <Tags className="w-4 h-4" /> Categorías de Ingresos ({ingresos.length})
          </h3>
          <ul className="divide-y divide-slate-100">
            {ingresos.map((c) => (
              <li key={c.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-800">{c.nombre}</span>
                <button
                  onClick={() => handleEliminar(c.id)}
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
