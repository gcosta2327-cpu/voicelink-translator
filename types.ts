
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
}
