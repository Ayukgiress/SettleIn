import { create } from 'zustand';

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: { id: string; email: string; name: string } | null;
  setAuth: (token: string, refreshToken: string, user: { id: string; email: string; name: string }) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  refreshToken: null,
  user: null,
  setAuth: (token, refreshToken, user) => set({ token, refreshToken, user }),
  clearAuth: () => set({ token: null, refreshToken: null, user: null }),
}));