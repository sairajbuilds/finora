export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  isActive: boolean;
  createdAt: string;
}

export interface AdminUserDetails extends AdminUser {
  updatedAt: string;
}

export interface AdminUserActivity {
  transactions: number;
  habits: number;
  goals: number;
  feedback: number;
}

export interface AdminUserDetailsResponse {
  success: boolean;
  data: {
    user: AdminUserDetails;
    activity: AdminUserActivity;
  };
}

export interface AdminUserListResponse {
  success: boolean;
  count: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  data: AdminUser[];
}

export interface AdminUserStatusResponse {
  success: boolean;
  message: string;
  data: AdminUser;
}

export interface AdminOverview {
  users: {
    total: number;
    active: number;
    inactive: number;
  };
  totalTransactions: number;
  totalHabits: number;
  activeGoals: number;
  feedback: {
    total: number;
    pending: number;
  };
  analytics: {
  habitCompletionRate: number;
  savingsGoalCompletionRate: number;
  engagementRate: number;
  monthlyFinancialActivity: {
    transactionCount: number;
    income: number;
    expenses: number;
  };
};
}

export interface AdminOverviewResponse {
  success: boolean;
  data: AdminOverview;
}