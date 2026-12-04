import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '@/lib/auth';
import { formatUsd } from '@/lib/deriv';
import { fetchUsdKesRate, formatKes } from '@/lib/exchangeRates';

const SHOW_KES_KEY = 'currency.show-kes-conversions';

interface CurrencyDisplayContextValue {
  showKesConversions: boolean;
  preferenceReady: boolean;
  preferenceError: string | null;
  setShowKesConversions: (show: boolean) => Promise<void>;
  exchangeRate: number | undefined;
  exchangeRateFetching: boolean;
  exchangeRateError: unknown;
  refreshExchangeRate: () => Promise<void>;
  formatUsdAmount: (value: number | null | undefined) => string;
}

const CurrencyDisplayContext =
  createContext<CurrencyDisplayContextValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected storage error.';
}

export function CurrencyDisplayProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session } = useAuth();
  const [showKesConversions, setShowKesConversionsState] = useState(true);
  const [preferenceReady, setPreferenceReady] = useState(false);
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  const rateQuery = useQuery({
    queryKey: ['usd-kes-rate'],
    queryFn: fetchUsdKesRate,
    enabled: preferenceReady && Boolean(session) && showKesConversions,
    retry: false,
    staleTime: 24 * 60 * 60 * 1000,
  });

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(SHOW_KES_KEY)
      .then((saved) => {
        if (mounted && saved !== null) {
          setShowKesConversionsState(saved === 'true');
        }
      })
      .catch((error: unknown) => {
        if (mounted) {
          setPreferenceError(
            `Could not load currency preference: ${errorMessage(error)}`,
          );
        }
      })
      .finally(() => {
        if (mounted) setPreferenceReady(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const setShowKesConversions = useCallback(async (show: boolean) => {
    await AsyncStorage.setItem(SHOW_KES_KEY, String(show));
    setShowKesConversionsState(show);
    setPreferenceError(null);
  }, []);

  const refreshExchangeRate = useCallback(async () => {
    if (showKesConversions) await rateQuery.refetch();
  }, [rateQuery.refetch, showKesConversions]);

  const formatUsdAmount = useCallback(
    (value: number | null | undefined) => {
      const usd = formatUsd(value);
      if (
        !showKesConversions ||
        typeof value !== 'number' ||
        !Number.isFinite(value)
      ) {
        return usd;
      }

      const kes =
        rateQuery.data === undefined
          ? rateQuery.isFetching
            ? 'KSh rate loading…'
            : 'KSh rate unavailable'
          : formatKes(value * rateQuery.data);
      return `${usd}\n${kes}`;
    },
    [rateQuery.data, rateQuery.isFetching, showKesConversions],
  );

  const value = useMemo(
    () => ({
      showKesConversions,
      preferenceReady,
      preferenceError,
      setShowKesConversions,
      exchangeRate: rateQuery.data,
      exchangeRateFetching: rateQuery.isFetching,
      exchangeRateError: rateQuery.error,
      refreshExchangeRate,
      formatUsdAmount,
    }),
    [
      formatUsdAmount,
      preferenceError,
      preferenceReady,
      rateQuery.data,
      rateQuery.error,
      rateQuery.isFetching,
      refreshExchangeRate,
      setShowKesConversions,
      showKesConversions,
    ],
  );

  return (
    <CurrencyDisplayContext.Provider value={value}>
      {children}
    </CurrencyDisplayContext.Provider>
  );
}

export function useCurrencyDisplay(): CurrencyDisplayContextValue {
  const value = useContext(CurrencyDisplayContext);
  if (!value) {
    throw new Error(
      'useCurrencyDisplay must be used inside CurrencyDisplayProvider.',
    );
  }
  return value;
}
