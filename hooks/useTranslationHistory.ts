import { useState, useEffect, useCallback } from 'react';
import { TranslationHistoryItem } from '../types';

export const useTranslationHistory = (maxHistorySize: number) => {
  const [history, setHistory] = useState<TranslationHistoryItem[]>([]);

  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem('translationHistory');
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
    } catch (error) {
      console.error('Failed to load history from localStorage:', error);
      // If parsing fails, clear the corrupted data
      localStorage.removeItem('translationHistory');
    }
  }, []);

  const saveHistory = useCallback((newHistory: TranslationHistoryItem[]) => {
    try {
      localStorage.setItem('translationHistory', JSON.stringify(newHistory));
    } catch (error) {
      console.error('Failed to save history to localStorage:', error);
      // Could be QuotaExceededError
      if (history.length > 0) {
        // Try to save a smaller version of the history as a fallback
        saveHistory(newHistory.slice(1));
      }
    }
  }, [history.length]);

  const addToHistory = useCallback((item: TranslationHistoryItem) => {
    setHistory(prevHistory => {
      const newHistory = [item, ...prevHistory].slice(0, maxHistorySize);
      saveHistory(newHistory);
      return newHistory;
    });
  }, [maxHistorySize, saveHistory]);

  const deleteFromHistory = useCallback((id: string) => {
    setHistory(prevHistory => {
      const newHistory = prevHistory.filter(item => item.id !== id);
      saveHistory(newHistory);
      return newHistory;
    });
  }, [saveHistory]);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem('translationHistory');
    } catch (error) {
      console.error('Failed to clear history in localStorage:', error);
    }
  }, []);

  return { history, addToHistory, deleteFromHistory, clearHistory };
};
