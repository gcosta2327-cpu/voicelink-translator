import React from 'react';
import { TranslationHistoryItem, Theme } from '../types';

interface HistoryItemProps {
  item: TranslationHistoryItem;
  onDeleteItem: (id: string) => void;
  onCopyText: (text: string) => void;
  onPlayAudio: (text: string, lang: string) => void;
  onShareItem: (item: TranslationHistoryItem) => void;
  theme: Theme;
}

const HistoryItem: React.FC<HistoryItemProps> = ({ item, onDeleteItem, onCopyText, onPlayAudio, onShareItem, theme }) => {
    
    const ActionButton: React.FC<{ onClick: () => void, title: string, children: React.ReactNode }> = ({ onClick, title, children }) => (
        <button
            onClick={onClick}
            title={title}
            className={`p-1.5 rounded-full ${theme === 'light' ? 'text-gray-500 hover:bg-gray-200 hover:text-gray-800' : 'text-gray-400 hover:bg-gray-700 hover:text-white'} transition`}
        >
            {children}
        </button>
    );

    const formatTimestamp = (timestamp: number) => {
        return new Date(timestamp).toLocaleString(undefined, {
            dateStyle: 'short',
            timeStyle: 'short'
        });
    };

    return (
        <div className={`p-4 rounded-lg shadow-sm border ${theme === 'light' ? 'bg-white border-gray-200' : 'bg-gray-800 border-gray-700'} animate-fade-in`}>
            <div className="flex justify-between items-start mb-3">
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                         <span className={`text-xs font-semibold uppercase px-2 py-0.5 rounded-full ${theme === 'light' ? 'bg-indigo-100 text-indigo-800' : 'bg-indigo-900 text-indigo-300'}`}>{item.sourceLangName}</span>
                         <span className={`${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>→</span>
                         <span className={`text-xs font-semibold uppercase px-2 py-0.5 rounded-full ${theme === 'light' ? 'bg-teal-100 text-teal-800' : 'bg-teal-900 text-teal-300'}`}>{item.targetLangName}</span>
                    </div>
                    <span className={`text-xs mt-1.5 ${theme === 'light' ? 'text-gray-500' : 'text-gray-400'}`}>{formatTimestamp(item.timestamp)}</span>
                </div>
                <ActionButton onClick={() => onDeleteItem(item.id)} title="Delete translation">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </ActionButton>
            </div>

            {/* Source Text */}
            <div className="mb-3">
                <p className={`text-base ${theme === 'light' ? 'text-gray-800' : 'text-gray-200'}`}>{item.sourceText}</p>
                <div className="flex items-center gap-1 mt-1">
                    <ActionButton onClick={() => onPlayAudio(item.sourceText, item.sourceLang)} title="Play source text"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg></ActionButton>
                    <ActionButton onClick={() => onCopyText(item.sourceText)} title="Copy source text"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></ActionButton>
                </div>
            </div>

            <hr className={`${theme === 'light' ? 'border-gray-200' : 'border-gray-700'}`} />
            
            {/* Translated Text */}
            <div className="mt-3">
                <p className={`text-base font-medium ${theme === 'light' ? 'text-indigo-700' : 'text-indigo-400'}`}>{item.translatedText}</p>
                 <div className="flex items-center gap-1 mt-1">
                    <ActionButton onClick={() => onPlayAudio(item.translatedText, item.targetLang)} title="Play translated text"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg></ActionButton>
                    <ActionButton onClick={() => onCopyText(item.translatedText)} title="Copy translated text"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></ActionButton>
                    <ActionButton onClick={() => onShareItem(item)} title="Share translation"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12s-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6.002l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.368a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" /></svg></ActionButton>
                 </div>
            </div>
        </div>
    );
};

export default HistoryItem;
