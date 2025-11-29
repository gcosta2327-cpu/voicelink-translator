import React, { useEffect, useRef } from 'react';
import { Theme } from '../types';

interface RecordButtonProps {
  isRecording: boolean;
  isLoading: boolean;
  onClick: () => void;
  disabled?: boolean;
  theme: Theme;
}

const RecordButton: React.FC<RecordButtonProps> = ({ isRecording, isLoading, onClick, disabled, theme }) => {
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    const context = new AudioContextClass();
    audioContextRef.current = context;

    return () => {
      context.close().catch(() => undefined);
      audioContextRef.current = null;
    };
  }, []);

  const playClickSound = () => {
    const ctx = audioContextRef.current;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.1);
  };

  const handleClick = () => {
    playClickSound();
    onClick();
  };
  const Icon = isRecording ? (
    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
      <rect x="5" y="5" width="10" height="10" rx="1" />
    </svg>
  ) : (
    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
      <path d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4z" />
      <path d="M5.5 11.5a4.5 4.5 0 009 0H16a6 6 0 01-5 5.91V19H9v-1.59A6 6 0 014 13.5h1.5z" />
    </svg>
  );

  const baseClasses = 'relative flex items-center justify-center w-24 h-24 rounded-full text-white transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const colorClasses = isRecording 
    ? 'bg-red-600 hover:bg-red-700 focus:ring-red-400' 
    : theme === 'light'
      ? 'bg-indigo-500 hover:bg-indigo-600 focus:ring-indigo-300'
      : 'bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-400';

  return (
    <button onClick={handleClick} className={`${baseClasses} ${colorClasses}`} disabled={isLoading || disabled} title="Start/Stop recording (Spacebar)">
      {isLoading && (
         <div className="absolute inset-0 flex items-center justify-center">
            <svg className="animate-spin h-10 w-10 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
        </div>
      )}
      {!isLoading && (
        <>
            {isRecording && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>}
            <span className="relative z-10">{Icon}</span>
        </>
      )}
    </button>
  );
};

export default RecordButton;
