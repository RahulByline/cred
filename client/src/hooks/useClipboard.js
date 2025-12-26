import { useState, useCallback, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export const useClipboard = () => {
  const [copied, setCopied] = useState(false);
  const { settings } = useAuth();
  const timeoutRef = useRef(null);
  const clearTimeoutRef = useRef(null);

  const copyToClipboard = useCallback(async (text, label = 'Text') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(`${label} copied to clipboard`);

      // Reset copied state after 2 seconds
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopied(false), 2000);

      // Auto-clear clipboard after configured time
      if (settings.clipboardClearSeconds > 0) {
        if (clearTimeoutRef.current) clearTimeout(clearTimeoutRef.current);
        clearTimeoutRef.current = setTimeout(async () => {
          try {
            await navigator.clipboard.writeText('');
            toast('Clipboard cleared for security', { icon: '🔒', duration: 2000 });
          } catch (e) {
            // Ignore clipboard clear errors
          }
        }, settings.clipboardClearSeconds * 1000);
      }

      return true;
    } catch (error) {
      toast.error('Failed to copy to clipboard');
      return false;
    }
  }, [settings.clipboardClearSeconds]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (clearTimeoutRef.current) clearTimeout(clearTimeoutRef.current);
    };
  }, []);

  return { copied, copyToClipboard };
};

export default useClipboard;








