export type HabitFrequency = "daily" | "weekly" | "monthly";

export interface Habit {
  _id: string;
  user: string;
  name: string;
  description?: string;
  frequency: HabitFrequency;
  targetAmount?: number;
  reminderTime?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HabitPayload {
  name: string;
  description?: string;
  frequency: HabitFrequency;
  targetAmount?: number;
  reminderTime?: string | null;
}

export interface HabitPagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface HabitListResponse {
  success: boolean;
  data: {
    habits: Habit[];
    pagination: HabitPagination;
  };
}

export interface HabitStat {
  habitId: string;
  name: string;
  frequency: HabitFrequency;
  totalCompletions: number;
  currentStreak: number;
}

export interface HabitSummary {
  totalActiveHabits: number;
  totalCompletions: number;
  completedThisMonth: number;
  habits: HabitStat[];
}

export interface HabitSummaryResponse {
  success: boolean;
  data: HabitSummary;
}

export interface HabitLog {
  _id: string;
  user: string;
  habit: string;
  completedAt: string;
  periodKey: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HabitHistoryResponse {
  success: boolean;
  data: {
    habit: Habit;
    logs: HabitLog[];
    stats: {
      totalCompletions: number;
      currentStreak: number;
    };
  };
}