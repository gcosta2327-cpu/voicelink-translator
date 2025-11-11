import React from 'react';
import { Language, Theme } from '../types';

interface LanguageSelectorProps {
  id: string;
  label: string;
  languages: Language[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  theme: Theme;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({ id, label, languages, value, onChange, disabled, theme }) => {
  const themeClasses = theme === 'light' 
    ? 'bg-gray-100 border-gray-300 text-gray-900 focus:ring-indigo-500 focus:border-indigo-500'
    : 'bg-gray-700 border-gray-600 text-white focus:ring-indigo-500 focus:border-indigo-500';

  return (
    <div className="flex flex-col w-full">
      <label htmlFor={id} className={`text-sm font-medium mb-1 ${theme === 'light' ? 'text-gray-600' : 'text-gray-400'}`}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`${themeClasses} text-sm rounded-lg block w-full p-2.5 disabled:opacity-50 transition-colors duration-300`}
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default LanguageSelector;
