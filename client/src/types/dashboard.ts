
export interface DashboardOverview {
  income: number;
  expenses: number;
  savings: number;
  savingsRate: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  activeHabits: number;
  activeGoals: number;
}

export interface CashflowItem {
  month: string; // YYYY-MM
  income: number;
  expenses: number;
  savings: number;
}

export interface RecentTransaction {
  _id: string;
  type: "income" | "expense";
  title: string;
  amount: number;
  category: string;
  description?: string;
  date: string;
}

export interface HabitProgress {
  id: string;
  name: string;
  frequency: string;
  completedThisMonth: number;
  lastCompletedAt: string | null;
}

export interface GoalProgress {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  remainingAmount: number;
  progress: number;
  deadline: string | null;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}
