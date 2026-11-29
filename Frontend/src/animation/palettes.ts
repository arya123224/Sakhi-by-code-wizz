export type PaletteId = 'rose-pearl' | 'lavender-silk' | 'champagne-blush';

export interface SakhiPalette {
  id: PaletteId;
  label: string;
  bgHex: string;
  bgGradientCss: string;
  fogHex: string;
  screenHex: string;
  orbTintHex: string;
  petalOuterHex: string;
  petalInnerHex: string;
  coreGemHex: string;
  roseGoldHex: string;
  letterFaceHex: string;
  letterBevelHex: string;
  phoneChassisHex: string;
  phoneTrimHex: string;
  accentBerryHex: string;
  uiBg: string;
  uiBorder: string;
  uiText: string;
  uiMuted: string;
  uiAccent: string;
  uiAccentHover: string;
}

export const SAKHI_PALETTES: Record<PaletteId, SakhiPalette> = {
  'rose-pearl': {
    id: 'rose-pearl',
    label: 'Rose Pearl',
    bgHex: '#F9EEF3',
    bgGradientCss: 'radial-gradient(circle at 50% 42%, #FFF9FB 0%, #F7E4EC 55%, #ECD4E0 100%)',
    fogHex: '#F4E3EC',
    screenHex: '#FFFBFD',
    orbTintHex: '#F5D6E3',
    petalOuterHex: '#F7A8C8',
    petalInnerHex: '#E95D96',
    coreGemHex: '#D81B60',
    roseGoldHex: '#E5A99C',
    letterFaceHex: '#9F1249',
    letterBevelHex: '#F3B8AA',
    phoneChassisHex: '#F6E5E1',
    phoneTrimHex: '#DCA197',
    accentBerryHex: '#9D174D',
    uiBg: 'rgba(255, 250, 252, 0.94)',
    uiBorder: 'rgba(184, 29, 91, 0.16)',
    uiText: '#2E1320',
    uiMuted: '#754B5E',
    uiAccent: '#B81D5B',
    uiAccentHover: '#9A164B',
  },
  'lavender-silk': {
    id: 'lavender-silk',
    label: 'Lavender Silk',
    bgHex: '#F2EEF9',
    bgGradientCss: 'radial-gradient(circle at 50% 42%, #FCF9FF 0%, #ECE2FA 55%, #DED0F2 100%)',
    fogHex: '#EAE0F7',
    screenHex: '#FDFBFF',
    orbTintHex: '#E4D4FA',
    petalOuterHex: '#D9B8FA',
    petalInnerHex: '#AE6CE8',
    coreGemHex: '#7E22CE',
    roseGoldHex: '#DFB6C6',
    letterFaceHex: '#581C87',
    letterBevelHex: '#E8BFE0',
    phoneChassisHex: '#EFE9F7',
    phoneTrimHex: '#C5AEDD',
    accentBerryHex: '#6B21A8',
    uiBg: 'rgba(252, 249, 255, 0.94)',
    uiBorder: 'rgba(111, 40, 168, 0.16)',
    uiText: '#231533',
    uiMuted: '#634E7B',
    uiAccent: '#7C2DC0',
    uiAccentHover: '#6622A1',
  },
  'champagne-blush': {
    id: 'champagne-blush',
    label: 'Champagne Blush',
    bgHex: '#FBF3EE',
    bgGradientCss: 'radial-gradient(circle at 50% 42%, #FFFDFB 0%, #F7E8DE 55%, #EDD7C9 100%)',
    fogHex: '#F5E7DE',
    screenHex: '#FFFCFA',
    orbTintHex: '#F5DED1',
    petalOuterHex: '#F5C4B4',
    petalInnerHex: '#E07A68',
    coreGemHex: '#B9383E',
    roseGoldHex: '#DFB48E',
    letterFaceHex: '#8E2836',
    letterBevelHex: '#EAC5A4',
    phoneChassisHex: '#F6EAE2',
    phoneTrimHex: '#D5AC92',
    accentBerryHex: '#9A313D',
    uiBg: 'rgba(255, 251, 248, 0.94)',
    uiBorder: 'rgba(166, 58, 70, 0.16)',
    uiText: '#2F1B1D',
    uiMuted: '#785457',
    uiAccent: '#B23E4B',
    uiAccentHover: '#94303B',
  },
};

export const PALETTE_ORDER: PaletteId[] = ['rose-pearl', 'lavender-silk', 'champagne-blush'];
