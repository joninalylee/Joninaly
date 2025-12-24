
export interface ScriptShot {
  id: string;
  action: string;
  dialogue?: string;
  // Visual Specs
  shotSize: string; // 景别 (e.g. Close-up, Wide Shot)
  angle: string;    // 机位/角度 (e.g. Low angle, High angle)
  characterFocus: string;
  composition: string;
  imageUrl?: string;
  isGeneratingImage: boolean;
  // Audio fields
  audioUrl?: string;
  isGeneratingAudio?: boolean;
  // New field for the expanded sequence
  expandedSequence?: ExpandedSequence;
  isExpanding?: boolean;
}

export interface ExpandedSequence {
  breakdown: string; // The text analysis (Scene Breakdown, Theme, Keyframes list)
  gridImageUrl: string; // The 3x3 contact sheet image
}

export interface ParseResponse {
  shots: {
    action: string;
    dialogue: string;
    shotSize: string;
    angle: string;
    characterFocus: string;
    composition: string;
  }[];
}

export interface Character {
  id: string;
  name: string;
  imageBase64: string;
  // TTS Settings
  voiceName: string; // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
  voiceStyle: string; // e.g., "Deep, raspy", "Cheerful", "Whispering"
}

export interface HistoryItem {
  id: string;
  imageUrl: string;
  action: string;
  timestamp: number;
  type: 'shot' | 'grid'; // Is it a single shot or an expanded grid
}

export type Language = 'cn' | 'jp' | 'kr' | 'en' | 'fr' | 'ru';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}
