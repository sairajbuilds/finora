import type { HabitFrequency } from "../types/habits";

export function getHabitPeriodKey(
  date: Date,
  frequency: HabitFrequency
): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  if (frequency === "daily") {
    return `${year}-${month}-${day}`;
  }

  if (frequency === "monthly") {
    return `${year}-${month}`;
  }

  const monday = new Date(date);
  const weekday = monday.getUTCDay() || 7;

  monday.setUTCDate(monday.getUTCDate() - weekday + 1);

  const weekYear = monday.getUTCFullYear();
  const weekMonth = String(monday.getUTCMonth() + 1).padStart(2, "0");
  const weekDay = String(monday.getUTCDate()).padStart(2, "0");

  return `${weekYear}-${weekMonth}-${weekDay}`;
}

export function getFrequencyLabel(frequency: HabitFrequency): string {
  const labels: Record<HabitFrequency, string> = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
  };

  return labels[frequency];
}