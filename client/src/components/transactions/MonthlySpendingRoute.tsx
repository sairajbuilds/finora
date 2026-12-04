import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

interface MonthlyData {
  income: number;
  expenses: number;
  savings: number;
  transactionCount: number;
  categoryBreakdown: {
    category: string;
    amount: number;
    count: number;
  }[];
}

interface ReportResponse {
  success: boolean;
  data: {
    month: string;
    current: MonthlyData;
    previous: MonthlyData;
  };
}

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

const currentMonth = () => new Date().toISOString().slice(0, 7);

export default function MonthlySpendingReport() {
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonth());

  const reportQuery = useQuery({
    queryKey: ["user", user?.id, "transactions", "monthly-report", month],
    queryFn: async () => {
      const response = await api.get<ReportResponse>(
        "/transactions/monthly-report",
        { params: { month } }
      );
      return response.data.data;
    },
    enabled: Boolean(user?.id),
  });

  const report = reportQuery.data;

  const metrics = [
    {
      label: "Monthly income",
      value: report?.current.income ?? 0,
      icon: TrendingUp,
      color: "text-emerald-700",
      bg: "bg-emerald-50",
    },
    {
      label: "Monthly expenses",
      value: report?.current.expenses ?? 0,
      icon: TrendingDown,
      color: "text-rose-700",
      bg: "bg-rose-50",
    },
    {
      label: "Net savings",
      value: report?.current.savings ?? 0,
      icon: Wallet,
      color: "text-blue-700",
      bg: "bg-blue-50",
    },
  ];

  return (
    <section className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">
            Monthly spending report
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Understand your income and spending patterns.
          </p>
        </div>

        <label className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2">
          <CalendarDays size={16} className="text-zinc-500" />
          <input
            type="month"
            value={month}
            max={currentMonth()}
            onChange={(event) => setMonth(event.target.value)}
            className="bg-transparent text-sm text-zinc-700 outline-none"
            aria-label="Select report month"
          />
        </label>
      </div>

      {reportQuery.isPending ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="h-28 animate-pulse rounded-xl bg-zinc-50"
            />
          ))}
        </div>
      ) : reportQuery.isError || !report ? (
        <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
          Unable to load the monthly report.
          <button
            onClick={() => void reportQuery.refetch()}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  className="rounded-xl border border-zinc-100 p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-zinc-500">
                      {metric.label}
                    </p>
                    <span className={`rounded-lg p-2 ${metric.bg} ${metric.color}`}>
                      <Icon size={17} />
                    </span>
                  </div>
                  <p className={`mt-3 text-xl font-bold ${metric.color}`}>
                    {currency(metric.value)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-xl bg-zinc-50 p-4 text-sm">
            <p className="text-zinc-600">
              Transactions: <strong>{report.current.transactionCount}</strong>
            </p>
            <p className="text-zinc-600">
              Previous month expenses:{" "}
              <strong>{currency(report.previous.expenses)}</strong>
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-zinc-800">
              Expense breakdown by category
            </h3>

            {report.current.categoryBreakdown.length === 0 ? (
              <p className="rounded-xl bg-zinc-50 p-5 text-center text-sm text-zinc-500">
                No expenses recorded for this month.
              </p>
            ) : (
              <div className="space-y-4">
                {report.current.categoryBreakdown.map((item) => {
                  const percentage =
                    report.current.expenses > 0
                      ? (item.amount / report.current.expenses) * 100
                      : 0;

                  return (
                    <div key={item.category}>
                      <div className="mb-1 flex justify-between gap-3 text-sm">
                        <span className="font-medium text-zinc-700">
                          {item.category}
                        </span>
                        <span className="text-zinc-600">
                          {currency(item.amount)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full rounded-full bg-emerald-600"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        {percentage.toFixed(1)}% of expenses · {item.count} transactions
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
