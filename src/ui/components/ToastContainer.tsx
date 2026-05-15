import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Toaster } from '@/ui/components/sonner';
import { useGameStore } from '@/store/gameStore';
import type { Toast } from '@/core/types';

/**
 * Mounts the sonner Toaster once and listens to the store's toasts[] array.
 * Each new entry triggers a sonner notification, then is dismissed from store
 * to keep the queue bounded.
 */
export function ToastContainer() {
  const { t } = useTranslation();
  const seenIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const unsubscribe = useGameStore.subscribe(
      (s) => s.toasts,
      (toasts) => {
        for (const tt of toasts) {
          if (seenIds.current.has(tt.id)) continue;
          seenIds.current.add(tt.id);
          render(tt, t);
          // Schedule cleanup so the store's queue stays small
          window.setTimeout(() => {
            useGameStore.getState().dismissToast(tt.id);
            seenIds.current.delete(tt.id);
          }, 6000);
        }
      },
    );
    return unsubscribe;
  }, [t]);

  return <Toaster />;
}

function render(toastData: Toast, translate: (key: string, params?: Record<string, unknown>) => string) {
  const title = translate(toastData.title, toastData.params);
  const description =
    toastData.description !== undefined
      ? toastData.rawDescription
        ? toastData.description
        : translate(toastData.description, toastData.params)
      : undefined;

  const opts = description ? { description } : undefined;
  switch (toastData.type) {
    case 'success':
      toast.success(title, opts);
      break;
    case 'warning':
      toast.warning(title, opts);
      break;
    case 'error':
      toast.error(title, opts);
      break;
    case 'info':
    default:
      toast.info(title, opts);
      break;
  }
}
