import { AppMarkup, DateRange, MarkupStatistics } from "@/lib/deriv";

export interface AppForecast {
  appId: string;
  appName: string;
  currentMonth: number;
  previousMonth: number;
  previousComparable: number;
  projection: number | null;
  momentumPercent: number | null;
}

interface AppPeriodData {
  current?: AppMarkup;
  previous?: AppMarkup;
  comparable?: AppMarkup;
}

export interface CommissionPerformance {
  currentMonthTotal: number;
  previousMonthTotal: number;
  previousComparableTotal: number;
  projectedCommission: number | null;
  currentDailyAverage: number | null;
  previousComparableDailyAverage: number | null;
  momentumPercent: number | null;
  forecastChangePercent: number | null;
  progressVsPreviousPercent: number | null;
}

export function getComparablePreviousMonthRange(
  previousMonthRange: DateRange,
  daysElapsed: number,
): { range: DateRange; days: number } {
  const monthStart = new Date(
    `${previousMonthRange.start}T00:00:00.000Z`,
  );
  const year = monthStart.getUTCFullYear();
  const month = monthStart.getUTCMonth();
  const daysInPreviousMonth = new Date(
    Date.UTC(year, month + 1, 0),
  ).getUTCDate();
  const days = Math.min(Math.max(Math.floor(daysElapsed), 1), daysInPreviousMonth);
  const end = new Date(Date.UTC(year, month, days)).toISOString().slice(0, 10);

  return {
    range: { start: previousMonthRange.start, end },
    days,
  };
}

export function calculateCommissionPerformance(
  current: MarkupStatistics,
  previous: MarkupStatistics,
  previousComparable: MarkupStatistics,
  daysElapsed: number,
  daysInMonth: number,
  comparableDays: number,
): CommissionPerformance {
  const currentMonthTotal = current.total_app_markup_usd;
  const previousMonthTotal = previous.total_app_markup_usd;
  const previousComparableTotal = previousComparable.total_app_markup_usd;
  const currentDailyAverage = averagePerDay(currentMonthTotal, daysElapsed);
  const previousComparableDailyAverage = averagePerDay(
    previousComparableTotal,
    comparableDays,
  );
  const projectedCommission =
    currentDailyAverage === null || daysInMonth <= 0
      ? null
      : currentDailyAverage * daysInMonth;

  return {
    currentMonthTotal,
    previousMonthTotal,
    previousComparableTotal,
    projectedCommission,
    currentDailyAverage,
    previousComparableDailyAverage,
    momentumPercent:
      currentDailyAverage === null || previousComparableDailyAverage === null
        ? null
        : percentChange(currentDailyAverage, previousComparableDailyAverage),
    forecastChangePercent:
      projectedCommission === null
        ? null
        : percentChange(projectedCommission, previousMonthTotal),
    progressVsPreviousPercent:
      Number.isFinite(currentMonthTotal) &&
      Number.isFinite(previousMonthTotal) &&
      previousMonthTotal > 0
        ? (currentMonthTotal / previousMonthTotal) * 100
        : null,
  };
}

export function buildAppForecasts(
  current: AppMarkup[],
  previous: AppMarkup[],
  previousComparable: AppMarkup[],
  daysElapsed: number,
  daysInMonth: number,
  comparableDays: number,
): AppForecast[] {
  const apps = new Map<string, AppPeriodData>();

  for (const app of previous) {
    apps.set(app.app_id, { previous: app });
  }
  for (const app of previousComparable) {
    const periodData = apps.get(app.app_id);
    apps.set(app.app_id, { ...periodData, comparable: app });
  }
  for (const app of current) {
    const periodData = apps.get(app.app_id);
    apps.set(app.app_id, { ...periodData, current: app });
  }

  return Array.from(apps, ([appId, periodData]) => {
    const currentMonth = periodData.current?.app_markup_usd ?? 0;
    const previousMonth = periodData.previous?.app_markup_usd ?? 0;
    const previousComparableAmount =
      periodData.comparable?.app_markup_usd ?? 0;
    const currentDailyAverage = averagePerDay(currentMonth, daysElapsed);
    const previousComparableDailyAverage = averagePerDay(
      previousComparableAmount,
      comparableDays,
    );

    return {
      appId,
      appName:
        periodData.current?.app_name?.trim() ||
        periodData.previous?.app_name?.trim() ||
        periodData.comparable?.app_name?.trim() ||
        "Deriv app",
      currentMonth,
      previousMonth,
      previousComparable: previousComparableAmount,
      projection:
        currentDailyAverage === null || daysInMonth <= 0
          ? null
          : currentDailyAverage * daysInMonth,
      momentumPercent:
        currentDailyAverage === null || previousComparableDailyAverage === null
          ? null
          : percentChange(currentDailyAverage, previousComparableDailyAverage),
    };
  }).sort((left, right) => (right.projection ?? 0) - (left.projection ?? 0));
}

function averagePerDay(amount: number, days: number): number | null {
  if (!Number.isFinite(amount) || !Number.isFinite(days) || days <= 0) {
    return null;
  }
  return amount / days;
}

function percentChange(value: number, baseline: number): number | null {
  if (
    !Number.isFinite(value) ||
    !Number.isFinite(baseline) ||
    baseline <= 0
  ) {
    return null;
  }
  return ((value - baseline) / baseline) * 100;
}
