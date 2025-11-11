import React, { useState, useEffect } from 'react';
import { Theme } from '../types';

interface TextTranslateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTranslate: (text: string) => void;
  isLoading: boolean;
  sourceLangName: string;
  theme: Theme;
}

const TextTranslateModal: React.FC<TextTranslateModalProps> = ({ isOpen, onClose, onTranslate, isLoading, sourceLangName, theme }) => {
  const [text, setText] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setText('');
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleTranslateClick = () => {
    if (text.trim() && !isLoading) {
      onTranslate(text);
    }
  };

  const themeClasses = {
    bg: theme === 'light' ? 'bg-white' : 'bg-gray-800',
    text: theme === 'light' ? 'text-gray-900' : 'text-white',
    secondaryText: theme === 'light' ? 'text-gray-500' : 'text-gray-400',
    textareaBg: theme === 'light' ? 'bg-gray-100' : 'bg-gray-700',
    textareaBorder: theme === 'light' ? 'border-gray-300' : 'border-gray-600',
    closeButton: theme === 'light' ? 'text-gray-400 hover:text-gray-800' : 'text-gray-400 hover:text-white',
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className={`${themeClasses.bg} rounded-xl shadow-2xl p-6 w-full max-w-lg relative animate-fade-in`}
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className={`absolute top-3 right-3 ${themeClasses.closeButton} transition`}
          aria-label="Close"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 className={`text-xl font-bold ${themeClasses.text} mb-4`}>Translate Text</h2>
        <p className={`text-sm ${themeClasses.secondaryText} mb-4`}>
          Enter text to translate from <span className="font-semibold text-indigo-400">{sourceLangName}</span>.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste text here..."
          className={`w-full h-32 p-3 ${themeClasses.textareaBg} ${themeClasses.text} rounded-md border ${themeClasses.textareaBorder} focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none transition-colors duration-300`}
          disabled={isLoading}
          autoFocus
        />
        <div className="mt-6 flex justify-end">
          <button
            onClick={handleTranslateClick}
            disabled={isLoading || !text.trim()}
            className="flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-lg transition"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Translating...
              </>
            ) : (
              'Translate'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TextTranslateModal;
