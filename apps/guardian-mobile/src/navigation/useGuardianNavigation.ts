import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import type { Tab } from '../components/TabBar';
import type { Route } from './types';

const ROOT: Route = { name: 'tabs' };
export function useGuardianNavigation(unlocked: boolean, busy: boolean) {
  const [tab, setTab] = useState<Tab>('home');
  const [stack, setStack] = useState<Route[]>([ROOT]);
  const route = stack[stack.length - 1] ?? ROOT;
  const push = useCallback((next: Route) => setStack(previous => [...previous, next]), []);
  const back = useCallback(() => setStack(previous => previous.length > 1 ? previous.slice(0, -1) : previous), []);
  const home = useCallback(() => { setStack([ROOT]); setTab('home'); }, []);
  const changeTab = useCallback((next: Tab) => { setStack([ROOT]); setTab(next); }, []);
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (busy) return true;
      if (!unlocked) return false;
      if (stack.length > 1) { back(); return true; }
      if (tab !== 'home') { changeTab('home'); return true; }
      return false;
    });
    return () => subscription.remove();
  }, [unlocked, busy, stack.length, tab, back, changeTab]);
  return { tab, route, push, back, home, changeTab };
}
