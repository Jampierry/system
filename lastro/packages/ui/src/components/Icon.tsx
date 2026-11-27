import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { IconName } from '../catalog';
export type { IconName };

/** Único conjunto de ícones de linha do app, 24x24, traço 1,8. */
export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  const p = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      {shape(name, p)}
    </Svg>
  );
}

type P = { stroke: string; strokeWidth: number; strokeLinecap: 'round'; strokeLinejoin: 'round'; fill: 'none' };

function shape(name: IconName, p: P) {
  switch (name) {
    case 'home': return <Path {...p} d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />;
    case 'list': return <Path {...p} d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />;
    case 'plus': return <Path {...p} d="M12 5v14M5 12h14" />;
    case 'card': return <><Rect {...p} x="3" y="5" width="18" height="14" rx="2" /><Path {...p} d="M3 10h18" /></>;
    case 'grid': return <><Rect {...p} x="4" y="4" width="7" height="7" rx="1.5" /><Rect {...p} x="13" y="4" width="7" height="7" rx="1.5" /><Rect {...p} x="4" y="13" width="7" height="7" rx="1.5" /><Rect {...p} x="13" y="13" width="7" height="7" rx="1.5" /></>;
    case 'eye': return <><Path {...p} d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><Circle {...p} cx="12" cy="12" r="3" /></>;
    case 'search': return <><Circle {...p} cx="11" cy="11" r="7" /><Path {...p} d="M20 20l-4-4" /></>;
    case 'close': return <Path {...p} d="M6 6l12 12M18 6L6 18" />;
    case 'chevron-left': return <Path {...p} d="M15 6l-6 6 6 6" />;
    case 'chevron-right': return <Path {...p} d="M9 6l6 6-6 6" />;
    case 'bank': return <Path {...p} d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18" />;
    case 'clock': return <><Circle {...p} cx="12" cy="12" r="8" /><Path {...p} d="M12 4v8l5 5" /></>;
    case 'chart': return <Path {...p} d="M5 20V10M12 20V4M19 20v-7" />;
    case 'target': return <><Circle {...p} cx="12" cy="12" r="8" /><Circle {...p} cx="12" cy="12" r="3.5" /></>;
    case 'repeat': return <Path {...p} d="M4 12a8 8 0 0 1 14-5l2-2v6h-6l2.2-2.2A5 5 0 1 0 17 14" />;
    case 'tag': return <Path {...p} d="M4 7h16M4 12h16M4 17h10" />;
    case 'settings': return <><Circle {...p} cx="12" cy="12" r="3" /><Path {...p} d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></>;
    case 'cart': return <><Circle {...p} cx="9" cy="20" r="1.3" /><Circle {...p} cx="18" cy="20" r="1.3" /><Path {...p} d="M3 4h2.5l2.2 11h11l2-8H6.5" /></>;
    case 'car': return <><Path {...p} d="M5 16V11l2-5h10l2 5v5M3 16h18M5 16v2M19 16v2" /><Circle {...p} cx="8" cy="13.5" r=".6" /><Circle {...p} cx="16" cy="13.5" r=".6" /></>;
    case 'heart': return <Path {...p} d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />;
    case 'utensils': return <Path {...p} d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2.5 5-2 8h2v10" />;
    case 'play': return <><Circle {...p} cx="12" cy="12" r="9" /><Path {...p} d="M10 8.5l5 3.5-5 3.5z" /></>;
    case 'briefcase': return <><Rect {...p} x="3" y="7" width="18" height="13" rx="2" /><Path {...p} d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18" /></>;
    case 'gift': return <><Rect {...p} x="4" y="9" width="16" height="11" rx="1.5" /><Path {...p} d="M3 9h18M12 9v11M12 9c-3 0-4-4-1.5-4S12 9 12 9zm0 0c3 0 4-4 1.5-4S12 9 12 9z" /></>;
    case 'book': return <Path {...p} d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11" />;
    case 'inbox': return <Path {...p} d="M4 13l2-8h12l2 8M4 13v6h16v-6M4 13h5l1 2h4l1-2h5" />;
  }
}
