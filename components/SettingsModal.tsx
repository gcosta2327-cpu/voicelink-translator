import React from 'react';
import { AppSettings, Theme, FontSize } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSettingsChange }) => {
  if (!isOpen) return null;

  const handleSettingChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  const themeClasses = {
    bg: settings.theme === 'light' ? 'bg-white' : 'bg-gray-800',
    text: settings.theme === 'light' ? 'text-gray-900' : 'text-white',
    secondaryText: settings.theme === 'light' ? 'text-gray-600' : 'text-gray-400',
    controlBg: settings.theme === 'light' ? 'bg-gray-100' : 'bg-gray-700',
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className={`${themeClasses.bg} rounded-xl shadow-2xl p-6 w-full max-w-md animate-fade-in`} onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className={`text-2xl font-bold ${themeClasses.text}`}>Settings</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-700">
            <svg className={`w-6 h-6 ${themeClasses.secondaryText}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="space-y-6">
          {/* Theme Setting */}
          <div className="flex items-center justify-between">
            <label className={`${themeClasses.text}`}>Theme</label>
            <div className={`flex p-1 rounded-lg ${themeClasses.controlBg}`}>
              <button onClick={() => handleSettingChange('theme', 'light')} className={`px-3 py-1 text-sm rounded-md ${settings.theme === 'light' ? 'bg-white text-gray-800 shadow' : ''}`}>Light</button>
              <button onClick={() => handleSettingChange('theme', 'dark')} className={`px-3 py-1 text-sm rounded-md ${settings.theme === 'dark' ? 'bg-gray-600 text-white shadow' : ''}`}>Dark</button>
            </div>
          </div>
          
          {/* Font Size Setting */}
          <div className="flex items-center justify-between">
            <label className={`${themeClasses.text}`}>Font Size</label>
            <div className={`flex p-1 rounded-lg ${themeClasses.controlBg}`}>
              {(['small', 'medium', 'large'] as FontSize[]).map(size => (
                  <button key={size} onClick={() => handleSettingChange('fontSize', size)} className={`px-3 py-1 text-sm rounded-md capitalize ${settings.fontSize === size ? `${settings.theme === 'light' ? 'bg-white text-gray-800' : 'bg-gray-600 text-white'} shadow` : ''}`}>{size}</button>
              ))}
            </div>
          </div>
          
          {/* Speech Rate Setting */}
          <div className="flex flex-col">
            <label className={`${themeClasses.text} mb-2`}>Speech Speed ({settings.speechRate.toFixed(1)}x)</label>
            <input type="range" min="0.5" max="2" step="0.1" value={settings.speechRate} onChange={(e) => handleSettingChange('speechRate', parseFloat(e.target.value))} className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"/>
          </div>

          {/* Toggles */}
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className={`text-sm font-semibold uppercase tracking-wide ${themeClasses.secondaryText}`}>Modes</h3>
              <div className="flex items-start justify-between gap-4 rounded-lg border border-gray-700/50 p-3">
                <div className="max-w-xs">
                  <span className={`${themeClasses.text} font-semibold`}>Offline Mode</span>
                  <p className={`text-sm mt-1 leading-snug ${themeClasses.secondaryText}`}>
                    Use the built-in phrasebook when connectivity is limited. Works best for English ↔ Spanish/Portuguese.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer mt-1" aria-label="Toggle offline mode">
                  <input
                    type="checkbox"
                    checked={settings.offlineMode}
                    onChange={(e) => handleSettingChange('offlineMode', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-600 rounded-full peer peer-checked:bg-indigo-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className={`text-sm font-semibold uppercase tracking-wide ${themeClasses.secondaryText}`}>Playback</h3>
              <div className="flex items-center justify-between">
                <span className={`${themeClasses.text}`}>Auto-play Translation</span>
                <label className="relative inline-flex items-center cursor-pointer" aria-label="Toggle auto-play translation">
                  <input type="checkbox" checked={settings.autoPlayTranslation} onChange={(e) => handleSettingChange('autoPlayTranslation', e.target.checked)} className="sr-only peer" />
                  <div className="w-11 h-6 bg-gray-600 rounded-full peer peer-checked:bg-indigo-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className={`text-sm font-semibold uppercase tracking-wide ${themeClasses.secondaryText}`}>Conversation</h3>
              <div className="flex items-center justify-between">
                <span className={`${themeClasses.text}`}>Conversation Mode</span>
                <label className="relative inline-flex items-center cursor-pointer" aria-label="Toggle conversation mode">
                  <input type="checkbox" checked={settings.conversationMode} onChange={(e) => handleSettingChange('conversationMode', e.target.checked)} className="sr-only peer" />
                  <div className="w-11 h-6 bg-gray-600 rounded-full peer peer-checked:bg-indigo-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                </label>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
