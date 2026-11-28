import { StyleSheet } from 'react-native';

export const theme = {
  colors: {
    background: '#EFEFEF', panel: '#242424', panelDeep: '#1E1E1E', card: '#333333',
    white: '#FFFFFF', ink: '#252525', muted: '#686868', onDarkMuted: '#B9B9B9',
    line: '#D8D8D8', protected: '#95D6B5', pending: '#EDC47B', danger: '#A33F48',
    soft: '#E3E7E3', transparent: 'transparent',
  },
  space: { xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 48 },
  radius: { sm: 12, md: 20, lg: 28, panel: 36, pill: 999 },
  type: { tiny: 11, small: 13, body: 16, title: 24, heading: 32, balance: 44 },
  target: 48,
} as const;

export const shared = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.space.sm, paddingBottom: theme.space.xl, gap: theme.space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space.sm },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.space.sm },
  stack: { gap: theme.space.md },
  grow: { flex: 1 },
  title: { fontSize: theme.type.title, fontWeight: '600', color: theme.colors.ink, letterSpacing: -0.6 },
  body: { fontSize: theme.type.body, color: theme.colors.ink, lineHeight: 24 },
  muted: { fontSize: theme.type.small, color: theme.colors.muted, lineHeight: 20 },
  light: { color: theme.colors.white },
  darkMuted: { color: theme.colors.onDarkMuted, fontSize: theme.type.small, lineHeight: 20 },
  heading: { color: theme.colors.white, fontSize: theme.type.heading, fontWeight: '600', letterSpacing: -1 },
  section: { gap: theme.space.xs, paddingHorizontal: theme.space.sm },
  card: { backgroundColor: theme.colors.white, borderRadius: theme.radius.md, padding: theme.space.md, gap: theme.space.md },
  code: { fontFamily: 'monospace', color: theme.colors.muted, fontSize: theme.type.small, lineHeight: 20 },
});
