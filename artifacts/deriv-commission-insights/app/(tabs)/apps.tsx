import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  ActionButton,
  InlineMessage,
  LoadingBlock,
  PageHeader,
  Panel,
  Screen,
  SectionTitle,
  StatusPill,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/lib/auth";
import { useCurrencyDisplay } from "@/lib/currencyDisplay";
import { formatKes } from "@/lib/exchangeRates";
import {
  DateRange,
  fetchMarkupStatistics,
  formatUsd,
  friendlyApiError,
  getCurrentMonthDateRange,
  getPreviousMonthDateRange,
} from "@/lib/deriv";
import {
  AppForecast,
  buildAppForecasts,
  calculateCommissionPerformance,
  getComparablePreviousMonthRange,
} from "@/lib/performance";

function getMonthLabel(range: DateRange): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${range.start}T00:00:00.000Z`));
}

function ForecastMetric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.metric}>
      <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <Text style={[styles.metricValue, { color: colors.foreground }]}>
        {value}
      </Text>
      <Text style={[styles.metricNote, { color: colors.mutedForeground }]}>
        {note}
      </Text>
    </View>
  );
}

export default function AppsScreen() {
  const colors = useColors();
  const { session, isReady } = useAuth();
  const { showKesConversions, exchangeRate, formatUsdAmount } =
    useCurrencyDisplay();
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
  const currentMonthLabel = getMonthLabel(currentRange);
  const previousMonthLabel = getMonthLabel(previousRange);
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

  if (!isReady) {
    return (
      <Screen>
        <LoadingBlock label="Preparing your Deriv connection…" />
      </Screen>
    );
  }

  const performance = query.data
    ? calculateCommissionPerformance(
        query.data.current,
        query.data.previous,
        query.data.previousComparable,
        daysElapsed,
        daysInMonth,
        comparablePreviousMonth.days,
      )
    : null;
  const forecast = performance?.projectedCommission ?? null;
  const forecastChange = performance?.forecastChangePercent ?? null;
  const progressVsPrevious =
    performance?.progressVsPreviousPercent ?? null;
  const appForecasts = query.data
    ? buildAppForecasts(
        query.data.current.breakdown,
        query.data.previous.breakdown,
        query.data.previousComparable.breakdown,
        daysElapsed,
        daysInMonth,
        comparablePreviousMonth.days,
      )
    : [];
  const appAccents = Object.values(colors.accents);
  const refresh = () => void query.refetch();

  return (
    <Screen refreshing={query.isFetching} onRefresh={refresh}>
      <PageHeader
        eyebrow="APP PERFORMANCE"
        title="Commission forecast"
        trailing={
          <StatusPill
            label={session ? "Live forecast" : "Connect"}
            tone={session ? "good" : "warning"}
          />
        }
      />

      {!session ? (
        <Panel style={styles.emptyPanel}>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            Connect to view your forecast
          </Text>
          <ActionButton
            label="Go to Overview"
            icon="arrow-up-right"
            variant="secondary"
            onPress={() => router.replace("/(tabs)")}
          />
        </Panel>
      ) : query.isLoading ? (
        <LoadingBlock label="Loading commission performance…" />
      ) : query.error ? (
        <InlineMessage tone="error">
          {friendlyApiError(query.error)}
        </InlineMessage>
      ) : performance && forecast !== null ? (
        <>
          <Panel
            style={[
              styles.forecastPanel,
              {
                backgroundColor: colors.accents.sky.surface,
                borderColor: colors.accents.sky.border,
              },
            ]}
          >
            <View style={styles.forecastHeader}>
              <View style={styles.forecastCopy}>
                <Text
                  style={[
                    styles.eyebrow,
                    { color: colors.accents.sky.foreground },
                  ]}
                >
                  PROJECTED COMMISSION
                </Text>
                <Text
                  style={[
                    styles.forecastValue,
                    { color: colors.accents.sky.foreground },
                  ]}
                >
                  {formatUsd(forecast)}
                </Text>
                {showKesConversions ? (
                  <Text
                    style={[
                      styles.forecastConversion,
                      { color: colors.accents.sky.foreground },
                    ]}
                  >
                    {exchangeRate === undefined
                      ? "KSh rate unavailable"
                      : formatKes(forecast * exchangeRate)}
                  </Text>
                ) : null}
                <Text
                  style={[
                    styles.forecastPeriod,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {currentMonthLabel}
                </Text>
              </View>
              <View
                style={[
                  styles.forecastIcon,
                  { backgroundColor: colors.accents.gold.surface },
                ]}
              >
                <Feather
                  name="trending-up"
                  size={22}
                  color={colors.accents.gold.foreground}
                />
              </View>
            </View>
            <StatusPill
              label={
                forecastChange === null
                  ? "No previous-month baseline"
                  : `${forecastChange >= 0 ? "+" : ""}${forecastChange.toFixed(1)}% vs last month`
              }
              tone={
                forecastChange === null
                  ? "neutral"
                  : forecastChange >= 0
                    ? "good"
                    : "warning"
              }
              dot={false}
            />
            <Text
              style={[styles.forecastNote, { color: colors.mutedForeground }]}
            >
              Estimated from {formatUsd(performance.currentDailyAverage)} per
              day
              {showKesConversions
                ? exchangeRate === undefined
                  ? " (KSh rate unavailable)"
                  : performance.currentDailyAverage === null
                    ? " (KSh unavailable)"
                  : ` (${formatKes(performance.currentDailyAverage * exchangeRate)} per day)`
                : ""}
              ; actual results may vary.
            </Text>
          </Panel>

          <Panel
            style={[
              styles.momentumPanel,
              {
                backgroundColor: colors.accents.coral.surface,
                borderColor: colors.accents.coral.border,
              },
            ]}
          >
            <View style={styles.momentumHeading}>
              <View style={styles.forecastCopy}>
                <Text
                  style={[
                    styles.eyebrow,
                    { color: colors.accents.coral.foreground },
                  ]}
                >
                  PERFORMANCE ENGINE
                </Text>
                <Text
                  style={[
                    styles.momentumTitle,
                    { color: colors.foreground },
                  ]}
                >
                  Same-period trend
                </Text>
              </View>
              <StatusPill
                label={
                  performance.momentumPercent === null
                    ? "No previous activity"
                    : `${performance.momentumPercent >= 0 ? "+" : ""}${performance.momentumPercent.toFixed(1)}% daily pace`
                }
                tone={
                  performance.momentumPercent === null
                    ? "neutral"
                    : performance.momentumPercent >= 0
                      ? "good"
                      : "warning"
                }
                dot={false}
              />
            </View>
            <View style={styles.momentumMetrics}>
              <ForecastMetric
                label={`${currentMonthLabel} to date`}
                value={formatUsdAmount(performance.currentMonthTotal)}
                note={`${formatUsdAmount(performance.currentDailyAverage)} daily average`}
              />
              <ForecastMetric
                label={`${previousMonthLabel} · first ${comparablePreviousMonth.days} days`}
                value={formatUsdAmount(performance.previousComparableTotal)}
                note={`${formatUsdAmount(performance.previousComparableDailyAverage)} daily average`}
              />
            </View>
          </Panel>

          <Panel style={styles.periodPanel}>
            <ForecastMetric
              label="Earned this month"
              value={formatUsdAmount(performance.currentMonthTotal)}
              note={`${daysElapsed} of ${daysInMonth} days`}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ForecastMetric
              label={`${previousMonthLabel} total`}
              value={formatUsdAmount(performance.previousMonthTotal)}
              note="Completed month"
            />
            {progressVsPrevious !== null ? (
              <View style={styles.progressSection}>
                <View style={styles.progressHeading}>
                  <Text
                    style={[
                      styles.metricLabel,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    CURRENT MONTH VS LAST MONTH
                  </Text>
                  <Text
                    style={[
                      styles.progressValue,
                      { color: colors.foreground },
                    ]}
                  >
                    {progressVsPrevious.toFixed(1)}%
                  </Text>
                </View>
                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: colors.muted },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min(Math.max(progressVsPrevious, 0), 100)}%`,
                        backgroundColor: colors.primary,
                      },
                    ]}
                  />
                </View>
              </View>
            ) : null}
          </Panel>

          <View style={styles.sectionIntro}>
            <SectionTitle
              title="App projections"
              detail="Based on this month’s pace"
            />
          </View>
          {appForecasts.length > 0 ? (
            appForecasts.map((app, index) => {
              const accent = appAccents[index % appAccents.length];
              return (
                <Panel
                  key={app.appId}
                  style={[
                    styles.appPanel,
                    {
                      backgroundColor: accent.surface,
                      borderColor: accent.border,
                    },
                  ]}
                >
                  <View style={styles.appHeader}>
                    <View style={styles.appIdentity}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.appName,
                          { color: colors.foreground },
                        ]}
                      >
                        {app.appName}
                      </Text>
                      <Text
                        style={[
                          styles.appId,
                          { color: colors.mutedForeground },
                        ]}
                      >
                        App ID {app.appId}
                      </Text>
                    </View>
                    <View style={styles.appProjection}>
                      <Text
                        style={[
                          styles.appProjectionLabel,
                          { color: colors.mutedForeground },
                        ]}
                      >
                        FORECAST
                      </Text>
                      <Text
                        style={[
                          styles.appProjectionValue,
                          { color: accent.foreground },
                        ]}
                      >
                        {formatUsdAmount(app.projection)}
                      </Text>
                    </View>
                  </View>
                  <StatusPill
                    label={
                      app.momentumPercent === null
                        ? "No same-period baseline"
                        : `${app.momentumPercent >= 0 ? "+" : ""}${app.momentumPercent.toFixed(1)}% vs same days`
                    }
                    tone={
                      app.momentumPercent === null
                        ? "neutral"
                        : app.momentumPercent >= 0
                          ? "good"
                          : "warning"
                    }
                    dot={false}
                  />
                  <View
                    style={[
                      styles.divider,
                      { backgroundColor: colors.border },
                    ]}
                  />
                  <View style={styles.appMetrics}>
                    <ForecastMetric
                      label="This month"
                      value={formatUsdAmount(app.currentMonth)}
                      note={`${formatUsdAmount(app.previousComparable)} same days last month`}
                    />
                    <ForecastMetric
                      label="Last month"
                      value={formatUsdAmount(app.previousMonth)}
                      note="Completed month"
                    />
                  </View>
                </Panel>
              );
            })
          ) : (
            <Panel style={styles.emptyPanel}>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                No app commission yet this month
              </Text>
            </Panel>
          )}
        </>
      ) : query.data ? (
        <InlineMessage tone="error">
          Could not calculate the commission forecast from Deriv’s report.
        </InlineMessage>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  forecastPanel: { gap: 14 },
  forecastHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  forecastCopy: { flex: 1, gap: 4 },
  eyebrow: { fontFamily: "Inter_700Bold", fontSize: 10, letterSpacing: 1 },
  forecastValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1,
  },
  forecastConversion: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    marginTop: 2,
  },
  forecastPeriod: { fontFamily: "Inter_400Regular", fontSize: 12 },
  forecastIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  forecastNote: { fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 16 },
  momentumPanel: { gap: 14 },
  momentumHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  momentumTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  momentumMetrics: { flexDirection: "row", gap: 14 },
  periodPanel: { gap: 14 },
  metric: { flex: 1, gap: 4 },
  metricLabel: { fontFamily: "Inter_600SemiBold", fontSize: 10 },
  metricValue: { fontFamily: "Inter_700Bold", fontSize: 19 },
  metricNote: { fontFamily: "Inter_400Regular", fontSize: 10, lineHeight: 14 },
  divider: { height: 1, width: "100%" },
  progressSection: { gap: 9, paddingTop: 2 },
  progressHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  progressValue: { fontFamily: "Inter_700Bold", fontSize: 12 },
  progressTrack: { height: 8, borderRadius: 99, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 99 },
  sectionIntro: { marginTop: 2 },
  appPanel: { gap: 12 },
  appHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  appIdentity: { flex: 1, gap: 4, minWidth: 0 },
  appName: { fontFamily: "Inter_700Bold", fontSize: 15 },
  appId: { fontFamily: "Inter_400Regular", fontSize: 10 },
  appProjection: { alignItems: "flex-end", gap: 3 },
  appProjectionLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 9,
    letterSpacing: 0.8,
  },
  appProjectionValue: { fontFamily: "Inter_700Bold", fontSize: 15 },
  appMetrics: { flexDirection: "row", gap: 14 },
  emptyPanel: { gap: 14 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 15 },
});
