export type GoalStatus = "active" | "completed" | "cancelled";

export interface SavingsGoal {
  _id: string;
  user: string;
  name: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  remainingAmount: number;
  progress: number;
  deadline?: string;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface GoalPayload {
  name: string;
  description?: string;
  targetAmount: number;
  deadline?: string;
}

export interface GoalPagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface GoalsListResponse {
  success: boolean;
  data: {
    goals: SavingsGoal[];
    pagination: GoalPagination;
  };
}

export interface GoalResponse {
  success: boolean;
  data: {
    goal: SavingsGoal;
    progress: number;
    remainingAmount: number;
  };
}

export interface Contribution {
  _id: string;
  user: string;
  goal: string;
  amount: number;
  note?: string;
  contributedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContributionPayload {
  amount: number;
  note?: string;
}

export interface ContributionsResponse {
  success: boolean;
  data: {
    contributions: Contribution[];
    pagination: GoalPagination;
  };
}