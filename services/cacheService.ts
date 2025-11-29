interface CacheEntry {
  translation: string;
  audio?: string;
  timestamp: number;
  accessCount: number;
}

class TranslationCache {
  private memoryCache = new Map<string, CacheEntry>();
  private readonly MAX_MEMORY_ITEMS = 100;
  private readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getCacheKey(text: string, from: string, to: string): string {
    return `${from}:${to}:${text.toLowerCase().trim()}`;
  }

  private async getDB(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open('VoiceLinkCache', 1);

        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('translations')) {
            db.createObjectStore('translations');
          }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }

    return this.dbPromise;
  }

  async get(text: string, from: string, to: string): Promise<CacheEntry | null> {
    const key = this.getCacheKey(text, from, to);

    const memoryHit = this.memoryCache.get(key);
    if (memoryHit && Date.now() - memoryHit.timestamp < this.CACHE_TTL) {
      memoryHit.accessCount += 1;
      return memoryHit;
    }

    try {
      const dbHit = await this.getFromIndexedDB(key);
      if (dbHit) {
        this.memoryCache.set(key, dbHit);
        return dbHit;
      }
    } catch (error) {
      console.error('IndexedDB read error:', error);
    }

    return null;
  }

  async set(text: string, from: string, to: string, entry: Omit<CacheEntry, 'timestamp' | 'accessCount'>) {
    const key = this.getCacheKey(text, from, to);
    const cacheEntry: CacheEntry = {
      translation: entry.translation,
      audio: entry.audio,
      timestamp: Date.now(),
      accessCount: 1,
    };

    this.memoryCache.set(key, cacheEntry);

    if (this.memoryCache.size > this.MAX_MEMORY_ITEMS) {
      const leastUsed = [...this.memoryCache.entries()].sort((a, b) => a[1].accessCount - b[1].accessCount)[0];
      if (leastUsed) {
        this.memoryCache.delete(leastUsed[0]);
      }
    }

    try {
      await this.saveToIndexedDB(key, cacheEntry);
    } catch (error) {
      console.error('IndexedDB write error:', error);
    }
  }

  private async getFromIndexedDB(key: string): Promise<CacheEntry | null> {
    try {
      const db = await this.getDB();
      return await new Promise<CacheEntry | null>((resolve, reject) => {
        const transaction = db.transaction('translations', 'readonly');
        const store = transaction.objectStore('translations');
        const request = store.get(key);

        request.onsuccess = () => {
          const result = request.result as CacheEntry | undefined;
          if (result && Date.now() - result.timestamp < this.CACHE_TTL) {
            resolve({ ...result, accessCount: result.accessCount ?? 1 });
          } else {
            resolve(null);
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('IndexedDB access error:', error);
      return null;
    }
  }

  private async saveToIndexedDB(key: string, entry: CacheEntry) {
    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('translations', 'readwrite');
      const store = transaction.objectStore('translations');
      const request = store.put(entry, key);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async preCacheCommonPhrases(lang: string) {
    const commonPhrases: Record<string, string[]> = {
      en: ['Hello', 'Thank you', 'How much?', 'Where is?', 'Good morning'],
      es: ['Hola', 'Gracias', '¿Cuánto cuesta?', '¿Dónde está?', 'Buenos días'],
      pt: ['Olá', 'Obrigado', 'Quanto custa?', 'Onde fica?', 'Bom dia'],
    };

    const phrases = commonPhrases[lang];
    if (!phrases?.length) return;

    await Promise.all(
      phrases.map(async (phrase) => {
        const key = this.getCacheKey(phrase, lang, lang);
        if (!this.memoryCache.has(key)) {
          this.memoryCache.set(key, {
            translation: phrase,
            timestamp: Date.now(),
            accessCount: 1,
          });
        }
      }),
    );
  }
}

export const translationCache = new TranslationCache();
export type { CacheEntry };
