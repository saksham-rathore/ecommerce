import { create } from 'zustand';

interface ToastState {
  visible: boolean;
  sequence: number;
  title: string;
  subtitle: string;
  image?: string;
  showToast: (title: string, subtitle: string, image?: string) => void;
  hideToast: () => void;
}

let timer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  visible: false,
  sequence: 0,
  title: '',
  subtitle: '',
  image: undefined,

  showToast: (title, subtitle, image) => {
    if (timer) clearTimeout(timer);
    set((state) => ({ visible: true, sequence: state.sequence + 1, title, subtitle, image }));
    timer = setTimeout(() => {
      set({ visible: false });
    }, 2800);
  },

  hideToast: () => {
    if (timer) clearTimeout(timer);
    set({ visible: false });
  },
}));
