import React from 'react';

interface TranslationCardProps {
  label: string;
  text: string;
  lang?: string;
  onCopyText?: (text: string) => void;
  onPlayAudio?: (text: string, lang: string) => void;
}

const SpeakerIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
  </svg>
);

const CopyIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);


const TranslationCard: React.FC<TranslationCardProps> = ({ label, text, lang, onCopyText, onPlayAudio }) => {
  return (
    <div className="bg-gray-800 rounded-xl p-4 w-full h-36 flex flex-col shadow-lg">
      <div className="flex justify-between items-start">
        <h3 className="text-sm font-semibold text-indigo-400 mb-2">{label}</h3>
        <div className="flex items-center gap-3">
          {onPlayAudio && text && lang && (
            <button onClick={() => onPlayAudio(text, lang)} className="text-gray-400 hover:text-white transition" aria-label={`Play audio for ${label}`}>
              <SpeakerIcon />
            </button>
          )}
          {onCopyText && text && (
            <button onClick={() => onCopyText(text)} className="text-gray-400 hover:text-white transition" aria-label={`Copy text for ${label}`}>
              <CopyIcon />
            </button>
          )}
        </div>
      </div>
      <p className="text-gray-200 flex-grow overflow-y-auto">{text || <span className="text-gray-500">...</span>}</p>
    </div>
  );
};

export default TranslationCard;