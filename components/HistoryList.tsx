import React, { useState, useMemo } from 'react';
import { TranslationHistoryItem, Theme } from '../types';
import HistoryItem from './HistoryItem';

interface HistoryListProps {
  history: TranslationHistoryItem[];
  onDeleteItem: (id: string) => void;
  onClearHistory: () => void;
  onCopyText: (text: string) => void;
  onPlayAudio: (text: string, lang: string) => void;
  onShareItem: (item: TranslationHistoryItem) => void;
  onExportHistory: () => void;
  theme: Theme;
}

const HistoryList: React.FC<HistoryListProps> = ({ history, onDeleteItem, onClearHistory, onCopyText, onPlayAudio, onShareItem, onExportHistory, theme }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAll, setShowAll] = useState(false);

  const filteredHistory = useMemo(() => {
    if (!searchTerm) return history;
    const lowercasedFilter = searchTerm.toLowerCase();
    return history.filter(
      (item) =>
        item.sourceText.toLowerCase().includes(lowercasedFilter) ||
        item.translatedText.toLowerCase().includes(lowercasedFilter) ||
        item.sourceLangName.toLowerCase().includes(lowercasedFilter) ||
        item.targetLangName.toLowerCase().includes(lowercasedFilter)
    );
  }, [history, searchTerm]);
  
  const visibleHistory = useMemo(() => {
    return showAll ? filteredHistory : filteredHistory.slice(0, 5);
  }, [filteredHistory, showAll]);

  const themeClasses = {
    bg: theme === 'light' ? 'bg-gray-50' : 'bg-gray-900',
    text: theme === 'light' ? 'text-gray-700' : 'text-white',
    secondaryText: theme === 'light' ? 'text-gray-500' : 'text-gray-400',
    inputBg: theme === 'light' ? 'bg-white' : 'bg-gray-800',
    inputBorder: theme === 'light' ? 'border-gray-300' : 'border-gray-600',
    button: theme === 'light' ? 'hover:bg-gray-200' : 'hover:bg-gray-700',
  };

  if (history.length === 0) {
    return (
      <div className={`mt-8 text-center ${themeClasses.secondaryText}`}>
        <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
        <p className="mt-2 font-semibold">No History Yet</p>
        <p className="text-sm">Your translations will appear here.</p>
      </div>
    );
  }

  return (
    <div className="w-full mt-8">
      <h2 className={`text-xl font-semibold ${themeClasses.text} mb-4`}>Translation History</h2>
      
      <div className="mb-4">
        <input
            type="text"
            placeholder="Search history..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full p-2 rounded-md border ${themeClasses.inputBg} ${themeClasses.inputBorder} ${themeClasses.text} focus:ring-2 focus:ring-indigo-500`}
        />
      </div>

      <div className="flex justify-between items-center mb-4 text-sm">
        <span className={themeClasses.secondaryText}>
          {searchTerm ? `${filteredHistory.length} result(s)` : `${history.length} total`}
        </span>
        <div className="flex gap-2">
            <button onClick={onExportHistory} className={`px-2 py-1 rounded ${themeClasses.button} ${themeClasses.secondaryText}`}>Export</button>
            <button onClick={onClearHistory} className={`px-2 py-1 rounded ${themeClasses.button} ${themeClasses.secondaryText}`}>Clear All</button>
        </div>
      </div>
      
      {visibleHistory.length > 0 ? (
        <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2">
          {visibleHistory.map((item) => (
            <HistoryItem 
              key={item.id} 
              item={item} 
              onDeleteItem={onDeleteItem} 
              onCopyText={onCopyText} 
              onPlayAudio={onPlayAudio}
              onShareItem={onShareItem}
              theme={theme}
            />
          ))}
        </div>
      ) : (
        <p className={`text-center py-4 ${themeClasses.secondaryText}`}>No matching translations found.</p>
      )}

      {filteredHistory.length > 5 && (
        <div className="text-center mt-4">
            <button 
                onClick={() => setShowAll(!showAll)}
                className={`text-sm font-semibold text-indigo-500 hover:text-indigo-400`}
            >
                {showAll ? 'Show Less' : `Show ${filteredHistory.length - 5} More`}
            </button>
        </div>
      )}
    </div>
  );
};

export default HistoryList;
