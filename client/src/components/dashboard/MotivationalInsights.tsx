import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Lightbulb,
  Target,
  TrendingUp,
} from "lucide-react";

import type {
  CashflowItem,
  DashboardOverview,
  GoalProgress,
  HabitProgress,
} from "../../types/dashboard";

interface Props {
  overview: DashboardOverview | null;
  cashflow: CashflowItem[];
  habits: HabitProgress[];
  goals: GoalProgress[];
}

interface Insight {
  title: string;
  message: string;
  icon: typeof Lightbulb;
  style: string;
}

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatCurrency(amount: number): string {
  return currency.format(Math.abs(amount));
}

function getInsights({
  overview,
  cashflow,
  habits,
  goals,
}: Props): Insight[] {
  const insights: Insight[] = [];

  // Overall savings performance across recorded transactions.
  if (overview && overview.income > 0) {
    if (overview.savings > 0) {
      insights.push({
        title: "You're building your savings",
        message: `You've retained ${formatCurrency(
          overview.savings
        )} across your recorded transactions, with an overall savings rate of ${overview.savingsRate.toFixed(
          1
        )}%. Keep that habit going.`,
        icon: TrendingUp,
        style: "bg-emerald-50 text-emerald-700",
      });
    } else if (overview.savings < 0) {
      insights.push({
        title: "Take another look at your spending",
        message: `Your recorded expenses exceed your recorded income by ${formatCurrency(
          overview.savings
        )}. Reviewing your spending categories could help you find room to save.`,
        icon: ArrowDownRight,
        style: "bg-orange-50 text-orange-700",
      });
    }
  }

  // Most recent month with recorded financial activity.
  if (cashflow.length > 0) {
    const latest = cashflow[cashflow.length - 1];
    const netSavings = latest.income - latest.expenses;

    const monthLabel = new Date(
      `${latest.month}-01T00:00:00`
    ).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

    if (netSavings > 0) {
      insights.push({
        title: "A positive month for your finances",
        message: `In ${monthLabel}, your recorded income exceeded your expenses by ${formatCurrency(
          netSavings
        )}.`,
        icon: ArrowUpRight,
        style: "bg-blue-50 text-blue-700",
      });
    } else if (netSavings < 0) {
      insights.push({
        title: "Your expenses were higher this month",
        message: `In ${monthLabel}, expenses exceeded income by ${formatCurrency(
          netSavings
        )}. A quick review of your spending may help next month.`,
        icon: ArrowDownRight,
        style: "bg-orange-50 text-orange-700",
      });
    }
  }

  // Habit activity.
  const completedHabits = habits.reduce(
    (total, habit) => total + habit.completedThisMonth,
    0
  );

  if (completedHabits > 0) {
    insights.push({
      title: "Small actions are adding up",
      message: `You've recorded ${completedHabits} financial habit ${
        completedHabits === 1 ? "completion" : "completions"
      } this month. Consistency is what turns good intentions into lasting habits.`,
      icon: Activity,
      style: "bg-violet-50 text-violet-700",
    });
  } else if (habits.length > 0) {
    insights.push({
      title: "Start with one small action",
      message:
        "You have financial habits set up. Complete one today to get your momentum started.",
      icon: Activity,
      style: "bg-violet-50 text-violet-700",
    });
  }

  // Most progressed active savings goal.
  if (goals.length > 0) {
    const leadingGoal = [...goals].sort(
      (a, b) => b.progress - a.progress
    )[0];

    if (leadingGoal.progress >= 100) {
      insights.push({
        title: "You've reached a savings target!",
        message: `Your "${leadingGoal.name}" goal has reached its target. Take a moment to celebrate that progress.`,
        icon: Target,
        style: "bg-emerald-50 text-emerald-700",
      });
    } else if (leadingGoal.progress > 0) {
      insights.push({
        title: "You're making progress towards a goal",
        message: `"${leadingGoal.name}" is ${leadingGoal.progress.toFixed(
          0
        )}% complete. Just ${formatCurrency(
          leadingGoal.remainingAmount
        )} to go.`,
        icon: Target,
        style: "bg-blue-50 text-blue-700",
      });
    }
  }

  return insights.slice(0, 3);
}

export default function MotivationalInsights(props: Props) {
  const insights = getInsights(props);

  return (
    <section className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <Lightbulb size={18} className="text-amber-500" />
          <h2 className="text-sm font-semibold text-zinc-700">
            Your financial insights
          </h2>
        </div>
        <p className="mt-1 text-sm text-zinc-500">
          A little perspective on the progress you're making.
        </p>
      </div>

      {insights.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-5">
          <p className="text-sm font-semibold text-zinc-800">
            Your journey starts with one step.
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Record a transaction, complete a financial habit, or create a
            savings goal. Your insights will appear as you build your
            financial history.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {insights.map((insight) => {
            const Icon = insight.icon;

            return (
              <article
                key={insight.title}
                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
              >
                <div
                  className={`mb-4 inline-flex rounded-xl p-3 ${insight.style}`}
                >
                  <Icon size={20} />
                </div>

                <h3 className="text-sm font-semibold text-zinc-900">
                  {insight.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-500">
                  {insight.message}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
