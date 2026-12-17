import test from "node:test";
import assert from "node:assert/strict";
import { getActiveHabitIds, countMonthlyCompletions } from "./habitMetrics.ts";

test("archiving a completed habit preserves this month's history but removes it from active habits", () => {
  const monthStart = new Date("2026-12-01T00:00:00.000Z");
  const nextMonthStart = new Date("2027-01-01T00:00:00.000Z");
  const habit = { _id: "habit-1", isActive: true, createdAt: new Date("2026-12-01"), frequency: "daily" as const };
  const logs = [{ habit: "habit-1", completedAt: new Date("2026-12-15T09:00:00.000Z") }];

  assert.equal(countMonthlyCompletions(logs, monthStart, nextMonthStart), 1);
  assert.equal(getActiveHabitIds([habit]).size, 1);

  const archivedHabit = { ...habit, isActive: false };
  assert.equal(countMonthlyCompletions(logs, monthStart, nextMonthStart), 1);
  const activeHabitIds = getActiveHabitIds([archivedHabit]);
  assert.equal(activeHabitIds.size, 0);
  assert.equal(logs.filter((log) => activeHabitIds.has(log.habit)).length, 0);
});

test("monthly completion totals use a half-open UTC month range", () => {
  const logs = [
    { habit: "a", completedAt: new Date("2026-11-30T23:59:59.999Z") },
    { habit: "a", completedAt: new Date("2026-12-01T00:00:00.000Z") },
    { habit: "b", completedAt: new Date("2026-12-31T23:59:59.999Z") },
    { habit: "b", completedAt: new Date("2027-01-01T00:00:00.000Z") },
  ];
  assert.equal(countMonthlyCompletions(logs, new Date("2026-12-01T00:00:00Z"), new Date("2027-01-01T00:00:00Z")), 2);
});
