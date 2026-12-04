
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Repeat,
  Target,
  Wallet,
  Settings,
  Users,
  MessageSquare,
  X,
  WalletCards,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const userLinks = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Transactions", path: "/transactions", icon: ArrowLeftRight },
  { label: "Habits", path: "/habits", icon: Repeat },
  { label: "Savings Goals", path: "/goals", icon: Target },
  { label: "My Wealth", path: "/wealth", icon: Wallet },
  { label: "Feedback", path: "/feedback", icon: MessageSquare },
  { label: "Settings", path: "/settings", icon: Settings },
];

const adminLinks = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard },
  { label: "User Management", path: "/admin/users", icon: Users },
  { label: "Feedback", path: "/admin/feedback", icon: MessageSquare },
];

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";
  const links = isAdmin ? adminLinks : userLinks;

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col border-r border-zinc-200 bg-white transition-transform duration-300 lg:sticky lg:top-0 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-zinc-100 px-6">
          <NavLink
            to="/dashboard"
            onClick={onClose}
            aria-label="Finora dashboard"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div className="rounded-xl bg-emerald-500 p-2">
              <WalletCards size={22} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-zinc-900">
              finora
            </span>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            {isAdmin ? "Administration" : "Workspace"}
          </p>

          <nav className="space-y-1">
            {links.map((link) => {
              const Icon = link.icon;

              return (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end={
                    link.path === "/dashboard" ||
                    link.path === "/admin"
                  }
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                    }`
                  }
                >
                  <Icon size={19} />
                  {link.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
