import React, { useMemo } from 'react';
import { TranslationHistoryItem, Theme } from '../types';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: TranslationHistoryItem[];
  theme: Theme;
}

const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose, history, theme }) => {
  const stats = useMemo(() => {
    if (history.length === 0) {
      return {
        total: 0,
        topPairs: [],
        topSource: [],
        topTarget: [],
        activity: Array(7).fill(0),
      };
    }

    const pairCounts = new Map<string, number>();
    const sourceCounts = new Map<string, number>();
    const targetCounts = new Map<string, number>();
    const activity = Array(7).fill(0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    history.forEach(item => {
      // Top Pairs
      const pairKey = `${item.sourceLangName} → ${item.targetLangName}`;
      pairCounts.set(pairKey, (pairCounts.get(pairKey) || 0) + 1);

      // Top Source/Target
      sourceCounts.set(item.sourceLangName, (sourceCounts.get(item.sourceLangName) || 0) + 1);
      targetCounts.set(item.targetLangName, (targetCounts.get(item.targetLangName) || 0) + 1);
      
      // Activity
      const itemDate = new Date(item.timestamp);
      itemDate.setHours(0,0,0,0);
      const diffDays = Math.floor((today.getTime() - itemDate.getTime()) / (1000 * 3600 * 24));
      if (diffDays >= 0 && diffDays < 7) {
        activity[6 - diffDays]++;
      }
    });

    const sortAndSlice = (map: Map<string, number>) => Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);
    
    return {
      total: history.length,
      topPairs: sortAndSlice(pairCounts),
      topSource: sortAndSlice(sourceCounts),
      topTarget: sortAndSlice(targetCounts),
      activity,
    };
  }, [history]);

  if (!isOpen) return null;
  
  const themeClasses = {
    bg: theme === 'light' ? 'bg-white' : 'bg-gray-800',
    text: theme === 'light' ? 'text-gray-900' : 'text-white',
    secondaryText: theme === 'light' ? 'text-gray-600' : 'text-gray-400',
    barBg: theme === 'light' ? 'bg-gray-200' : 'bg-gray-700',
    barFill: 'bg-indigo-500',
    sectionBg: theme === 'light' ? 'bg-gray-50' : 'bg-gray-900',
  };

  const StatCard: React.FC<{ title: string, value: number | string }> = ({ title, value }) => (
    <div className={`p-4 rounded-lg ${themeClasses.sectionBg}`}>
        <p className={`text-sm ${themeClasses.secondaryText}`}>{title}</p>
        <p className={`text-2xl font-bold ${themeClasses.text}`}>{value}</p>
    </div>
  );

  const BarChart: React.FC<{ data: [string, number][], title: string }> = ({ data, title }) => (
    <div className={`p-4 rounded-lg ${themeClasses.sectionBg}`}>
        <h3 className={`font-semibold mb-3 ${themeClasses.text}`}>{title}</h3>
        <div className="space-y-2">
            {data.length > 0 ? data.map(([label, value]) => {
                const maxVal = data[0][1];
                return (
                    <div key={label} className="text-sm">
                        <div className="flex justify-between mb-1">
                            <span className={themeClasses.secondaryText}>{label}</span>
                            <span className={themeClasses.text}>{value}</span>
                        </div>
                        <div className={`h-2 rounded ${themeClasses.barBg}`}>
                            <div className={`h-2 rounded ${themeClasses.barFill}`} style={{ width: `${(value / maxVal) * 100}%` }}></div>
                        </div>
                    </div>
                )
            }) : <p className={`text-sm ${themeClasses.secondaryText}`}>Not enough data.</p>}
        </div>
    </div>
  );
  
  const ActivityChart: React.FC<{data: number[]}> = ({data}) => {
      const maxActivity = Math.max(...data, 1);
      return (
        <div className={`p-4 rounded-lg ${themeClasses.sectionBg}`}>
            <h3 className={`font-semibold mb-3 ${themeClasses.text}`}>Activity (Last 7 Days)</h3>
            <div className="flex justify-between items-end h-32 gap-2">
                {data.map((value, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center justify-end">
                        <div className={`w-full rounded-t ${themeClasses.barFill}`} style={{ height: `${(value / maxActivity) * 100}%` }}></div>
                        <span className={`text-xs mt-1 ${themeClasses.secondaryText}`}>{i === 6 ? 'Today' : `${6 - i}d`}</span>
                    </div>
                ))}
            </div>
        </div>
      );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className={`${themeClasses.bg} rounded-xl shadow-2xl p-6 w-full max-w-lg animate-fade-in max-h-[90vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className={`text-2xl font-bold ${themeClasses.text}`}>Statistics</h2>
          <button onClick={onClose} className={`p-2 rounded-full ${theme === 'light' ? 'hover:bg-gray-200' : 'hover:bg-gray-700'}`}>
            <svg className={`w-6 h-6 ${themeClasses.secondaryText}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                <StatCard title="Total Translations" value={stats.total} />
            </div>
            <ActivityChart data={stats.activity} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <BarChart data={stats.topSource} title="Top Source Languages" />
                <BarChart data={stats.topTarget} title="Top Target Languages" />
            </div>
            <BarChart data={stats.topPairs} title="Most Used Language Pairs" />
        </div>
      </div>
    </div>
  );
};

export default StatsModal;
