
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import LanguageSelector from './components/LanguageSelector';
import RecordButton from './components/RecordButton';
import TranslationCard from './components/TranslationCard';
import HistoryList from './components/HistoryList';
import TextTranslateModal from './components/TextTranslateModal';
import { geminiService } from './services/geminiService';
import { LANGUAGES } from './constants';
import { TranslationHistoryItem } from './types';

const App: React.FC = () => {
  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [targetLang, setTargetLang] = useState<string>('es');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [sourceText, setSourceText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<TranslationHistoryItem[]>([]);
  const [isTextModalOpen, setIsTextModalOpen] = useState<boolean>(false);
  const [isTextTranslating, setIsTextTranslating] = useState<boolean>(false);
  const [detectedInfo, setDetectedInfo] = useState<{name: string, code: string} | null>(null);

  const sourceLangName = useMemo(() => LANGUAGES.find(l => l.code === sourceLang)?.name || 'Auto-detect', [sourceLang]);
  const targetLangName = useMemo(() => LANGUAGES.find(l => l.code === targetLang)?.name || 'Spanish', [targetLang]);
  const targetLanguages = useMemo(() => LANGUAGES.filter(lang => lang.code !== 'auto'), []);

  useEffect(() => {
    try {
        const storedHistory = localStorage.getItem('translationHistory');
        if (storedHistory) {
            setHistory(JSON.parse(storedHistory));
        }
    } catch (e) {
        console.error("Failed to parse history from localStorage", e);
        setHistory([]);
    }
  }, []);

  useEffect(() => {
    if (history.length > 0) {
        localStorage.setItem('translationHistory', JSON.stringify(history));
    } else {
        localStorage.removeItem('translationHistory');
    }
  }, [history]);

  const handleSwapLanguages = () => {
    if (isRecording || isTextModalOpen || sourceLang === 'auto') return;
    const currentSource = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(currentSource);
  };
  
  const handleRecordClick = useCallback(async () => {
    setError(null);
    if (isRecording) {
      await geminiService.stopSession();
      setIsRecording(false);
    } else {
      setIsLoading(true);
      setSourceText('');
      setTranslatedText('');
      setDetectedInfo(null);
      await geminiService.startSession({
        sourceLangName,
        targetLangName,
        onInputTranscriptionUpdate: (text) => setSourceText(text),
        onOutputTranscriptionUpdate: (text) => setTranslatedText(text),
        onLanguageDetect: (langName, langCode) => {
            setDetectedInfo({ name: langName, code: langCode });
        },
        onTurnComplete: (finalInput, finalOutput, detectedLangCode, detectedLangName) => {
          if (finalInput.trim() && finalOutput.trim()) {
            const finalSourceLang = sourceLang === 'auto' ? (detectedLangCode || 'en') : sourceLang;
            const finalSourceLangName = sourceLang === 'auto' ? (detectedLangName || 'Auto-detect') : sourceLangName;

            const newHistoryItem: TranslationHistoryItem = {
              id: new Date().toISOString(),
              sourceText: finalInput,
              sourceLang: finalSourceLang,
              sourceLangName: finalSourceLangName,
              translatedText: finalOutput,
              targetLang,
              targetLangName,
            };
            setHistory(prev => [newHistoryItem, ...prev]);
          }
          setSourceText(finalInput);
          setTranslatedText(finalOutput);
        },
        onError: (err) => {
            setError(err);
            setIsRecording(false);
            setIsLoading(false);
        },
        onClose: () => {
            setIsRecording(false);
            setIsLoading(false);
        },
      });
      setIsRecording(true);
      setIsLoading(false);
    }
  }, [isRecording, sourceLangName, targetLangName, sourceLang, targetLang]);

  const handleTextTranslate = useCallback(async (textToTranslate: string) => {
    if (!textToTranslate.trim()) return;

    setError(null);
    setIsTextTranslating(true);
    setSourceText(textToTranslate);
    setTranslatedText('');

    try {
        const result = await geminiService.translateText(textToTranslate, sourceLangName, targetLangName);
        setTranslatedText(result.translation);
        
        const finalSourceLang = sourceLang === 'auto' ? (result.detectedLanguageCode || 'en') : sourceLang;
        const finalSourceLangName = sourceLang === 'auto' ? (result.detectedLanguageName || 'Auto-detect') : sourceLangName;

        const newHistoryItem: TranslationHistoryItem = {
            id: new Date().toISOString(),
            sourceText: textToTranslate,
            sourceLang: finalSourceLang,
            sourceLangName: finalSourceLangName,
            translatedText: result.translation,
            targetLang,
            targetLangName,
        };
        setHistory(prev => [newHistoryItem, ...prev]);
        setIsTextModalOpen(false);
    } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
        setIsTextTranslating(false);
    }

  }, [sourceLang, sourceLangName, targetLang, targetLangName]);

  const handleDeleteHistoryItem = useCallback((id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  }, []);

  const handleCopyText = useCallback(async (text: string) => {
    if (!navigator.clipboard) {
        return;
    }
    try {
        await navigator.clipboard.writeText(text);
    } catch (err) {
        console.error('Failed to copy text: ', err);
    }
  }, []);
  
  const handlePlayAudio = useCallback((text: string, lang: string) => {
    if (!text || !window.speechSynthesis) {
        console.error("Speech synthesis not supported or no text provided.");
        return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }, []);

  const isBusy = isRecording || isLoading;

  return (
    <>
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-between p-4 sm:p-6 lg:p-8">
        <header className="text-center w-full max-w-2xl mx-auto">
          <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight">VoiceLink Translator</h1>
          <p className="mt-3 text-lg text-gray-400">Speak, and let the world understand. Instant voice translation at your fingertips.</p>
          <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
            <span>Online Mode</span>
            <label className="relative inline-flex items-center cursor-not-allowed">
              <input type="checkbox" value="" className="sr-only peer" disabled />
              <div className="w-11 h-6 bg-gray-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
            <span className="opacity-50">Offline (PRO)</span>
          </div>
        </header>
        
        <main className="w-full max-w-2xl mx-auto flex flex-col items-center gap-6 my-8 flex-grow">
          <div className="flex items-center justify-center w-full gap-2 sm:gap-4">
            <LanguageSelector id="source-lang" label="From" languages={LANGUAGES} value={sourceLang} onChange={setSourceLang} disabled={isBusy}/>
            
            <button onClick={handleSwapLanguages} disabled={isBusy || sourceLang === 'auto'} className="mt-6 p-2 rounded-full bg-gray-700 hover:bg-gray-600 transition disabled:opacity-50">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </button>

            <LanguageSelector id="target-lang" label="To" languages={targetLanguages} value={targetLang} onChange={setTargetLang} disabled={isBusy}/>
          </div>
          
          <div className="w-full flex flex-col gap-4">
              <TranslationCard 
                label={sourceLang === 'auto' 
                    ? `YOU SAID (${(detectedInfo?.name || 'Detecting...').toUpperCase()})` 
                    : `YOU SAID (${sourceLangName.toUpperCase()})`}
                text={sourceText}
                lang={sourceLang === 'auto' ? detectedInfo?.code : sourceLang}
                onCopyText={handleCopyText}
                onPlayAudio={handlePlayAudio}
              />
              <TranslationCard 
                label={`TRANSLATION (${targetLangName.toUpperCase()})`} 
                text={translatedText}
                lang={targetLang}
                onCopyText={handleCopyText}
                onPlayAudio={handlePlayAudio}
              />
          </div>

          {isRecording && (
            <div className="my-1 text-center">
              <p className="text-lg text-gray-400 animate-pulse">Listening...</p>
            </div>
          )}

          {error && <p className="text-red-400 text-center">{error}</p>}
          
          <HistoryList 
            history={history} 
            onDeleteItem={handleDeleteHistoryItem} 
            onCopyText={handleCopyText} 
            onPlayAudio={handlePlayAudio}
          />
        </main>

        <footer className="w-full flex flex-col items-center justify-center gap-4 sticky bottom-4">
          <div className="flex items-center gap-4">
            <RecordButton isRecording={isRecording} isLoading={isLoading} onClick={handleRecordClick} />
            <button onClick={() => setIsTextModalOpen(true)} disabled={isBusy} className="flex items-center justify-center w-16 h-16 rounded-full bg-gray-600 hover:bg-gray-700 text-white transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-gray-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
            </button>
          </div>
          <p className="text-gray-500 text-sm">{isRecording ? 'Tap the square to stop' : 'Tap the mic or pen to translate'}</p>
        </footer>
      </div>
      <TextTranslateModal 
        isOpen={isTextModalOpen}
        onClose={() => setIsTextModalOpen(false)}
        onTranslate={handleTextTranslate}
        isLoading={isTextTranslating}
        sourceLangName={sourceLangName}
      />
    </>
  );
};

export default App;
