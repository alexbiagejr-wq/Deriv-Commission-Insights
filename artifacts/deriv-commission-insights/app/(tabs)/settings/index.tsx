import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import {
  ActionButton,
  InlineMessage,
  PageHeader,
  Panel,
  StatusPill,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/lib/auth";
import { useCurrencyDisplay } from "@/lib/currencyDisplay";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isReady, session, settings, disconnect } = useAuth();
  const {
    showKesConversions,
    preferenceReady,
    preferenceError,
    setShowKesConversions,
  } = useCurrencyDisplay();
  const [message, setMessage] = useState<{
    text: string;
    tone: "success" | "error";
  } | null>(null);

  const handleDisconnect = async () => {
    setMessage(null);
    try {
      await disconnect();
      setMessage({ text: "API token disconnected.", tone: "success" });
    } catch (error) {
      setMessage({
        text:
          error instanceof Error ? error.message : "Could not disconnect.",
        tone: "error",
      });
    }
  };

  const handleCurrencyPreference = async (show: boolean) => {
    setMessage(null);
    try {
      await setShowKesConversions(show);
    } catch (error) {
      setMessage({
        text:
          error instanceof Error
            ? error.message
            : "Could not save currency preference.",
        tone: "error",
      });
    }
  };

  if (!isReady) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop:
            (insets.top || 0) + (typeof window !== "undefined" ? 67 : 8),
          paddingBottom:
            (insets.bottom || 0) + (typeof window !== "undefined" ? 138 : 100),
        },
      ]}
      bottomOffset={20}
      keyboardShouldPersistTaps="handled"
    >
      <PageHeader
        eyebrow="PREFERENCES"
        title="Settings"
        trailing={
          <StatusPill
            label={session ? "Account linked" : "No account"}
            tone={session ? "good" : "neutral"}
          />
        }
      />

      <Panel style={styles.reportsPanel}>
        <Text style={[styles.reportsHeading, { color: colors.mutedForeground }]}>
          REPORTS
        </Text>
        <SettingsLink
          title="Partner activity"
          icon="users"
          colors={colors}
          onPress={() => router.push("/(tabs)/settings/partner-activity")}
        />
        <SettingsLink
          title="Registered apps"
          icon="globe"
          colors={colors}
          onPress={() => router.push("/(tabs)/settings/registered-apps")}
        />
      </Panel>

      <Panel style={styles.currencyPanel}>
        <View style={styles.currencyPreferenceRow}>
          <View style={styles.currencyPreferenceCopy}>
            <Text style={[styles.panelTitle, { color: colors.foreground }]}>
              Show KSh conversions
            </Text>
            <Text
              style={[
                styles.currencyPreferenceNote,
                { color: colors.mutedForeground },
              ]}
            >
              Display KSh beside USD amounts.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Show KSh conversions"
            accessibilityRole="switch"
            value={showKesConversions}
            onValueChange={(show) => void handleCurrencyPreference(show)}
            disabled={!preferenceReady}
            trackColor={{
              false: colors.borderShade,
              true: colors.primary,
            }}
            thumbColor={colors.primaryForeground}
          />
        </View>
        {preferenceError ? (
          <InlineMessage tone="error">{preferenceError}</InlineMessage>
        ) : null}
      </Panel>

      <View style={styles.appDetails}>
        <View style={styles.appDetail}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
            APP ID
          </Text>
          <Text
            selectable
            style={[styles.appDetailValue, { color: colors.foreground }]}
          >
            {settings.appId}
          </Text>
        </View>
      </View>

      {message ? (
        <InlineMessage tone={message.tone}>{message.text}</InlineMessage>
      ) : null}

      <Panel style={styles.connectionPanel}>
        <View style={styles.connectionTitleRow}>
          <View style={styles.connectionText}>
            <Text style={[styles.panelTitle, { color: colors.foreground }]}>
              Deriv account
            </Text>
          </View>
          {session ? (
            <Feather
              name="check-circle"
              size={21}
              color={colors.accents.mint.foreground}
            />
          ) : (
            <Feather name="shield" size={21} color={colors.mutedForeground} />
          )}
        </View>
        {session ? (
          <>
            <InlineMessage tone="success">
              {Platform.OS === "web"
                ? "The token is held in memory for this web preview session only."
                : "The token is stored in this device’s secure storage. It is not sent to a project server."}
            </InlineMessage>
            <ActionButton
              label="Disconnect account"
              icon="log-out"
              variant="danger"
              onPress={() => void handleDisconnect()}
            />
          </>
        ) : null}
      </Panel>

    </KeyboardAwareScrollViewCompat>
  );
}

function SettingsLink({
  title,
  icon,
  colors,
  onPress,
}: {
  title: string;
  icon: "users" | "globe";
  colors: ReturnType<typeof useColors>;
  onPress: () => void;
}) {
  const accent =
    icon === "users" ? colors.accents.mint : colors.accents.lavender;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingsLink,
        { opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View
        style={[
          styles.settingsLinkIcon,
          {
            backgroundColor: accent.surface,
            borderColor: accent.border,
          },
        ]}
      >
        <Feather name={icon} size={18} color={accent.foreground} />
      </View>
      <View style={styles.settingsLinkCopy}>
        <Text style={[styles.panelTitle, { color: colors.foreground }]}>
          {title}
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16, flexGrow: 1 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  connectionPanel: { gap: 15 },
  reportsPanel: { gap: 8 },
  currencyPanel: { gap: 12 },
  currencyPreferenceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  currencyPreferenceCopy: { flex: 1, gap: 4 },
  currencyPreferenceNote: { fontFamily: "Inter_400Regular", fontSize: 12 },
  reportsHeading: {
    fontFamily: "Inter_700Bold",
    fontSize: 10,
    letterSpacing: 1.1,
  },
  settingsLink: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  settingsLinkIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsLinkCopy: { flex: 1, gap: 3 },
  connectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  connectionText: { flex: 1 },
  panelTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  appDetails: { gap: 12, paddingHorizontal: 4 },
  fieldLabel: { fontFamily: "Inter_700Bold", fontSize: 10, letterSpacing: 1 },
  appDetail: { gap: 6 },
  appDetailValue: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
});
