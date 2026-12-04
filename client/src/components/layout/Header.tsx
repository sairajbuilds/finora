
import { Menu, LogOut } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "../../context/AuthContext";

interface HeaderProps {
  onMenuClick: () => void;
}

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/transactions": "Transactions",
  "/habits": "Financial Habits",
  "/goals": "Savings Goals",
  "/wealth": "My Wealth",
  "/settings": "Settings",
  "/admin": "Admin Overview",
  "/admin/users": "User Management",
  "/admin/feedback": "Feedback Management",
};

export default function Header({ onMenuClick }: HeaderProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const title =
    pageTitles[location.pathname] ||
    (user?.role === "admin" ? "Administration" : "Workspace");

  const handleLogout = () => {
    logout();
    toast.success("Signed out successfully");
    navigate("/login", { replace: true });
  };

  const initials = user?.name
    ?.split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="flex h-20 items-center justify-between border-b border-zinc-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div>
          <h1 className="text-lg font-bold text-zinc-900 sm:text-xl">
            {title}
          </h1>
          <p className="hidden text-xs text-zinc-500 sm:block">
            Welcome back, {user?.name?.split(" ")[0]}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => navigate("/settings")}
          title="Open settings"
          aria-label="Open profile and settings"
          className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
            {initials || "U"}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-zinc-800">
              {user?.name}
            </p>
            <p className="text-xs capitalize text-zinc-500">
              {user?.role}
            </p>
          </div>
        </button>

        <div className="h-8 w-px bg-zinc-200" />

        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-zinc-500 transition hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
