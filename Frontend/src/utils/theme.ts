import type { SkyTheme } from '../types/chat';

export const THEME_STORAGE_KEY = 'luma-sky-theme';

export function isValidSkyTheme(value: unknown): value is SkyTheme {
  return value === 'day' || value === 'night';
}

export function resolveInitialTheme(storedValue: string | null | undefined): SkyTheme {
  if (isValidSkyTheme(storedValue)) {
    return storedValue;
  }
  return 'night';
}

export function toggleSkyTheme(current: SkyTheme): SkyTheme {
  return current === 'night' ? 'day' : 'night';
}

export interface FairyPalette {
  auraStops: [string, string, string];
  coreStops: [string, string, string];
  wingStops: [string, string, string];
  wingStroke: string;
  bodyStroke: string;
  arcStroke: string;
  eyeFill: string;
  hairFill: string;
  sproutFill: string;
  limbStroke: string;
}

export function getFairyPalette(theme: SkyTheme): FairyPalette {
  if (theme === 'day') {
    // Sunlit rose-gold / honey-amber palette so the tiny fairy stays crisp & radiant over light-pink evening clouds
    return {
      auraStops: ['rgba(255, 245, 220, 0.72)', 'rgba(244, 179, 86, 0.34)', 'rgba(226, 134, 78, 0)'],
      coreStops: ['#FFFDF7', '#FFE5A8', '#E9A844'],
      wingStops: ['rgba(255, 252, 245, 0.96)', 'rgba(248, 198, 120, 0.82)', 'rgba(224, 146, 98, 0.42)'],
      wingStroke: '#C97B2E',
      bodyStroke: 'rgba(182, 108, 42, 0.45)',
      arcStroke: '#D18238',
      eyeFill: '#7A4618',
      hairFill: '#FCE2A6',
      sproutFill: '#F7CE78',
      limbStroke: '#E8A74A',
    };
  }

  return {
    auraStops: ['rgba(255, 251, 224, 0.88)', 'rgba(253, 230, 120, 0.46)', 'rgba(233, 178, 59, 0)'],
    coreStops: ['#FFFFFF', '#FFF8CF', '#FCE172'],
    wingStops: ['rgba(255, 252, 230, 0.96)', 'rgba(255, 232, 115, 0.72)', 'rgba(245, 189, 56, 0.22)'],
    wingStroke: '#FFFCE6',
    bodyStroke: 'none',
    arcStroke: '#FDE278',
    eyeFill: '#C99228',
    hairFill: '#FFF8D2',
    sproutFill: '#FFFBE6',
    limbStroke: '#FFF7CC',
  };
}
