import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import LanguageSelector from './components/LanguageSelector';
import RecordButton from './components/RecordButton';
import TranslationCard from './components/TranslationCard';
import HistoryList from './components/HistoryList';
import TextTranslateModal from './components/TextTranslateModal';
import SettingsModal from './components/SettingsModal';
import StatsModal from './components/StatsModal';
import Toast from './components/Toast';
import AudioVisualizer from './components/AudioVisualizer';
import { geminiService } from './services/geminiService';
import { translationCache } from './services/cacheService';
import { offlineTranslator } from './services/offlineTranslator';
import { LANGUAGES } from './constants';
import { TranslationHistoryItem, ToastType, AppSettings } from './types';
import { useTranslationHistory } from './hooks/useTranslationHistory';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

const MAX_HISTORY = 50;
const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  autoPlayTranslation: false,
  speechRate: 1.0,
  conversationMode: false,
  fontSize: 'medium',
  offlineMode: false,
};

const App: React.FC = () => {
  const [sourceLang, setSourceLang] = useState<string>('en');
  const [targetLang, setTargetLang] = useState<string>('es');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [sourceText, setSourceText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isTextModalOpen, setIsTextModalOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);
  const [isTextTranslating, setIsTextTranslating] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [recordingTime, setRecordingTime] = useState<number>(0);
  const [audioLevel, setAudioLevel] = useState<number>(0);

  const recordingIntervalRef = useRef<number | null>(null);
  const retryCountRef = useRef<number>(0);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);

  const { history, addToHistory, deleteFromHistory, clearHistory } = useTranslationHistory(MAX_HISTORY);

  const sourceLangName = useMemo(() => LANGUAGES.find(l => l.code === sourceLang)?.name || 'English', [sourceLang]);
  const targetLangName = useMemo(() => LANGUAGES.find(l => l.code === targetLang)?.name || 'Spanish', [targetLang]);

  // Load settings from localStorage
  useEffect(() => {
    try {
      const storedSettings = localStorage.getItem('appSettings');
      if (storedSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(storedSettings) });
      }
    } catch (e) {
      console.error("Failed to parse settings from localStorage", e);
    }
  }, []);

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem('appSettings', JSON.stringify(settings));
  }, [settings]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.src = '';
      }
      speechSynthesisRef.current = null;
      geminiService.stopSession();
    };
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    setToast({ message, type });
  }, []);

  const handleSwapLanguages = useCallback(() => {
    if (isRecording || isTextModalOpen) return;
    const currentSource = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(currentSource);
    
    // Swap texts if in conversation mode
    if (settings.conversationMode && sourceText && translatedText) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
    }
    
    showToast('Languages swapped', 'info');
  }, [isRecording, isTextModalOpen, sourceLang, targetLang, settings.conversationMode, sourceText, translatedText, showToast]);
  
  const startRecordingTimer = useCallback(() => {
    setRecordingTime(0);
    recordingIntervalRef.current = window.setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  }, []);

  const stopRecordingTimer = useCallback(() => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    setRecordingTime(0);
  }, []);

  const handleRecordClick = useCallback(async () => {
    setError(null);

    if (!navigator.onLine) {
      showToast('Voice translation needs an internet connection. Try text translate while offline.', 'warning');
      return;
    }

    if (settings.offlineMode) {
      showToast('Disable offline mode to re-enable live voice translation.', 'warning');
      return;
    }

    if (isRecording) {
      await geminiService.stopSession();
    } else {
      retryCountRef.current = 0;
      setIsLoading(true);
      setSourceText('');
      setTranslatedText('');

      const attemptStart = async () => {
        try {
          await geminiService.startSession({
            sourceLangName,
            targetLangName,
            onInputTranscriptionUpdate: (text) => setSourceText(text),
            onOutputTranscriptionUpdate: (text) => setTranslatedText(text),
            onAudioLevel: (level) => setAudioLevel(level),
            onTurnComplete: (finalInput, finalOutput) => {
              if (finalInput.trim() && finalOutput.trim()) {
                const newHistoryItem: TranslationHistoryItem = {
                  id: new Date().toISOString(),
                  sourceText: finalInput,
                  sourceLang,
                  sourceLangName,
                  translatedText: finalOutput,
                  targetLang,
                  targetLangName,
                  timestamp: Date.now(),
                };
                addToHistory(newHistoryItem);
                
                if (settings.autoPlayTranslation) {
                  handlePlayAudio(finalOutput, targetLang);
                }
                
                if (settings.conversationMode) {
                  setTimeout(() => {
                    handleSwapLanguages();
                  }, 1000);
                }
              }
              setSourceText(finalInput);
              setTranslatedText(finalOutput);
            },
            onError: (err) => {
              setError(err);
              setIsRecording(false);
              setIsLoading(false);
              stopRecordingTimer();
              showToast(`Error: ${err}`, 'error');
              
              if (retryCountRef.current < 2) {
                retryCountRef.current++;
                showToast(`Retrying... (${retryCountRef.current}/2)`, 'warning');
                setTimeout(attemptStart, 2000);
              }
            },
            onClose: () => {
              setIsRecording(false);
              setIsLoading(false);
              stopRecordingTimer();
              setAudioLevel(0);
            },
          });
          setIsRecording(true);
          setIsLoading(false);
          startRecordingTimer();
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Failed to start recording';
            setError(errorMsg);
            setIsLoading(false);
            showToast(errorMsg, 'error');
        }
      }
      attemptStart();
    }
  }, [isRecording, sourceLangName, targetLangName, sourceLang, targetLang, settings, addToHistory, handleSwapLanguages, showToast, startRecordingTimer, stopRecordingTimer]);

  const handleDeleteHistoryItem = useCallback((id: string) => {
      deleteFromHistory(id);
      showToast('Translation deleted', 'info');
  }, [deleteFromHistory, showToast]);

  const handleClearHistory = useCallback(() => {
    if (window.confirm('Are you sure you want to clear all translation history?')) {
      clearHistory();
      showToast('History cleared', 'info');
    }
  }, [clearHistory, showToast]);

  const handleCopyText = useCallback(async (text: string) => {
    if (!navigator.clipboard) {
      showToast('Clipboard not supported', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied to clipboard!', 'success');
    } catch (err) {
      console.error('Failed to copy text: ', err);
      showToast('Failed to copy text', 'error');
    }
  }, [showToast]);
  
  const handlePlayAudio = useCallback((text: string, lang: string) => {
    if (!text || !window.speechSynthesis) {
      showToast('Speech synthesis not supported', 'error');
      return;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
    }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = settings.speechRate;
    speechSynthesisRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [settings.speechRate, showToast]);

  useEffect(() => {
    if (!settings.offlineMode) {
      return;
    }

    let isMounted = true;

    offlineTranslator
      .init()
      .catch((err) => {
        console.error('Failed to prepare offline translator:', err);
        if (isMounted) {
          showToast('Offline translator could not be initialized.', 'error');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [settings.offlineMode, showToast]);

  const handleTextTranslate = useCallback(async (textToTranslate: string) => {
    if (!textToTranslate.trim()) return;

    setError(null);
    setIsTextTranslating(true);
    setSourceText(textToTranslate);
    setTranslatedText('');

    let cachedTranslation: string | null = null;
    try {
      const cached = await translationCache.get(textToTranslate, sourceLang, targetLang);
      cachedTranslation = cached?.translation ?? null;
    } catch (cacheError) {
      console.error('Failed to read from cache:', cacheError);
    }

    if (cachedTranslation) {
      setTranslatedText(cachedTranslation);

      const cachedHistoryItem: TranslationHistoryItem = {
        id: new Date().toISOString(),
        sourceText: textToTranslate,
        sourceLang,
        sourceLangName,
        translatedText: cachedTranslation,
        targetLang,
        targetLangName,
        timestamp: Date.now(),
      };
      addToHistory(cachedHistoryItem);
      setIsTextModalOpen(false);

      if (settings.autoPlayTranslation) {
        handlePlayAudio(cachedTranslation, targetLang);
      }

      showToast('Served from cache', 'info');
      setIsTextTranslating(false);
      return;
    }

    const shouldUseOffline = settings.offlineMode || !navigator.onLine;

    if (shouldUseOffline) {
      try {
        const offlineResult = await offlineTranslator.translate(textToTranslate, sourceLang, targetLang);
        if (offlineResult) {
          setTranslatedText(offlineResult);

          const offlineHistoryItem: TranslationHistoryItem = {
            id: new Date().toISOString(),
            sourceText: textToTranslate,
            sourceLang,
            sourceLangName,
            translatedText: offlineResult,
            targetLang,
            targetLangName,
            timestamp: Date.now(),
          };
          addToHistory(offlineHistoryItem);

          try {
            await translationCache.set(textToTranslate, sourceLang, targetLang, { translation: offlineResult });
          } catch (cacheError) {
            console.error('Failed to update cache:', cacheError);
          }

          setIsTextModalOpen(false);

          if (settings.autoPlayTranslation) {
            handlePlayAudio(offlineResult, targetLang);
          }

          showToast(settings.offlineMode ? 'Offline translation ready!' : 'Used offline fallback translation', settings.offlineMode ? 'success' : 'warning');
          setIsTextTranslating(false);
          return;
        }
      } catch (offlineError) {
        console.error('Offline translation failed:', offlineError);
        if (!navigator.onLine) {
          showToast('Offline translation is unavailable for this text.', 'warning');
          setIsTextTranslating(false);
          return;
        }
      }

      if (!navigator.onLine) {
        showToast('Offline translation is unavailable for this text.', 'warning');
        setIsTextTranslating(false);
        return;
      }

      showToast('Offline translator has limited coverage—falling back to online service.', 'info');
    }

    try {
      const result = await geminiService.translateText(textToTranslate, sourceLangName, targetLangName);
      setTranslatedText(result);

      const newHistoryItem: TranslationHistoryItem = {
        id: new Date().toISOString(),
        sourceText: textToTranslate,
        sourceLang,
        sourceLangName,
        translatedText: result,
        targetLang,
        targetLangName,
        timestamp: Date.now(),
      };
      addToHistory(newHistoryItem);
      try {
        await translationCache.set(textToTranslate, sourceLang, targetLang, { translation: result });
      } catch (cacheError) {
        console.error('Failed to update cache:', cacheError);
      }
      setIsTextModalOpen(false);

      if (settings.autoPlayTranslation) {
        handlePlayAudio(result, targetLang);
      }

      showToast('Translation completed!', 'success');
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(errorMsg);
      showToast(`Error: ${errorMsg}`, 'error');
    } finally {
      setIsTextTranslating(false);
    }
  }, [
    sourceLang,
    sourceLangName,
    targetLang,
    targetLangName,
    addToHistory,
    settings.autoPlayTranslation,
    settings.offlineMode,
    showToast,
    handlePlayAudio,
  ]);

  const handleExportHistory = useCallback(() => {
    if (history.length === 0) {
      showToast('No history to export', 'info');
      return;
    }
    
    const data = JSON.stringify(history, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation-history-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('History exported!', 'success');
  }, [history, showToast]);

  const handleShareTranslation = useCallback((item: TranslationHistoryItem) => {
    const text = `${item.sourceText} (${item.sourceLangName}) → ${item.translatedText} (${item.targetLangName})`;
    
    if (navigator.share) {
      navigator.share({
        title: 'VoiceLink Translation',
        text: text,
      }).catch((e) => {
        if (e.name !== 'AbortError') {
          handleCopyText(text);
        }
      });
    } else {
      handleCopyText(text);
    }
  }, [handleCopyText]);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    onSpace: () => !isTextModalOpen && !isSettingsOpen && !isStatsOpen && handleRecordClick(),
    onCtrlT: () => !isRecording && setIsTextModalOpen(true),
    onCtrlS: () => !isRecording && handleSwapLanguages(),
    onEscape: () => {
      setIsTextModalOpen(false);
      setIsSettingsOpen(false);
      setIsStatsOpen(false);
    },
  });

  const isBusy = isRecording || isLoading;
  const fontSizeClass = settings.fontSize === 'small' ? 'text-sm' : settings.fontSize === 'large' ? 'text-lg' : 'text-base';

  return (
    <>
      <div className={`min-h-screen ${settings.theme === 'light' ? 'bg-gray-100' : 'bg-gray-900'} flex flex-col items-center justify-between p-4 sm:p-6 lg:p-8 transition-colors duration-300`}>
        <audio ref={audioPlayerRef} className="hidden" />
        <header className={`text-center w-full max-w-2xl mx-auto ${fontSizeClass}`}>
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setIsStatsOpen(true)}
              className={`p-2 rounded-lg ${settings.theme === 'light' ? 'bg-gray-200 hover:bg-gray-300 text-gray-800' : 'bg-gray-800 hover:bg-gray-700 text-white'} transition`}
              title="Statistics"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </button>
            <h1 className={`text-4xl sm:text-5xl font-bold ${settings.theme === 'light' ? 'text-gray-900' : 'text-white'} tracking-tight`}>
              VoiceLink Translator
            </h1>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className={`p-2 rounded-lg ${settings.theme === 'light' ? 'bg-gray-200 hover:bg-gray-300 text-gray-800' : 'bg-gray-800 hover:bg-gray-700 text-white'} transition`}
              title="Settings"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
          <p className={`mt-3 text-lg ${settings.theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>
            Speak, and let the world understand. Instant voice translation at your fingertips.
          </p>
          {settings.conversationMode && (
            <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-blue-500 text-white rounded-full text-sm animate-fade-in">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              Conversation Mode Active
            </div>
          )}
        </header>
        
        <main className={`w-full max-w-2xl mx-auto flex flex-col items-center gap-6 my-8 flex-grow ${fontSizeClass}`}>
          <div className="flex items-center justify-center w-full gap-2 sm:gap-4">
            <LanguageSelector 
              id="source-lang" 
              label="From" 
              languages={LANGUAGES} 
              value={sourceLang} 
              onChange={setSourceLang} 
              disabled={isBusy}
              theme={settings.theme}
            />
            
            <button 
              onClick={handleSwapLanguages} 
              disabled={isBusy} 
              className={`mt-6 p-2 rounded-full ${settings.theme === 'light' ? 'bg-gray-300 hover:bg-gray-400' : 'bg-gray-700 hover:bg-gray-600'} transition disabled:opacity-50`}
              title="Swap languages (Ctrl+S)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${settings.theme === 'light' ? 'text-gray-700' : 'text-gray-300'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </button>

            <LanguageSelector 
              id="target-lang" 
              label="To" 
              languages={LANGUAGES} 
              value={targetLang} 
              onChange={setTargetLang} 
              disabled={isBusy}
              theme={settings.theme}
            />
          </div>
          
          <div className="w-full flex flex-col gap-4">
            <TranslationCard 
              label={`YOU SAID (${sourceLangName.toUpperCase()})`} 
              text={sourceText}
              lang={sourceLang}
              onCopyText={handleCopyText}
              onPlayAudio={handlePlayAudio}
              theme={settings.theme}
              isEmpty={!sourceText}
            />
            <TranslationCard 
              label={`TRANSLATION (${targetLangName.toUpperCase()})`} 
              text={translatedText}
              lang={targetLang}
              onCopyText={handleCopyText}
              onPlayAudio={handlePlayAudio}
              theme={settings.theme}
              isEmpty={!translatedText}
            />
          </div>

          {isRecording && (
            <div className="my-1 text-center space-y-2 w-full">
              <AudioVisualizer audioLevel={audioLevel} theme={settings.theme} />
              <p className={`text-lg ${settings.theme === 'light' ? 'text-gray-700' : 'text-gray-400'} animate-pulse`}>
                Listening... {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-500 bg-opacity-10 border border-red-500 rounded-lg p-3 text-red-400 text-center animate-fade-in">
              {error}
            </div>
          )}
          
          <HistoryList 
            history={history} 
            onDeleteItem={handleDeleteHistoryItem}
            onClearHistory={handleClearHistory}
            onCopyText={handleCopyText} 
            onPlayAudio={handlePlayAudio}
            onShareItem={handleShareTranslation}
            onExportHistory={handleExportHistory}
            theme={settings.theme}
          />
        </main>

        <footer className="w-full flex flex-col items-center justify-center gap-4 sticky bottom-4">
          <div className="flex items-center gap-4">
            <RecordButton 
              isRecording={isRecording} 
              isLoading={isLoading} 
              onClick={handleRecordClick}
              theme={settings.theme}
            />
            <button 
              onClick={() => setIsTextModalOpen(true)} 
              disabled={isBusy} 
              className={`flex items-center justify-center w-16 h-16 rounded-full ${settings.theme === 'light' ? 'bg-gray-300 hover:bg-gray-400 text-gray-800' : 'bg-gray-600 hover:bg-gray-700 text-white'} transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed`}
              title="Text translate (Ctrl+T)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          </div>
          <p className={`${settings.theme === 'light' ? 'text-gray-600' : 'text-gray-500'} text-sm`}>
            {isRecording ? 'Tap the square to stop' : 'Space: Mic | Ctrl+T: Text | Ctrl+S: Swap'}
          </p>
        </footer>
      </div>

      <TextTranslateModal 
        isOpen={isTextModalOpen}
        onClose={() => setIsTextModalOpen(false)}
        onTranslate={handleTextTranslate}
        isLoading={isTextTranslating}
        sourceLangName={sourceLangName}
        theme={settings.theme}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSettingsChange={setSettings}
      />

      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        history={history}
        theme={settings.theme}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
};

export default App;
