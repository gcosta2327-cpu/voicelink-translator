import React from 'react';
import { TranslationHistoryItem } from '../types';

const CopyIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

const DeleteIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const SpeakerIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
    </svg>
);

interface HistoryItemProps {
  item: TranslationHistoryItem;
  onDeleteItem: (id: string) => void;
  onCopyText: (text: string) => void;
  onPlayAudio: (text: string, lang: string) => void;
}

const HistoryItem: React.FC<HistoryItemProps> = ({ item, onDeleteItem, onCopyText, onPlayAudio }) => {
  return (
    <div className="bg-gray-800 rounded-lg p-4 w-full shadow-md animate-fade-in">
      <div className="flex justify-between items-center mb-2">
        <span className="text-xs font-semibold text-indigo-400 uppercase">{item.sourceLangName}</span>
        <div className="flex items-center gap-3">
            <button onClick={() => onPlayAudio(item.sourceText, item.sourceLang)} className="text-gray-400 hover:text-white transition" aria-label="Play source text audio">
                <SpeakerIcon />
            </button>
            <button onClick={() => onCopyText(item.sourceText)} className="text-gray-400 hover:text-white transition" aria-label="Copy source text">
                <CopyIcon />
            </button>
            <button onClick={() => onDeleteItem(item.id)} className="text-gray-400 hover:text-red-500 transition" aria-label="Delete this translation">
                <DeleteIcon />
            </button>
        </div>
      </div>
      <p className="text-gray-200 mb-3 text-sm">{item.sourceText}</p>
      
      <hr className="border-gray-700" />
      
      <div className="flex justify-between items-center mt-3 mb-2">
         <span className="text-xs font-semibold text-teal-400 uppercase">{item.targetLangName}</span>
         <div className="flex items-center gap-3">
            <button onClick={() => onPlayAudio(item.translatedText, item.targetLang)} className="text-gray-400 hover:text-white transition" aria-label="Play translated text audio">
                <SpeakerIcon />
            </button>
            <button onClick={() => onCopyText(item.translatedText)} className="text-gray-400 hover:text-white transition" aria-label="Copy translated text">
                <CopyIcon />
            </button>
         </div>
      </div>
      <p className="text-gray-200 text-sm">{item.translatedText}</p>
    </div>
  );
};

export default HistoryItem;