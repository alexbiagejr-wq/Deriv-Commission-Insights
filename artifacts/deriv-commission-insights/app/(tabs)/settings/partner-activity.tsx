import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  InlineMessage,
  LoadingBlock,
  PageHeader,
  Panel,
  PeriodPicker,
  Screen,
  StatusPill,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/lib/auth";
import {
  fetchPartnerOverview,
  friendlyApiError,
  getCurrentMonthDateRange,
  DateRange,
} from "@/lib/deriv";

export default function PartnerActivityScreen() {
  const colors = useColors();
  const { session } = useAuth();
  const [range, setRange] = useState<DateRange>(getCurrentMonthDateRange);
  const query = useQuery({
    queryKey: ["partner-overview", session?.id, range.start, range.end],
    queryFn: () => fetchPartnerOverview(session!, range),
    enabled: Boolean(session),
    retry: false,
    staleTime: 60_000,
  });

  return (
    <Screen
      refreshing={query.isFetching}
      onRefresh={() => void query.refetch()}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to Settings"
        onPress={() => router.replace("/(tabs)/settings")}
        style={({ pressed }) => [
          styles.backLink,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Feather name="arrow-left" size={16} color={colors.primary} />
        <Text style={[styles.backLinkText, { color: colors.primary }]}>
          Back to Settings
        </Text>
      </Pressable>

      <PageHeader
        eyebrow="PARTNER REPORTS"
        title="Partner activity"
        trailing={
          <StatusPill
            label={session ? "Live report" : "Connect"}
            tone={session ? "good" : "warning"}
          />
        }
      />

      <PeriodPicker value={range} onChange={setRange} />

      {!session ? (
        <Panel style={styles.emptyPanel}>
          <View style={[styles.iconBox, { backgroundColor: colors.secondary }]}>
            <Feather name="users" size={21} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            Connect to see partner activity
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(tabs)/settings")}
            style={[styles.linkButton, { backgroundColor: colors.secondary }]}
          >
            <Text style={[styles.linkText, { color: colors.secondaryForeground }]}>
              Open settings
            </Text>
            <Feather
              name="arrow-right"
              size={15}
              color={colors.secondaryForeground}
            />
          </Pressable>
        </Panel>
      ) : query.isLoading ? (
        <LoadingBlock label="Loading partner activity…" />
      ) : query.error ? (
        <InlineMessage tone="error">
          {friendlyApiError(query.error)}
        </InlineMessage>
      ) : query.data ? (
        <Panel style={styles.activityPanel}>
          <View style={styles.twoMetrics}>
            <Metric
              label="New sign-ups"
              value={String(query.data.signups.total)}
              colors={colors}
              tone="mint"
            />
            <Metric
              label="Active traders"
              value={String(query.data.activity.active_traders)}
              colors={colors}
              tone="sky"
            />
          </View>
          <View style={styles.twoMetrics}>
            <Metric
              label="Real accounts"
              value={String(query.data.signups.real_accounts)}
              colors={colors}
              tone="gold"
            />
            <Metric
              label="First deposits"
              value={String(query.data.signups.first_time_depositors)}
              colors={colors}
              tone="coral"
            />
          </View>
          <View style={styles.twoMetrics}>
            <Metric
              label="First-time traders"
              value={String(query.data.signups.first_time_traders)}
              colors={colors}
              tone="lavender"
            />
            <Metric
              label="Active sub-partners"
              value={String(query.data.master_partner.active_subpartners)}
              colors={colors}
              tone="mint"
            />
          </View>
        </Panel>
      ) : null}

    </Screen>
  );
}

function Metric({
  label,
  value,
  colors,
  tone,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
  tone: keyof ReturnType<typeof useColors>["accents"];
}) {
  const accent = colors.accents[tone];
  return (
    <View
      style={[
        styles.metric,
        { backgroundColor: accent.surface, borderColor: accent.border },
      ]}
    >
      <Text style={[styles.metricLabel, { color: accent.foreground }]}>
        {label}
      </Text>
      <Text style={[styles.metricValue, { color: accent.foreground }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backLink: {
    alignSelf: "flex-start",
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  backLinkText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  activityPanel: { gap: 12 },
  twoMetrics: { flexDirection: "row", gap: 12 },
  metric: {
    flex: 1,
    gap: 5,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },
  metricLabel: { fontFamily: "Inter_500Medium", fontSize: 11 },
  metricValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 19,
    letterSpacing: -0.3,
  },
  emptyPanel: { alignItems: "flex-start", gap: 12, padding: 20 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  linkButton: {
    alignSelf: "stretch",
    minHeight: 44,
    borderRadius: 13,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  linkText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
});
