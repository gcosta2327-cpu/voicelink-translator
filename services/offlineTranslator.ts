import { OFFLINE_PHRASES, OFFLINE_WORDS, SUPPORTED_LANGUAGE_CODES, type LanguagePair } from './offlineData';

const SUPPORTED_PAIRS = new Set<LanguagePair>([
  ...Object.keys(OFFLINE_PHRASES) as LanguagePair[],
  ...Object.keys(OFFLINE_WORDS) as LanguagePair[],
]);

function normalizeText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[¿¡]/g, '')
    .replace(/[^\p{L}\p{N}\s']/gu, '')
    .replace(/\s+/g, ' ');
}

function matchPair(from: string, to: string): LanguagePair | null {
  const pair = `${from}:${to}` as LanguagePair;
  return SUPPORTED_PAIRS.has(pair) ? pair : null;
}

function applyTokenCase(sourceToken: string, translation: string): string {
  if (!translation) return translation;
  if (sourceToken === sourceToken.toUpperCase()) {
    return translation.toUpperCase();
  }
  if (/^[A-ZÁÉÍÓÚÄËÏÖÜÑÇ]/.test(sourceToken)) {
    return translation.charAt(0).toUpperCase() + translation.slice(1);
  }
  return translation;
}

class OfflineTranslator {
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) {
      return;
    }
    // In a real implementation we could fetch additional assets. For now, mark as ready.
    await Promise.resolve();
    this.initialized = true;
  }

  isPairSupported(from: string, to: string): boolean {
    return matchPair(from, to) !== null;
  }

  getSupportedPairs(): LanguagePair[] {
    return Array.from(SUPPORTED_PAIRS);
  }

  getSupportedLanguages(): readonly string[] {
    return SUPPORTED_LANGUAGE_CODES;
  }

  async translate(text: string, from: string, to: string): Promise<string | null> {
    if (!text.trim()) {
      return null;
    }

    await this.init();

    const pair = matchPair(from, to);
    if (!pair) {
      return null;
    }

    const normalized = normalizeText(text);
    const phraseMap = OFFLINE_PHRASES[pair];
    const punctuationMatch = text.trim().match(/[\p{P}]$/u);
    const trailingPunctuation = punctuationMatch ? punctuationMatch[0] : '';

    if (phraseMap) {
      const phraseHit = phraseMap[normalized];
      if (phraseHit) {
        return this.decorateOutput(text, phraseHit, trailingPunctuation);
      }
    }

    const wordMap = OFFLINE_WORDS[pair];
    if (!wordMap) {
      return null;
    }

    let replaced = false;
    const translated = text.replace(/\p{L}+[\p{L}'’]*/gu, (match) => {
      const key = match.toLowerCase();
      const replacement = wordMap[key];
      if (!replacement) {
        return match;
      }
      replaced = true;
      return applyTokenCase(match, replacement);
    });

    if (!replaced) {
      return null;
    }

    return this.decorateOutput(text, translated, trailingPunctuation);
  }

  private decorateOutput(original: string, translation: string, trailingPunctuation: string): string {
    const trimmedOriginal = original.trim();
    const needsCapitalization = /^[A-ZÁÉÍÓÚÄËÏÖÜÑÇ]/.test(trimmedOriginal);
    let result = translation.trim();

    if (needsCapitalization && result) {
      result = result.charAt(0).toUpperCase() + result.slice(1);
    }

    if (trailingPunctuation && !result.endsWith(trailingPunctuation)) {
      result = `${result}${trailingPunctuation}`;
    }

    return result;
  }
}

export const offlineTranslator = new OfflineTranslator();
