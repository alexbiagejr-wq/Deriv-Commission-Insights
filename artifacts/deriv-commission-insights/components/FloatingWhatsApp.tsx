import React from "react";
import {
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { FontAwesome } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const CONTACT_PHONE = "254115335502";

export function FloatingWhatsApp() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const handlePress = async () => {
    const url = `https://wa.me/${CONTACT_PHONE}`;
    try {
      await Linking.openURL(url);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not open WhatsApp.";
      Alert.alert("Could not open WhatsApp", message);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        {
          bottom: Math.max(insets.bottom, Platform.OS === "web" ? 34 : 16) + 96,
        },
      ]}
    >
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Contact us on WhatsApp"
        onPress={() => void handlePress()}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: "#25D366",
            shadowColor: colors.shadow,
            opacity: pressed ? 0.82 : 1,
          },
        ]}
      >
        <FontAwesome name="whatsapp" size={23} color="#fff" />
        <View style={[styles.logoBadge, { borderColor: colors.card }]}>
          <Image
            accessibilityLabel="Deriv Commission Insight app icon"
            source={require("../assets/images/deriv-commission-insight.png")}
            style={styles.logoImage}
          />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    right: 18,
    zIndex: 1000,
    elevation: 12,
  },
  button: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  logoBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 21,
    height: 21,
    borderWidth: 2,
    borderRadius: 9,
    overflow: "hidden",
    backgroundColor: "#10152D",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImage: { width: 17, height: 17, borderRadius: 4 },
});
