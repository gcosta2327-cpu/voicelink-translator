import React from 'react';
import { TranslationHistoryItem } from '../types';
import HistoryItem from './HistoryItem';

interface HistoryListProps {
  history: TranslationHistoryItem[];
  onDeleteItem: (id: string) => void;
  onCopyText: (text: string) => void;
  onPlayAudio: (text: string, lang: string) => void;
}

const HistoryList: React.FC<HistoryListProps> = ({ history, onDeleteItem, onCopyText, onPlayAudio }) => {
  if (history.length === 0) {
    return (
      <div className="mt-8 text-center text-gray-500">
        <p>Your translation history will appear here.</p>
      </div>
    );
  }

  return (
    <div className="w-full mt-8">
      <h2 className="text-xl font-semibold text-white mb-4 text-center">Translation History</h2>
      <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
        {history.map((item) => (
          <HistoryItem 
            key={item.id} 
            item={item} 
            onDeleteItem={onDeleteItem} 
            onCopyText={onCopyText} 
            onPlayAudio={onPlayAudio}
          />
        ))}
      </div>
    </div>
  );
};

export default HistoryList;