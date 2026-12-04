import { useQuery } from "@tanstack/react-query";
import {
  DateRange,
  DerivSession,
  fetchMarkupStatistics,
  getCurrentMonthDateRange,
  getPreviousMonthDateRange,
} from "@/lib/deriv";
import { getComparablePreviousMonthRange } from "@/lib/performance";

export function useAppPerformance(session: DerivSession | null) {
  const currentRange = getCurrentMonthDateRange();
  const previousRange = getPreviousMonthDateRange();
  const currentMonthStart = new Date(`${currentRange.start}T00:00:00.000Z`);
  const currentMonthEnd = new Date(`${currentRange.end}T00:00:00.000Z`);
  const daysElapsed = currentMonthEnd.getUTCDate();
  const daysInMonth = new Date(
    Date.UTC(
      currentMonthStart.getUTCFullYear(),
      currentMonthStart.getUTCMonth() + 1,
      0,
    ),
  ).getUTCDate();
  const comparablePreviousMonth = getComparablePreviousMonthRange(
    previousRange,
    daysElapsed,
  );
  const query = useQuery({
    queryKey: [
      "app-performance-forecast",
      session?.id,
      currentRange.start,
      currentRange.end,
      previousRange.start,
      previousRange.end,
      comparablePreviousMonth.range.start,
      comparablePreviousMonth.range.end,
    ],
    queryFn: async () => {
      const [current, previous, previousComparable] = await Promise.all([
        fetchMarkupStatistics(session!, currentRange),
        fetchMarkupStatistics(session!, previousRange),
        fetchMarkupStatistics(session!, comparablePreviousMonth.range),
      ]);
      return { current, previous, previousComparable };
    },
    enabled: Boolean(session),
    retry: false,
    staleTime: 60_000,
  });

  return {
    currentRange,
    previousRange,
    comparablePreviousMonth,
    daysElapsed,
    daysInMonth,
    query,
  };
}

export function getMonthLabel(range: DateRange): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${range.start}T00:00:00.000Z`));
}
