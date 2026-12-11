
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext";

import {
  Activity,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Target,
  Users,
  Wallet,
  XCircle,
  RefreshCw,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import api from "../../lib/api";

import type {
  AdminOverview,
  AdminOverviewResponse,
} from "../../types/admin";

const initialOverview: AdminOverview = {
  users: {
    total: 0,
    active: 0,
    inactive: 0,
  },
  totalTransactions: 0,
  totalHabits: 0,
  activeGoals: 0,
  feedback: {
    total: 0,
    pending: 0,
  },
  analytics: {
  habitCompletionRate: 0,
  savingsGoalCompletionRate: 0,
  engagementRate: 0,
  monthlyFinancialActivity: {
    transactionCount: 0,
    income: 0,
    expenses: 0,
  },
},
};

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-500">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-zinc-900">
           {title.includes("rate") || title.includes("completion") || title.includes("engagement")
            ? `${value}%`
            : value.toLocaleString("en-IN")} 
          </p>
          <p className="mt-1 text-xs text-zinc-400">{description}</p>
        </div>

        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  const { user } = useAuth();

  const overviewQuery = useQuery({
    queryKey: ["user", user?.id, "admin", "overview"],
    queryFn: async () => {
      const response = await api.get<AdminOverviewResponse>(
        "/admin/overview"
      );

      return response.data.data;
    },
    enabled: Boolean(user?.id),
    staleTime: 60 * 1000,
  });

  const overview = overviewQuery.data ?? initialOverview;
  const isLoading = overviewQuery.isLoading;
  const isRefreshing = overviewQuery.isFetching;

  const error = overviewQuery.isError
    ? "Unable to load the admin overview."
    : "";

  const userActiveRate =
    overview.users.total > 0
      ? Math.round(
          (overview.users.active / overview.users.total) * 100
        )
      : 0;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-zinc-200" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-2xl bg-zinc-200"
            />
          ))}
        </div>
      </div>
    );
  }
  
  const analytics = overview.analytics ?? initialOverview.analytics;

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <PageHeader
          eyebrow="Administration"
          title="Platform overview"
          description="Monitor Finora's users, activity, and feedback."
        />

        <button
          type="button"
          onClick={() => void overviewQuery.refetch()}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={isRefreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={() => void overviewQuery.refetch()}
            className="text-sm font-semibold text-red-700 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Total users"
          value={overview.users.total}
          description="Registered platform accounts"
          icon={Users}
        />

        <MetricCard
          title="Transactions"
          value={overview.totalTransactions}
          description="Transactions recorded"
          icon={Activity}
        />

        <MetricCard
          title="Habits"
          value={overview.totalHabits}
          description="Habits created across the platform"
          icon={CheckCircle2}
        />

        <MetricCard
          title="Active goals"
          value={overview.activeGoals}
          description="Currently active savings goals"
          icon={Target}
        />

        <MetricCard
          title="Total feedback"
          value={overview.feedback.total}
          description="Feedback submissions received"
          icon={MessageSquare}
        />

        <MetricCard
          title="Pending feedback"
          value={overview.feedback.pending}
          description="Submissions awaiting review"
          icon={MessageSquare}
        />
      </div>

      <section className="space-y-4">
  <div>
    <h2 className="text-lg font-semibold text-zinc-900">
      Platform performance
    </h2>
    <p className="mt-1 text-sm text-zinc-500">
      Engagement and financial activity across Finora.
    </p>
  </div>

  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    <MetricCard
      title="Habit completion rate"
      value={analytics.habitCompletionRate}
      description="Percentage of expected habit completions this month"
      icon={CheckCircle2}
    />

    <MetricCard
      title="Savings goal completion"
      value={analytics.savingsGoalCompletionRate}
      description="Completed goals out of active and completed goals"
      icon={Target}
    />

    <MetricCard
      title="30-day engagement"
      value={analytics.engagementRate}
      description="Active users with recorded activity in the last 30 days"
      icon={Activity}
    />
  </div>

  <div className="rounded-2xl border border-zinc-200 bg-white p-6">
    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
      <div>
        <h3 className="font-semibold text-zinc-900">
          Monthly financial activity
        </h3>
        <p className="mt-1 text-sm text-zinc-500">
          Platform-wide transaction activity for the current month.
        </p>
      </div>
      <span className="text-sm font-medium text-zinc-500">
        {analytics.monthlyFinancialActivity.transactionCount.toLocaleString("en-IN")} transactions
      </span>
    </div>

    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl bg-emerald-50 p-5">
        <p className="text-sm font-medium text-emerald-700">
          Total income
        </p>
        <p className="mt-2 text-2xl font-bold text-emerald-900">
          {formatCurrency(analytics.monthlyFinancialActivity.income)}
        </p>
      </div>

      <div className="rounded-xl bg-red-50 p-5">
        <p className="text-sm font-medium text-red-700">
          Total expenses
        </p>
        <p className="mt-2 text-2xl font-bold text-red-900">
          {formatCurrency(analytics.monthlyFinancialActivity.expenses)}
        </p>
      </div>
    </div>
  </div>
</section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="text-base font-semibold text-zinc-900">
            User accounts
          </h2>

          <p className="mt-1 text-sm text-zinc-500">
            Current account activity across the platform.
          </p>

          <div className="mt-6 flex items-end justify-between">
            <div>
              <p className="text-3xl font-bold text-zinc-900">
                {overview.users.active.toLocaleString("en-IN")}
              </p>

              <p className="mt-1 text-sm text-zinc-500">
                Active users
              </p>
            </div>

            <p className="text-sm font-semibold text-emerald-700">
              {userActiveRate}% active
            </p>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${userActiveRate}%` }}
            />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-50 p-4">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 size={17} />
                <span className="text-sm font-medium">Active</span>
              </div>

              <p className="mt-2 text-xl font-bold text-emerald-800">
                {overview.users.active}
              </p>
            </div>

            <div className="rounded-xl bg-zinc-100 p-4">
              <div className="flex items-center gap-2 text-zinc-600">
                <XCircle size={17} />
                <span className="text-sm font-medium">Inactive</span>
              </div>

              <p className="mt-2 text-xl font-bold text-zinc-800">
                {overview.users.inactive}
              </p>
            </div>
          </div>

          <Link
            to="/admin/users"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Manage users <ArrowRight size={16} />
          </Link>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="text-base font-semibold text-zinc-900">
            Feedback management
          </h2>

          <p className="mt-1 text-sm text-zinc-500">
            Keep track of feedback submitted by users.
          </p>

          <div className="mt-6 rounded-xl bg-amber-50 p-5">
            <div className="flex items-center gap-3 text-amber-700">
              <MessageSquare size={21} />

              <span className="text-sm font-semibold">
                Awaiting your attention
              </span>
            </div>

            <p className="mt-3 text-3xl font-bold text-amber-900">
              {overview.feedback.pending}
            </p>

            <p className="mt-1 text-sm text-amber-800">
              Pending feedback submissions
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between rounded-xl bg-zinc-50 p-4">
            <div className="flex items-center gap-2 text-zinc-600">
              <Wallet size={17} />
              <span className="text-sm">All submissions</span>
            </div>

            <span className="font-semibold text-zinc-900">
              {overview.feedback.total}
            </span>
          </div>

          <Link
            to="/admin/feedback"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Review feedback <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </div>
  );
}
