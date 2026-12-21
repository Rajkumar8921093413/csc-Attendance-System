import { useEffect, useRef } from 'react';

interface UseFormHotkeysOptions {
  isOpen: boolean;
  onSubmit: () => void;
  enabled?: boolean;
}

/**
 * Triggers `onSubmit` when pressing Ctrl+Enter or Cmd+Enter while the form is open and enabled.
 */
export function useFormHotkeys({ isOpen, onSubmit, enabled = true }: UseFormHotkeysOptions) {
  const onSubmitRef = useRef(onSubmit);

  useEffect(() => {
    onSubmitRef.current = onSubmit;
  }, [onSubmit]);

  useEffect(() => {
    if (!isOpen || !enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        onSubmitRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, enabled]);
}
