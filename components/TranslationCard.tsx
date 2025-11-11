import React from 'react';
import { Theme } from '../types';

interface TranslationCardProps {
  label: string;
  text: string;
  lang: string;
  onCopyText: (text: string) => void;
  onPlayAudio: (text: string, lang: string) => void;
  theme: Theme;
  isEmpty?: boolean;
}

const TranslationCard: React.FC<TranslationCardProps> = ({
  label,
  text,
  lang,
  onCopyText,
  onPlayAudio,
  theme,
  isEmpty = false,
}) => {
  return (
    <div className={`${theme === 'light' ? 'bg-white border-gray-200' : 'bg-gray-800 border-gray-700'} border rounded-xl p-5 shadow-sm transition-all duration-300 hover:shadow-md h-48 flex flex-col`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className={`text-xs font-semibold tracking-wider ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>
          {label}
        </h3>
        {text && (
          <div className="flex gap-2">
            <button
              onClick={() => onCopyText(text)}
              className={`p-2 rounded-lg ${theme === 'light' ? 'hover:bg-gray-100' : 'hover:bg-gray-700'} transition group`}
              title="Copy text"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`h-5 w-5 ${theme === 'light' ? 'text-gray-600 group-hover:text-gray-900' : 'text-gray-400 group-hover:text-white'}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </button>
            <button
              onClick={() => onPlayAudio(text, lang)}
              className={`p-2 rounded-lg ${theme === 'light' ? 'hover:bg-gray-100' : 'hover:bg-gray-700'} transition group`}
              title="Play audio"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`h-5 w-5 ${theme === 'light' ? 'text-gray-600 group-hover:text-gray-900' : 'text-gray-400 group-hover:text-white'}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                />
              </svg>
            </button>
          </div>
        )}
      </div>
      <div className={`flex-grow overflow-y-auto ${theme === 'light' ? 'text-gray-900' : 'text-white'}`}>
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <svg className={`w-12 h-12 mb-2 ${theme === 'light' ? 'text-gray-300' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className={`text-sm ${theme === 'light' ? 'text-gray-400' : 'text-gray-500'}`}>
              {label.includes('YOU SAID') ? 'Start speaking or type to translate' : 'Translation will appear here'}
            </p>
          </div>
        ) : (
          <p className="text-lg leading-relaxed whitespace-pre-wrap">{text}</p>
        )}
      </div>
    </div>
  );
};

export default TranslationCard;
