
import { User } from "../types";

// Simulated backend delay
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export const authService = {
  login: async (name: string = "Guest Researcher"): Promise<User> => {
    await delay(800);
    const guestUser: User = {
      id: Math.random().toString(36).substr(2, 9),
      email: "guest@heritage.org",
      name: name.trim() || "Guest Researcher"
    };
    
    localStorage.setItem("heritage_user", JSON.stringify(guestUser));
    localStorage.setItem("heritage_token", "open-access-token");
    return guestUser;
  },

  logout: () => {
    localStorage.removeItem("heritage_user");
    localStorage.removeItem("heritage_token");
  },

  getCurrentUser: (): User | null => {
    const userStr = localStorage.getItem("heritage_user");
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem("heritage_token");
  }
};
