export type Theme = 'light' | 'dark';
export type FontSize = 'small' | 'medium' | 'large';
export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Language {
  code: string;
  name: string;
}

export interface TranslationHistoryItem {
  id: string;
  sourceText: string;
  sourceLang: string;
  sourceLangName: string;
  translatedText: string;
  targetLang: string;
  targetLangName: string;
  timestamp: number;
  favorite?: boolean;
}

export interface AppSettings {
  theme: Theme;
  autoPlayTranslation: boolean;
  speechRate: number;
  conversationMode: boolean;
  fontSize: FontSize;
  offlineMode: boolean;
}
