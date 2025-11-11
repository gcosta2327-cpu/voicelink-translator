import { useEffect } from 'react';

interface ShortcutCallbacks {
  onSpace: () => void;
  onCtrlT: () => void;
  onCtrlS: () => void;
  onEscape: () => void;
}

export const useKeyboardShortcuts = (callbacks: ShortcutCallbacks) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      
      // Don't trigger shortcuts if user is typing in an input/textarea
      if (['INPUT', 'TEXTAREA'].includes(target.tagName)) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        callbacks.onSpace();
      } else if (e.ctrlKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        callbacks.onCtrlT();
      } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        callbacks.onCtrlS();
      } else if (e.key === 'Escape') {
        callbacks.onEscape();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [callbacks]);
};
