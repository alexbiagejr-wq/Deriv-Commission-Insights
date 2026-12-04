import React, { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ConnectLanding } from "@/components/ConnectLanding";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { InstallAppButton } from "@/components/InstallAppButton";
import { AuthProvider, useAuth } from "@/lib/auth";
import { CurrencyDisplayProvider } from "@/lib/currencyDisplay";
import Head from "expo-router/head";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { LoadingBlock, Screen } from "@/components/ui";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { isReady, session } = useAuth();

  if (!isReady) {
    return (
      <Screen>
        <LoadingBlock label="Preparing your Deriv sign-in…" />
      </Screen>
    );
  }

  if (!session) {
    return (
      <>
        <ConnectLanding />
        <FloatingWhatsApp />
      </>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerBackTitle: "Back" }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      <InstallAppButton />
      <FloatingWhatsApp />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <>
      <Head>
        <link rel="icon" type="image/png" href="/deriv-favicon.png" />
        <link rel="apple-touch-icon" href="/deriv-icon-192.png" />
        <link rel="manifest" href="/deriv-manifest.webmanifest" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Deriv Insights" />
        <meta name="theme-color" content="#E8E2D8" />
      </Head>
      <SafeAreaProvider>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <GestureHandlerRootView>
              <KeyboardProvider>
                <AuthProvider>
                  <CurrencyDisplayProvider>
                    <RootLayoutNav />
                  </CurrencyDisplayProvider>
                </AuthProvider>
              </KeyboardProvider>
            </GestureHandlerRootView>
          </QueryClientProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </>
  );
}
