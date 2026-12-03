import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Profile, AuthState } from "./types";

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      profile: null,
      isLoading: false,

      setAuth: (token: string, profile: Profile) => {
        localStorage.setItem("visman_token", token);
        set({ token, profile });
      },

      clearAuth: () => {
        localStorage.removeItem("visman_token");
        localStorage.removeItem("visman_profile");
        set({ token: null, profile: null });
        window.location.replace("/login");
      },
    }),
    {
      name: "visman-auth",
      partialize: (state) => ({ token: state.token, profile: state.profile }),
    }
  )
);
