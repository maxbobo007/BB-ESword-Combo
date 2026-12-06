import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

interface Handlers {
  onLetter: (letter: string) => void;
  onDelete: () => void;
  onEnter: () => void;
  enabled?: boolean;
}

// 电脑/网页端的实体键盘：字母、退格、回车。中文输入法组字时忽略。
export const usePhysicalKeyboard = ({ onLetter, onDelete, onEnter, enabled = true }: Handlers) => {
  const ref = useRef({ onLetter, onDelete, onEnter });
  useEffect(() => {
    ref.current = { onLetter, onDelete, onEnter };
  });
  useEffect(() => {
    if (!enabled || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.key === 'Process' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        ref.current.onDelete();
      } else if (e.key === 'Enter') {
        if (t && t.getAttribute('role') === 'button') return;
        e.preventDefault();
        ref.current.onEnter();
      } else if (/^[a-zA-ZñÑáéíóúüÁÉÍÓÚÜ]$/.test(e.key)) {
        ref.current.onLetter(e.key.toUpperCase());
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [enabled]);
};
