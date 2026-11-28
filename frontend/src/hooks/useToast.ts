import { useAppStore } from '@/store/useAppStore';

export function useToast() {
  const showToast = useAppStore((s) => s.showToast);
  const hideToast = useAppStore((s) => s.hideToast);
  return { showToast, hideToast };
}
