export type MessageRole = 'user' | 'assistant';

export type ChatPersona = 'sia' | 'maya';
export type PersonaModePreference = 'auto' | ChatPersona;

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  status?: 'streaming' | 'complete' | 'error';
  persona?: ChatPersona;
}

export type FairyMood = 'idle' | 'listening' | 'thinking' | 'replying' | 'perched';

export type SkyTheme = 'day' | 'night';

export type FairyScalePreset = 'tiny' | 'minimal' | 'expressive';
export type StardustPreset = 'subtle' | 'balanced';

export interface AppearanceConfig {
  fairyScale: FairyScalePreset;
  stardust: StardustPreset;
  showClouds: boolean;
}

export type BackendMode = 'demo' | 'custom';

export interface BackendConfig {
  mode: BackendMode;
  endpointUrl: string;
  authToken: string;
  requestMessageField: string;
  responseReplyPath: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface RectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface FairyAnchorTarget {
  x: number;
  y: number;
  facing: 'left' | 'right';
}
