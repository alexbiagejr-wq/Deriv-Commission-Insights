import React from 'react';
import { ConnectPanel } from '@/components/ConnectPanel';
import { InlineMessage, PageHeader, Screen } from '@/components/ui';

export function ConnectLanding() {
  return (
    <Screen>
      <PageHeader
        eyebrow="DERIV PARTNER INSIGHTS"
        title="Your commissions, clearly."
      />
      <ConnectPanel />
      <InlineMessage>
        This app reads Deriv partner reports only. It does not place trades or
        access live account balances.
      </InlineMessage>
    </Screen>
  );
}
