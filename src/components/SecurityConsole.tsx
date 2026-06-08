import React, { useEffect } from 'react';

export default function SecurityConsole() {
  useEffect(() => {
    // 1. Disable Right Click across entire context silently
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);

    // 2. Disable Keyboard shortcodes for inspect elements silently
    const handleKeyDown = (e: KeyboardEvent) => {
      // F12 key
      if (e.key === 'F12') {
        e.preventDefault();
      }
      // Ctrl+Shift+I (Chrome, Firefox, Safari)
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
      }
      // Ctrl+Shift+J (Console window)
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'j') {
        e.preventDefault();
      }
      // Ctrl+Shift+C (Inspect elements)
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
      }
      // Ctrl+U (View Source link)
      if (e.ctrlKey && e.key.toLowerCase() === 'u') {
        e.preventDefault();
      }
      // Ctrl+S (Save stream file protection)
      if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return null;
}
