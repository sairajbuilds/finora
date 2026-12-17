export interface HabitMetricRecord {
  _id: { toString(): string } | string;
  isActive: boolean;
}

export interface HabitCompletionRecord {
  habit: { toString(): string } | string;
  completedAt: Date;
}

/** Historical completion totals include every habit, including archived ones. */
export function countMonthlyCompletions(
  logs: HabitCompletionRecord[],
  monthStart: Date,
  nextMonthStart: Date
): number {
  return logs.filter(({ completedAt }) => {
    const date = new Date(completedAt);
    return date >= monthStart && date < nextMonthStart;
  }).length;
}

/** The admin completion-rate KPI uses only currently active habits. */
export function getActiveHabitIds(habits: HabitMetricRecord[]): Set<string> {
  return new Set(
    habits.filter((habit) => habit.isActive).map((habit) => habit._id.toString())
  );
}
