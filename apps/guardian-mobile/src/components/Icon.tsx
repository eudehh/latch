import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { theme } from '../theme';

export type IconName = 'home' | 'vault' | 'activity' | 'settings' | 'approve' | 'freeze' | 'more' | 'rescue' | 'back' | 'eye' | 'bell' | 'arrow' | 'close';
const paths: Partial<Record<IconName, string>> = {
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  activity: 'M3 12h4l3-8 4 16 3-8h4', settings: 'M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m-12.8 0 2.1-2.1m8.6-8.6 2.1-2.1',
  approve: 'm5 12 4 4L19 6', freeze: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3',
  rescue: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', back: 'm14 5-7 7 7 7',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 8-3 8-3 9h18c0-1-3-1-3-9M10 21h4',
  arrow: 'M6 18 18 6M6 6h12v12', close: 'm6 6 12 12M6 18 18 6',
};
export function Icon({ name, color = theme.colors.ink, size = 24 }: { name: IconName; color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      {name === 'vault' ? <><Rect x={4} y={3} width={16} height={18} rx={4} /><Circle cx={12} cy={12} r={4} /><Path d="M12 8v8m-4-4h8" /></> :
        name === 'more' ? <><Circle cx={5} cy={12} r={1} /><Circle cx={12} cy={12} r={1} /><Circle cx={19} cy={12} r={1} /></> :
          <Path d={paths[name]} />}
      {(name === 'settings' || name === 'eye') && <Circle cx={12} cy={12} r={3} />}
    </Svg>
  );
}
