import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

export function useIncomingHandoff() {
  const { tx } = useLocalSearchParams<{ tx?: string }>();
  const input = typeof tx === 'string' ? tx : null;
  const [consumed, setConsumed] = useState<string | null>(null);
  const clear = useCallback(() => setConsumed(input), [input]);
  const error = Array.isArray(tx) ? 'Open a co-sign link containing exactly one transaction.' : null;
  return { pending: input !== consumed ? input : null, clear, error };
}
