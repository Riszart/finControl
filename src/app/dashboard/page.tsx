import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import QuickMovementModal from "@/components/QuickMovementModal";
import type {
  Categoria,
  Cuenta,
  DeudaPorPagar,
  Movimiento,
  Perfil,
  PrestamoOtorgado,
  ServicioRecurrente,
} from "@/types/database";
import {
  Wallet,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  PieChart,
  AlertTriangle,
  CreditCard,
  HandCoins,
} from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const now = new Date();
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [
    { data: perfil },
    { data: cuentas },
    { data: categorias },
    { data: movsMes },
    { data: servicios },
    { data: deudas },
    { data: prestamos },
  ] = await Promise.all([
    supabase.from("perfiles").select("*").eq("id", user.id).single<Perfil>(),
    supabase.from("cuentas").select("*").eq("activa", true).order("creado_en").returns<Cuenta[]>(),
    supabase.from("categorias").select("*").order("nombre").returns<Categoria[]>(),
    supabase
      .from("movimientos")
      .select("*, categorias:categoria_id(nombre, color_hex)")
      .gte("fecha_movimiento", firstDayOfMonth)
      .order("fecha_movimiento", { ascending: false })
      .returns<Movimiento[]>(),
    supabase.from("servicios_recurrentes").select("*").eq("activo", true).returns<ServicioRecurrente[]>(),
    supabase.from("deudas_por_pagar").select("*").neq("estado", "PAGADO").returns<DeudaPorPagar[]>(),
    supabase
      .from("prestamos_otorgados")
      .select("*, contactos:contacto_id(nombre)")
      .neq("estado", "PAGADO")
      .returns<PrestamoOtorgado[]>(),
  ]);

  const tcUsd = Number(perfil?.tipo_cambio_usd ?? 3.75);
  const diasAlerta = Number(perfil?.dias_anticipacion_alerta ?? 3);
  const listaCuentas = cuentas ?? [];
  const listaMovs = movsMes ?? [];
  const listaServicios = servicios ?? [];
  const listaDeudas = deudas ?? [];
  const listaPrestamos = prestamos ?? [];

  const totalPen = listaCuentas.reduce((acc, c) => {
    if (c.tipo === "CREDITO") return acc;
    const saldo = Number(c.saldo_actual);
    return acc + (c.moneda === "USD" ? saldo * tcUsd : saldo);
  }, 0);

  let ingresosMesPen = 0;
  let gastosMesPen = 0;
  const gastoPorCategoria: Record<string, number> = {};

  for (const m of listaMovs) {
    const montoPen = m.moneda === "USD" ? Number(m.monto) * tcUsd : Number(m.monto);
    if (m.tipo === "INGRESO") {
      ingresosMesPen += montoPen;
    } else if (m.tipo === "GASTO") {
      gastosMesPen += montoPen;
      const catName = m.categorias?.nombre ?? "Sin categoría";
      gastoPorCategoria[catName] = (gastoPorCategoria[catName] ?? 0) + montoPen;
    }
  }

  const totalPorPagarPen = listaDeudas.reduce((acc, d) => {
    const restante = Math.max(0, Number(d.monto_total_pagar) - Number(d.monto_pagado));
    return acc + (d.moneda === "USD" ? restante * tcUsd : restante);
  }, 0);

  const totalPorCobrarPen = listaPrestamos.reduce((acc, p) => {
    const total = Number(p.monto_prestado) + Number(p.interes_monto || 0);
    const restante = Math.max(0, total - Number(p.monto_cobrado || 0));
    return acc + (p.moneda === "USD" ? restante * tcUsd : restante);
  }, 0);

  // Alertas próximas (servicios, deudas y cobros)
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const alertas: { titulo: string; fecha: string; dias: number; monto: string; href: string; tipo: string }[] = [];

  for (const s of listaServicios) {
    const d = Math.ceil((new Date(`${s.proximo_vencimiento}T00:00:00`).getTime() - hoy.getTime()) / 86400000);
    if (d <= diasAlerta) {
      alertas.push({
        titulo: s.nombre,
        fecha: s.proximo_vencimiento,
        dias: d,
        monto: `${s.moneda === "USD" ? "$" : "S/"} ${Number(s.monto_estimado).toFixed(2)}`,
        href: "/servicios",
        tipo: "Pago",
      });
    }
  }
  for (const de of listaDeudas) {
    const d = Math.ceil((new Date(`${de.fecha_vencimiento}T00:00:00`).getTime() - hoy.getTime()) / 86400000);
    const rest = Math.max(0, Number(de.monto_total_pagar) - Number(de.monto_pagado));
    if (d <= diasAlerta) {
      alertas.push({
        titulo: de.acreedor,
        fecha: de.fecha_vencimiento,
        dias: d,
        monto: `${de.moneda === "USD" ? "$" : "S/"} ${rest.toFixed(2)}`,
        href: "/deudas",
        tipo: "Deuda",
      });
    }
  }
  for (const p of listaPrestamos) {
    if (!p.fecha_limite_pago) continue;
    const d = Math.ceil((new Date(`${p.fecha_limite_pago}T00:00:00`).getTime() - hoy.getTime()) / 86400000);
    const rest = Math.max(0, Number(p.monto_prestado) + Number(p.interes_monto || 0) - Number(p.monto_cobrado || 0));
    if (d <= diasAlerta) {
      alertas.push({
        titulo: `Cobro: ${p.contactos?.nombre ?? "Deudor"}`,
        fecha: p.fecha_limite_pago,
        dias: d,
        monto: `${p.moneda === "USD" ? "$" : "S/"} ${rest.toFixed(2)}`,
        href: "/cobranzas",
        tipo: "Cobro",
      });
    }
  }

  const topCategorias = Object.entries(gastoPorCategoria).sort((a, b) => b[1] - a[1]);
  const balanceMes = ingresosMesPen - gastosMesPen;
  const mesNombre = now.toLocaleDateString("es-PE", { month: "long", year: "numeric" });

  return (
    <AppShell userName={perfil?.nombre_completo ?? user.email ?? "Usuario"}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2744]">
            Hola, {perfil?.nombre_completo ?? "Bienvenido"}
          </h2>
          <p className="text-sm text-slate-500 capitalize">
            Resumen financiero • {mesNombre} (TC: S/ {tcUsd.toFixed(2)})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <QuickMovementModal
            cuentas={listaCuentas}
            categorias={categorias ?? []}
            defaultTipo="GASTO"
            buttonLabel="Nuevo Gasto"
          />
          <QuickMovementModal
            cuentas={listaCuentas}
            categorias={categorias ?? []}
            defaultTipo="INGRESO"
            buttonLabel="Nuevo Ingreso"
          />
        </div>
      </div>

      {/* Bandeja de Alertas */}
      {alertas.length > 0 && (
        <div className="mb-6 bg-amber-50 border border-amber-300 rounded-2xl p-4">
          <h3 className="text-sm font-bold text-amber-900 flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4" />
            Alertas de Vencimiento y Cobros Próximos ({alertas.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {alertas.map((a, i) => (
              <Link
                key={i}
                href={a.href}
                className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs flex items-center justify-between hover:border-amber-400 transition"
              >
                <div>
                  <p className="font-bold text-slate-900">{a.titulo}</p>
                  <p className="text-amber-800">
                    {a.dias < 0 ? `Vencido hace ${Math.abs(a.dias)}d` : `Vence en ${a.dias}d`} ({a.fecha})
                  </p>
                </div>
                <span className={`font-bold ${a.tipo === "Cobro" ? "text-emerald-700" : "text-rose-700"}`}>
                  {a.monto}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* KPIs Principales (5 tarjetas responsivas) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="bg-gradient-to-br from-[#0F2744] to-[#1A5F7A] text-white rounded-2xl p-5 shadow-md">
          <p className="text-[11px] uppercase tracking-wider text-sky-200 font-semibold">
            Liquidez Disponible
          </p>
          <p className="text-2xl font-bold mt-2">
            S/ {totalPen.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-sky-100 mt-1">
            Eq. USD $ {(totalPen / tcUsd).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <p className="text-[11px] uppercase tracking-wider text-emerald-700 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Ingresos Mes
          </p>
          <p className="text-xl font-bold text-emerald-700 mt-2">
            + S/ {ingresosMesPen.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Neto: {balanceMes >= 0 ? "+" : "-"}S/ {Math.abs(balanceMes).toFixed(2)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <p className="text-[11px] uppercase tracking-wider text-rose-700 font-semibold flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5" /> Gastos Mes
          </p>
          <p className="text-xl font-bold text-rose-600 mt-2">
            - S/ {gastosMesPen.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <Link href="/movimientos" className="text-xs text-[#1A5F7A] font-semibold hover:underline mt-1 inline-block">
            Ver historial →
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <p className="text-[11px] uppercase tracking-wider text-emerald-700 font-semibold flex items-center gap-1">
            <HandCoins className="w-3.5 h-3.5" /> Me Deben
          </p>
          <p className="text-xl font-bold text-emerald-700 mt-2">
            S/ {totalPorCobrarPen.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <Link href="/cobranzas" className="text-xs text-[#1A5F7A] font-semibold hover:underline mt-1 inline-block">
            Ver cobranzas →
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <p className="text-[11px] uppercase tracking-wider text-amber-700 font-semibold flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5" /> Por Pagar
          </p>
          <p className="text-xl font-bold text-amber-700 mt-2">
            S/ {totalPorPagarPen.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <Link href="/deudas" className="text-xs text-[#1A5F7A] font-semibold hover:underline mt-1 inline-block">
            Ver deudas →
          </Link>
        </div>
      </div>

      {/* Cuentas + Gastos por Categoría */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-[#0F2744] flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#1A5F7A]" />
              Tus Cuentas Activas
            </h3>
            <Link href="/cuentas" className="text-sm font-semibold text-[#1A5F7A] hover:underline flex items-center gap-1">
              Administrar <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {listaCuentas.map((c) => (
              <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-[#0F2744]">
                    {c.tipo.replace("_", " ")}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{c.moneda}</span>
                </div>
                <p className="font-semibold text-slate-800 mt-3">{c.nombre}</p>
                <p className="text-xl font-bold text-[#0F2744] mt-1">
                  {c.moneda === "USD" ? "$" : "S/"}{" "}
                  {Number(c.saldo_actual).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-[#0F2744] flex items-center gap-2 mb-4">
            <PieChart className="w-5 h-5 text-[#1A5F7A]" />
            Dónde va tu dinero (Mes)
          </h3>
          {topCategorias.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Aún no registras gastos este mes.
            </p>
          ) : (
            <div className="space-y-3">
              {topCategorias.map(([catName, amount]) => {
                const pct = gastosMesPen > 0 ? Math.round((amount / gastosMesPen) * 100) : 0;
                return (
                  <div key={catName}>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-700">{catName}</span>
                      <span className="text-slate-900">S/ {amount.toFixed(2)} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#1A5F7A] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
