"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  ArrowLeftRight,
  HandCoins,
  CalendarClock,
  CreditCard,
  Wallet,
  Tags,
  Settings,
  LogOut,
  ShieldCheck,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/movimientos", label: "Movimientos", icon: ArrowLeftRight },
  { href: "/cobranzas", label: "Cobranzas", icon: HandCoins },
  { href: "/servicios", label: "Servicios", icon: CalendarClock },
  { href: "/deudas", label: "Deudas", icon: CreditCard },
  { href: "/cuentas", label: "Cuentas", icon: Wallet },
  { href: "/categorias", label: "Categorías", icon: Tags },
  { href: "/perfil", label: "Ajustes", icon: Settings },
];

export default function AppShell({
  children,
  userName,
}: {
  children: React.ReactNode;
  userName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:flex-col md:w-64 bg-[#0F2744] text-white p-5 justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2.5 mb-8">
            <ShieldCheck className="w-7 h-7 text-sky-300" />
            <div>
              <h1 className="font-bold text-lg leading-tight">FinControl Web</h1>
              <p className="text-xs text-sky-200/80">v1.0 • Producción RLS</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? "bg-[#1A5F7A] text-white"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/15 pt-4">
          <p className="text-xs text-slate-300 truncate mb-2">
            Sesión: <span className="font-semibold text-white">{userName}</span>
          </p>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-red-600/80 text-sm transition"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="md:hidden bg-[#0F2744] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-sky-300" />
          <span className="font-bold">FinControl Web</span>
        </div>
        <button
          onClick={handleSignOut}
          className="text-xs bg-white/15 px-2.5 py-1.5 rounded-md flex items-center gap-1"
        >
          <LogOut className="w-3.5 h-3.5" /> Salir
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 max-w-6xl w-full mx-auto">
        {children}
      </main>

      {/* Bottom Nav Mobile (5 accesos principales) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around py-2 z-50">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 text-[11px] font-medium px-2 py-1 ${
                active ? "text-[#1A5F7A]" : "text-slate-500"
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
