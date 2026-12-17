import {
  useMemo,
  type ElementType,
  type ReactNode,
} from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import axios from "axios";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  IndianRupee,
  Landmark,
  RefreshCw,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { format, parseISO, startOfMonth, subMonths } from "date-fns";

import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

import type {
  ApiEnvelope,
  CashflowItem,
  DashboardOverview,
  GoalProgress,
  HabitProgress,
  RecentTransaction,
} from "../../types/dashboard";
import MotivationalInsights from "../../components/dashboard/MotivationalInsights";

// --------------------------------------------------
// Formatting helpers
// --------------------------------------------------

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

function formatCompactCurrency(value: number): string {
  return compactCurrencyFormatter.format(value);
}

function formatDate(value: string | null): string {
  if (!value) return "Not completed yet";

  const date = parseISO(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return format(date, "dd MMM yyyy");
}

function formatFrequency(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getGreeting(): string {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return (
      error.response?.data?.message ??
      error.message ??
      "Something went wrong"
    );
  }

  return "Something went wrong while loading this section";
}

// --------------------------------------------------
// Reusable UI components
// --------------------------------------------------

interface MetricCardProps {
  title: string;
  value: string;
  description: string;
  icon: ElementType;
  iconClassName: string;
  valueClassName?: string;
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
  valueClassName = "text-zinc-950",
}: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-zinc-500">{title}</p>
          <p
            className={`mt-3 wrap-break-words text-2xl font-bold tracking-tight sm:text-3xl ${valueClassName}`}
          >
            {value}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${iconClassName}`}>
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-3 text-xs text-zinc-500">{description}</p>
    </div>
  );
}

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-zinc-500">{description}</p>
        )}
      </div>

      {action}
    </div>
  );
}

function SectionError({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-5 text-sm text-red-700">
      {message}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: ElementType;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 px-5 py-10 text-center">
      <div className="rounded-full bg-zinc-100 p-3 text-zinc-500">
        <Icon size={22} />
      </div>

      <p className="mt-3 text-sm font-semibold text-zinc-800">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-zinc-500">{description}</p>

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="h-4 w-28 rounded bg-zinc-100" />
      <div className="mt-5 h-8 w-36 rounded bg-zinc-100" />
      <div className="mt-4 h-3 w-24 rounded bg-zinc-100" />
    </div>
  );
}

// --------------------------------------------------
// Dashboard page
// --------------------------------------------------


export default function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const userId = user?.id;

  const overviewQuery = useQuery({
    queryKey: ["user", userId, "dashboard", "overview"],
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<DashboardOverview>>(
        "/dashboard/overview"
      );
      return response.data.data;
    },
    enabled: Boolean(userId),
  });

  const cashflowQuery = useQuery({
    queryKey: ["user", userId, "dashboard", "cashflow"],
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<CashflowItem[]>>(
        "/dashboard/cashflow"
      );
      return response.data.data;
    },
    enabled: Boolean(userId),
  });

  const transactionsQuery = useQuery({
    queryKey: ["user", userId, "dashboard", "recent-transactions"],
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<RecentTransaction[]>>(
        "/dashboard/recent-transactions"
      );
      return response.data.data;
    },
    enabled: Boolean(userId),
  });

  const habitsQuery = useQuery({
    queryKey: ["user", userId, "dashboard", "habit-progress"],
    queryFn: async () => {
      const response = await api.get<
        ApiEnvelope<{ habits: HabitProgress[]; completedThisMonth: number }>
      >(
        "/dashboard/habit-progress"
      );
      return response.data.data;
    },
    enabled: Boolean(userId),
  });

  const goalsQuery = useQuery({
    queryKey: ["user", userId, "dashboard", "goals-progress"],
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<GoalProgress[]>>(
        "/dashboard/goals-progress"
      );
      return response.data.data;
    },
    enabled: Boolean(userId),
  });

  const overview = overviewQuery.data ?? null;
  const cashflow = cashflowQuery.data ?? [];
  const transactions = transactionsQuery.data ?? [];
  const habits = habitsQuery.data?.habits ?? [];
  const completedHabitsThisMonth = habitsQuery.data?.completedThisMonth ?? 0;
  const goals = goalsQuery.data ?? [];

  const errors = {
    overview: overviewQuery.isError
      ? getErrorMessage(overviewQuery.error)
      : undefined,
    cashflow: cashflowQuery.isError
      ? getErrorMessage(cashflowQuery.error)
      : undefined,
    transactions: transactionsQuery.isError
      ? getErrorMessage(transactionsQuery.error)
      : undefined,
    habits: habitsQuery.isError
      ? getErrorMessage(habitsQuery.error)
      : undefined,
    goals: goalsQuery.isError
      ? getErrorMessage(goalsQuery.error)
      : undefined,
  };

  const loading =
    overviewQuery.isPending ||
    cashflowQuery.isPending ||
    transactionsQuery.isPending ||
    habitsQuery.isPending ||
    goalsQuery.isPending;

  const refreshing =
    overviewQuery.isFetching ||
    cashflowQuery.isFetching ||
    transactionsQuery.isFetching ||
    habitsQuery.isFetching ||
    goalsQuery.isFetching;

  const loadDashboard = () => {
    void queryClient.invalidateQueries({
      queryKey: ["user", userId, "dashboard"],
    });
  };

  // Build a consistent six-month chart, including months with no transactions.
  const chartData = useMemo(() => {
    const currentMonth = startOfMonth(new Date());

    return Array.from({ length: 6 }, (_, index) => {
      const date = subMonths(currentMonth, 5 - index);
      const monthKey = format(date, "yyyy-MM");

      const existingData = cashflow.find(
        (item) => item.month === monthKey
      );

      return {
        month: format(date, "MMM"),
        income: existingData?.income ?? 0,
        expenses: existingData?.expenses ?? 0,
      };
    });
  }, [cashflow]);

  const firstName = user?.name?.split(" ")[0] ?? "there";

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
            eyebrow={`${getGreeting()}, ${firstName}`}
            title="Your financial overview"
            description="Here's how your finances are looking."
          />

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-600 sm:flex">
            <CalendarDays size={16} />
            {format(new Date(), "dd MMM yyyy")}
          </div>

          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            <span>{refreshing ? "Refreshing" : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Main financial metrics */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Wallet size={18} className="text-zinc-500" />
          <h2 className="text-sm font-semibold text-zinc-700">
            Financial summary
          </h2>
        </div>

        {errors.overview && !overview ? (
          <SectionError message={errors.overview} />
        ) : loading && !overview ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <LoadingCard key={index} />
            ))}
          </div>
        ) : overview ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                title="Net worth"
                value={formatCurrency(overview.netWorth)}
                description="Your assets minus your liabilities"
                icon={Landmark}
                iconClassName="bg-emerald-50 text-emerald-700"
                valueClassName={
                  overview.netWorth >= 0
                    ? "text-zinc-950"
                    : "text-red-600"
                }
              />

              <MetricCard
                title="Total income"
                value={formatCurrency(overview.income)}
                description="Income from all recorded transactions"
                icon={TrendingUp}
                iconClassName="bg-blue-50 text-blue-700"
              />

              <MetricCard
                title="Total expenses"
                value={formatCurrency(overview.expenses)}
                description="Expenses from all recorded transactions"
                icon={TrendingDown}
                iconClassName="bg-orange-50 text-orange-700"
              />

              <MetricCard
                title="Savings rate"
                value={`${overview.savingsRate.toFixed(1)}%`}
                description={`${formatCurrency(overview.savings)} net savings`}
                icon={IndianRupee}
                iconClassName="bg-violet-50 text-violet-700"
                valueClassName={
                  overview.savings >= 0
                    ? "text-emerald-700"
                    : "text-red-600"
                }
              />
            </div>

            {/* Assets and liabilities */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white px-5 py-4">
                <div>
                  <p className="text-sm text-zinc-500">Total assets</p>
                  <p className="mt-1 text-xl font-bold text-zinc-900">
                    {formatCurrency(overview.totalAssets)}
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                  <ArrowUpRight size={20} />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white px-5 py-4">
                <div>
                  <p className="text-sm text-zinc-500">Total liabilities</p>
                  <p className="mt-1 text-xl font-bold text-zinc-900">
                    {formatCurrency(overview.totalLiabilities)}
                  </p>
                </div>

                <div className="rounded-xl bg-red-50 p-3 text-red-700">
                  <ArrowDownRight size={20} />
                </div>
              </div>
            </div>
          </>
        ) : (
          <SectionError message="Unable to load your financial summary." />
        )}
      </section>

      <MotivationalInsights
        overview={overview}
        cashflow={cashflow}
        habits={habits}
        goals={goals}
      />

      {/* Cashflow and recent transactions */}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* Cashflow chart */}
        <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader
            title="Cash flow"
            description="Your income and expenses over the last six months"
          />

          {errors.cashflow && cashflow.length === 0 ? (
            <SectionError message={errors.cashflow} />
          ) : loading && cashflow.length === 0 ? (
            <div className="h-70 animate-pulse rounded-xl bg-zinc-50" />
          ) : (
            <>
              <div className="mb-5 flex flex-wrap gap-5">
                <div className="flex items-center gap-2 text-sm text-zinc-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Income
                </div>

                <div className="flex items-center gap-2 text-sm text-zinc-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
                  Expenses
                </div>
              </div>

              <div className="h-70 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
                    barGap={5}
                  >
                    <CartesianGrid
                      stroke="#f0f0f0"
                      vertical={false}
                      strokeDasharray="4 4"
                    />

                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#71717a", fontSize: 12 }}
                      dy={10}
                    />

                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#71717a", fontSize: 11 }}
                      tickFormatter={formatCompactCurrency}
                      width={65}
                    />

                    <Tooltip
                      cursor={{ fill: "#f4f4f5" }}
                      contentStyle={{
                        border: "1px solid #e4e4e7",
                        borderRadius: "12px",
                        boxShadow: "0 4px 16px rgba(0,0,0,0.06)",
                      }}
                      formatter={(value) => formatCurrency(Number(value))}
                    />

                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#10b981"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={30}
                    />

                    <Bar
                      dataKey="expenses"
                      name="Expenses"
                      fill="#fb923c"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={30}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </section>

        {/* Recent transactions */}
        <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader
            title="Recent transactions"
            description="Your latest financial activity"
            action={
              <Link
                to="/transactions"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                View all <ArrowRight size={14} />
              </Link>
            }
          />

          {errors.transactions && transactions.length === 0 ? (
            <SectionError message={errors.transactions} />
          ) : loading && transactions.length === 0 ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-12 animate-pulse rounded-lg bg-zinc-50"
                />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No transactions yet"
              description="Your recent income and expenses will appear here."
              action={
                <Link
                  to="/transactions"
                  className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Add your first transaction
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-zinc-100">
              {transactions.map((transaction) => {
                const isIncome = transaction.type === "income";

                return (
                  <div
                    key={transaction._id}
                    className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isIncome
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-orange-50 text-orange-700"
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownRight size={19} />
                        ) : (
                          <ArrowUpRight size={19} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-800">
                          {transaction.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-zinc-500">
                          {transaction.category} · {formatDate(transaction.date)}
                        </p>
                      </div>
                    </div>

                    <p
                      className={`shrink-0 text-sm font-semibold ${
                        isIncome ? "text-emerald-700" : "text-zinc-900"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(transaction.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Savings goals and habits */}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* Goals */}
        <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader
            title="Savings goals"
            description="Track your progress towards your targets"
            action={
              <Link
                to="/goals"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                View all <ArrowRight size={14} />
              </Link>
            }
          />

          {errors.goals && goals.length === 0 ? (
            <SectionError message={errors.goals} />
          ) : loading && goals.length === 0 ? (
            <div className="space-y-5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="h-4 w-40 rounded bg-zinc-100" />
                  <div className="mt-3 h-2 rounded-full bg-zinc-100" />
                </div>
              ))}
            </div>
          ) : goals.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No active savings goals"
              description="Create a goal and start tracking your savings progress."
              action={
                <Link
                  to="/goals"
                  className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Create a savings goal
                </Link>
              }
            />
          ) : (
            <div className="space-y-6">
              {goals.slice(0, 4).map((goal) => (
                <div key={goal.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-800">
                        {goal.name}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {formatCurrency(goal.currentAmount)} of{" "}
                        {formatCurrency(goal.targetAmount)}
                      </p>
                    </div>

                    <span className="shrink-0 text-sm font-semibold text-emerald-700">
                      {goal.progress.toFixed(0)}%
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{
                        width: `${Math.min(Math.max(goal.progress, 0), 100)}%`,
                      }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-zinc-500">
                    <span>
                      {formatCurrency(goal.remainingAmount)} remaining
                    </span>

                    {goal.deadline && (
                      <span>Due {formatDate(goal.deadline)}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Habits */}
        <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader
            title="Financial habits"
            description={`${completedHabitsThisMonth} total completions this month, including archived habits` }
            action={
              <Link
                to="/habits"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                View all <ArrowRight size={14} />
              </Link>
            }
          />

          {errors.habits && habits.length === 0 ? (
            <SectionError message={errors.habits} />
          ) : loading && habits.length === 0 ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-xl bg-zinc-50"
                />
              ))}
            </div>
          ) : habits.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No active habits"
              description="Add a financial habit to start building better money routines."
              action={
                <Link
                  to="/habits"
                  className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Create a habit
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {habits.slice(0, 5).map((habit) => (
                <div
                  key={habit.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-lg bg-white p-2 text-emerald-700 shadow-sm">
                      <CheckCircle2 size={18} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-800">
                        {habit.name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {formatFrequency(habit.frequency)}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-zinc-900">
                      {habit.completedThisMonth}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      completed
                    </p>
                  </div>
                </div>
              ))}

              <p className="flex items-center gap-2 pt-1 text-xs text-zinc-500">
                <Clock3 size={14} />
                Completion counts are for the current month.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Footer note */}
      <div className="flex flex-col gap-2 border-t border-zinc-200 pt-5 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
        <p>Finora · Your money, with more intention.</p>
        <p>All financial figures are displayed in Indian Rupees (INR).</p>
      </div>
    </div>
  );
}
