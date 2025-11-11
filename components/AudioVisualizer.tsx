import React from 'react';
import { Theme } from '../types';

interface AudioVisualizerProps {
  audioLevel: number;
  theme: Theme;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ audioLevel, theme }) => {
  const barCount = 20;
  
  const themeColor = theme === 'light' ? '#a78bfa' : '#818cf8'; // Lighter purple for light theme, regular for dark

  return (
    <div className="flex justify-center items-center gap-1 h-10 w-full">
      {Array.from({ length: barCount }).map((_, i) => {
        const barHeight = Math.min(100, Math.max(5, (Math.sin((i / barCount) * Math.PI) * 100 * audioLevel * 2)));
        
        return (
          <div
            key={i}
            className="w-1.5 rounded-full"
            style={{
              height: `${barHeight}%`,
              backgroundColor: themeColor,
              transition: 'height 0.1s ease-out',
            }}
          />
        );
      })}
    </div>
  );
};

export default AudioVisualizer;
