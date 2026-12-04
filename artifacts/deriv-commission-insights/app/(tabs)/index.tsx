import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { CommissionGrowthChart } from '@/components/CommissionGrowthChart';
import { ConnectPanel } from '@/components/ConnectPanel';
import {
  ActionButton,
  InlineMessage,
  LoadingBlock,
  PageHeader,
  Panel,
  PeriodPicker,
  Screen,
  StatusPill,
} from '@/components/ui';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/lib/auth';
import { useCurrencyDisplay } from '@/lib/currencyDisplay';
import { formatKes } from '@/lib/exchangeRates';
import {
  fetchMarkupStatistics,
  formatUsd,
  friendlyApiError,
  getCurrentMonthDateRange,
  getPreviousMonthDateRange,
  getTodayDateRange,
  DateRange,
} from '@/lib/deriv';

function Metric({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note?: string;
  tone?: keyof ReturnType<typeof useColors>["accents"];
}) {
  const colors = useColors();
  const accent = tone ? colors.accents[tone] : null;
  return (
    <View style={styles.metric}>
      <Text
        style={[
          styles.metricLabel,
          { color: accent?.foreground ?? colors.mutedForeground },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.metricValue,
          { color: accent?.foreground ?? colors.foreground },
        ]}
      >
        {value}
      </Text>
      {note ? (
        <Text
          style={[
            styles.metricNote,
            { color: accent?.foreground ?? colors.mutedForeground },
          ]}
        >
          {note}
        </Text>
      ) : null}
    </View>
  );
}

export default function OverviewScreen() {
  const colors = useColors();
  const { session, isReady } = useAuth();
  const {
    showKesConversions,
    exchangeRate,
    exchangeRateFetching,
    exchangeRateError,
    refreshExchangeRate,
    formatUsdAmount,
  } = useCurrencyDisplay();
  const [range, setRange] = useState<DateRange>(getCurrentMonthDateRange);
  const todayRange = getTodayDateRange();
  const previousMonthRange = getPreviousMonthDateRange();
  const todayLabel = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${todayRange.start}T00:00:00.000Z`));
  const previousMonthLabel = new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${previousMonthRange.start}T00:00:00.000Z`));
  const todayCommissionQuery = useQuery({
    queryKey: ['today-app-commission', session?.id, todayRange.start],
    queryFn: () => fetchMarkupStatistics(session!, todayRange),
    enabled: Boolean(session),
    retry: false,
    staleTime: 60_000,
  });
  const previousMonthCommissionQuery = useQuery({
    queryKey: [
      'previous-month-app-commission',
      session?.id,
      previousMonthRange.start,
      previousMonthRange.end,
    ],
    queryFn: () => fetchMarkupStatistics(session!, previousMonthRange),
    enabled: Boolean(session),
    retry: false,
    staleTime: 60_000,
  });
  const markupQuery = useQuery({
    queryKey: ['app-markup', session?.id, range.start, range.end],
    queryFn: () => fetchMarkupStatistics(session!, range),
    enabled: Boolean(session),
    retry: false,
    staleTime: 60_000,
  });

  const refresh = async () => {
    await Promise.all([
      todayCommissionQuery.refetch(),
      refreshExchangeRate(),
      previousMonthCommissionQuery.refetch(),
      markupQuery.refetch(),
    ]);
  };

  if (!isReady) {
    return (
      <Screen>
        <LoadingBlock label="Preparing your secure Deriv connection…" />
      </Screen>
    );
  }

  const markupError = markupQuery.error
    ? friendlyApiError(markupQuery.error)
    : null;
  const todayCommissionError = todayCommissionQuery.error
    ? friendlyApiError(todayCommissionQuery.error)
    : null;
  const previousMonthCommissionError = previousMonthCommissionQuery.error
    ? friendlyApiError(previousMonthCommissionQuery.error)
    : null;

  return (
    <Screen
      refreshing={
        todayCommissionQuery.isFetching ||
        exchangeRateFetching ||
        previousMonthCommissionQuery.isFetching ||
        markupQuery.isFetching
      }
      onRefresh={() => void refresh()}
    >
      <View style={styles.overviewHeader}>
        <View
          accessibilityLabel="Powered by DBOTPULSE.SITE"
          style={[
            styles.poweredBy,
            { backgroundColor: colors.secondary, borderColor: colors.border },
          ]}
        >
          <Feather name="zap" size={12} color={colors.primary} />
          <Text
            style={[styles.poweredByLabel, { color: colors.mutedForeground }]}
          >
            POWERED BY
          </Text>
          <View
            style={[styles.brandDivider, { backgroundColor: colors.border }]}
          />
          <Text style={[styles.brandName, { color: colors.primary }]}>
            DBOTPULSE.SITE
          </Text>
        </View>
        <PageHeader
          eyebrow="DERIV PARTNER INSIGHTS"
          title="Commission overview"
          trailing={
            <StatusPill
              label={session ? 'Connected' : 'Not connected'}
              tone={session ? 'good' : 'warning'}
            />
          }
        />
      </View>

      {!session ? (
        <ConnectPanel />
      ) : (
        <>
          <PeriodPicker value={range} onChange={setRange} />

          {markupError ? (
            <InlineMessage tone="error">{markupError}</InlineMessage>
          ) : null}
          {todayCommissionError ? (
            <InlineMessage tone="error">{todayCommissionError}</InlineMessage>
          ) : null}
          {previousMonthCommissionError ? (
            <InlineMessage tone="error">
              {previousMonthCommissionError}
            </InlineMessage>
          ) : null}

          {todayCommissionQuery.isLoading ? (
            <LoadingBlock label="Loading partner activity…" />
          ) : todayCommissionQuery.data ? (
            <Panel
              style={[
                styles.activitySummary,
                {
                  backgroundColor: colors.accents.mint.surface,
                  borderColor: colors.accents.mint.border,
                },
              ]}
            >
              <View style={styles.activitySummaryRow}>
                <Metric
                  label="Today’s commission"
                  value={formatUsd(
                    todayCommissionQuery.data.total_app_markup_usd,
                  )}
                  note={`${todayLabel} · registered app markup`}
                  tone="mint"
                />
                {showKesConversions ? (
                  <>
                    <View
                      style={[
                        styles.exchangeDivider,
                        { backgroundColor: colors.accents.mint.border },
                      ]}
                    />
                    <View style={styles.exchangeMetric}>
                      <Text
                        style={[
                          styles.metricLabel,
                          { color: colors.accents.mint.foreground },
                        ]}
                      >
                        Today in KSh
                      </Text>
                      <Text
                        style={[
                          styles.metricValue,
                          { color: colors.accents.mint.foreground },
                        ]}
                      >
                        {exchangeRate === undefined
                          ? exchangeRateFetching
                            ? 'Loading…'
                            : 'Unavailable'
                          : formatKes(
                              todayCommissionQuery.data.total_app_markup_usd *
                                exchangeRate,
                            )}
                      </Text>
                      <Text
                        style={[
                          styles.metricNote,
                          { color: colors.accents.mint.foreground },
                        ]}
                      >
                        {exchangeRate === undefined
                          ? exchangeRateError instanceof Error
                            ? exchangeRateError.message
                            : 'USD to KSh rate unavailable'
                          : `1 USD = ${formatKes(exchangeRate)}`}
                      </Text>
                    </View>
                  </>
                ) : null}
              </View>
            </Panel>
          ) : null}

          {session ? <CommissionGrowthChart session={session} /> : null}

          {previousMonthCommissionQuery.isLoading ? (
            <LoadingBlock label={`Loading ${previousMonthLabel} commission…`} />
          ) : previousMonthCommissionQuery.data ? (
            <Panel
              style={[
                styles.markupPanel,
                {
                  backgroundColor: colors.accents.gold.surface,
                  borderColor: colors.accents.gold.border,
                },
              ]}
            >
              <View style={styles.panelTitleCopy}>
                <Text
                  style={[
                    styles.panelEyebrow,
                    { color: colors.accents.gold.foreground },
                  ]}
                >
                  PREVIOUS MONTH
                </Text>
                <Text
                  style={[
                    styles.markupValue,
                    { color: colors.accents.gold.foreground },
                  ]}
                >
                  {formatUsd(
                    previousMonthCommissionQuery.data.total_app_markup_usd,
                  )}
                </Text>
                {showKesConversions ? (
                  <Text
                    style={[
                      styles.conversionValue,
                      { color: colors.accents.gold.foreground },
                    ]}
                  >
                    {exchangeRate === undefined
                      ? 'KSh rate unavailable'
                      : formatKes(
                          previousMonthCommissionQuery.data.total_app_markup_usd *
                            exchangeRate,
                        )}
                  </Text>
                ) : null}
                <Text
                  style={[styles.heroCaption, { color: colors.mutedForeground }]}
                >
                  {previousMonthLabel} · registered app markup
                </Text>
              </View>
            </Panel>
          ) : null}

          {markupQuery.isLoading ? (
            <LoadingBlock label="Loading registered-app markup…" />
          ) : markupQuery.data ? (
            <Panel
              style={[
                styles.markupPanel,
                {
                  backgroundColor: colors.accents.lavender.surface,
                  borderColor: colors.accents.lavender.border,
                },
              ]}
            >
              <View style={styles.markupHeading}>
                <View style={styles.panelTitleCopy}>
                  <Text
                    style={[
                      styles.panelEyebrow,
                      { color: colors.accents.lavender.foreground },
                    ]}
                  >
                    REGISTERED APPS
                  </Text>
                  <Text
                    style={[
                      styles.markupValue,
                      { color: colors.accents.lavender.foreground },
                    ]}
                  >
                    {formatUsd(markupQuery.data.total_app_markup_usd)}
                  </Text>
                  {showKesConversions ? (
                    <Text
                      style={[
                        styles.conversionValue,
                        { color: colors.accents.lavender.foreground },
                      ]}
                    >
                      {exchangeRate === undefined
                        ? 'KSh rate unavailable'
                        : formatKes(
                            markupQuery.data.total_app_markup_usd *
                              exchangeRate,
                          )}
                    </Text>
                  ) : null}
                  <Text
                    style={[
                      styles.heroCaption,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    Total app markup
                  </Text>
                </View>
                <View
                  style={[
                    styles.heroIcon,
                    { backgroundColor: colors.accents.coral.surface },
                  ]}
                >
                  <Text
                    style={[
                      styles.heroIconText,
                      { color: colors.accents.coral.foreground },
                    ]}
                  >
                    ↗
                  </Text>
                </View>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.twoMetrics}>
                <Metric
                  label="Trading volume"
                  value={formatUsdAmount(markupQuery.data.total_volume_usd)}
                />
                <Metric
                  label="Contracts"
                  value={String(markupQuery.data.total_contract_count)}
                />
              </View>
            </Panel>
          ) : null}

          <ActionButton
            label="Refresh reports"
            icon="refresh-cw"
            variant="secondary"
            onPress={() => void refresh()}
            busy={
              todayCommissionQuery.isFetching ||
              exchangeRateFetching ||
              previousMonthCommissionQuery.isFetching ||
              markupQuery.isFetching
            }
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  overviewHeader: { gap: 9 },
  poweredBy: {
    alignSelf: 'flex-start',
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 10,
  },
  poweredByLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 8,
    letterSpacing: 1,
  },
  brandDivider: { width: 1, height: 12 },
  brandName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 0.6,
  },
  activitySummary: { padding: 20 },
  activitySummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  exchangeDivider: { width: 1, alignSelf: 'stretch' },
  exchangeMetric: { flex: 1, gap: 5 },
  panelHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  panelTitleCopy: { gap: 4, flex: 1 },
  panelEyebrow: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 1.25,
  },
  heroValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 37,
    letterSpacing: -1.2,
    marginTop: 3,
  },
  heroCaption: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconText: { fontFamily: 'Inter_700Bold', fontSize: 23 },
  divider: { height: 1, width: '100%' },
  twoMetrics: { flexDirection: 'row', gap: 14 },
  metric: { flex: 1, gap: 5 },
  metricLabel: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  metricValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 19,
    letterSpacing: -0.3,
  },
  metricNote: { fontFamily: 'Inter_400Regular', fontSize: 10 },
  markupPanel: { padding: 20, gap: 16 },
  markupHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  markupValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 30,
    letterSpacing: -0.8,
    marginTop: 3,
  },
  conversionValue: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
