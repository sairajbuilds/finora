
import type { ReactNode } from "react";
import { Wallet } from "lucide-react";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

export default function AuthLayout({
  title,
  description,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-zinc-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-500 p-2">
            <Wallet size={23} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">finora</span>
        </div>

        <div className="max-w-lg">
          <p className="mb-5 text-sm font-medium uppercase tracking-[0.25em] text-emerald-400">
            Build better financial habits
          </p>

          <h1 className="text-5xl font-semibold leading-tight tracking-tight">
            Take control of your money. Build your future.
          </h1>

          <p className="mt-6 text-lg leading-8 text-zinc-400">
            Track your spending, build healthy financial habits, and
            watch your wealth grow. Everything in one place.
          </p>
        </div>

        <p className="text-sm text-zinc-500">
          © {new Date().getFullYear()} Finora. All rights reserved.
        </p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="rounded-xl bg-emerald-500 p-2">
              <Wallet size={22} className="text-white" />
            </div>
            <span className="text-xl font-bold text-zinc-900">finora</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-zinc-500">
              {description}
            </p>
          </div>

          {children}

          <div className="mt-8 text-center text-sm text-zinc-500">
            {footer}
          </div>
        </div>
      </section>
    </main>
  );
}
