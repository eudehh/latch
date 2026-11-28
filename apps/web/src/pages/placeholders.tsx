import { PagePending } from "./PagePending";

// Each page is built in its own step. Until then the shell, states and data layer are live.
export const OverviewPage = () => (
  <PagePending title="Overview is next">Protection state, deposited assets, watchtower coverage and pending requests will live here.</PagePending>
);
export const WalletsPage = () => (
  <PagePending title="Wallets is next">Wallets you own or guard, with their vault, protection state and role.</PagePending>
);
export const PoliciesPage = () => (
  <PagePending title="Policies is next">Trusted destinations, limits, timelock and security mode, with who must sign each change.</PagePending>
);
export const RequestsPage = () => (
  <PagePending title="Requests is next">Delayed withdrawals, their timelocks, and approve, execute or cancel actions.</PagePending>
);
export const EmergencyPage = () => (
  <PagePending title="Emergency Center is next">Freeze vaults and rescue assets to the registered safe address.</PagePending>
);
export const ActivityPage = () => (
  <PagePending title="Activity is next">Every on-chain event for your vaults, read directly from the network.</PagePending>
);
