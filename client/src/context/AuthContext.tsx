
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import api from "../lib/api";

import type {
  AuthResponse,
  CurrentUserResponse,
  User,
} from "../types/auth";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isSessionUnavailable: boolean;
  retrySession: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string
  ) => Promise<User>;
  updateUser: (updates: Partial<User>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionUnavailable, setIsSessionUnavailable] = useState(false);

  const restoreSession = useCallback(async (): Promise<void> => {
    const token = localStorage.getItem("finora_token");

    if (!token) {
      setUser(null);
      setIsSessionUnavailable(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsSessionUnavailable(false);

    try {
      const response = await api.get<CurrentUserResponse>("/auth/me");
      setUser(response.data.data.user);
    } catch (error: unknown) {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;

      if (status === 401) {
        localStorage.removeItem("finora_token");
        queryClient.clear();
        setUser(null);
        setIsSessionUnavailable(false);
      } else {
        setUser(null);
        setIsSessionUnavailable(true);
        console.error("Session restoration failed:", error);
      }
    } finally {
      setIsLoading(false);
    }
  }, [queryClient]);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const response = await api.post<AuthResponse>("/auth/login", {
        email,
        password,
      });

      const { user: loggedInUser, token } = response.data.data;

      queryClient.clear();
      localStorage.setItem("finora_token", token);
      setUser(loggedInUser);
      setIsSessionUnavailable(false);

      return loggedInUser;
    },
    [queryClient]
  );

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<User> => {
      const response = await api.post<AuthResponse>("/auth/register", {
        name,
        email,
        password,
      });

      const { user: registeredUser, token } = response.data.data;

      queryClient.clear();
      localStorage.setItem("finora_token", token);
      setUser(registeredUser);
      setIsSessionUnavailable(false);

      return registeredUser;
    },
    [queryClient]
  );

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser((currentUser) => {
      if (!currentUser) return currentUser;

      return {
        ...currentUser,
        ...updates,
        profile: updates.profile
          ? { ...currentUser.profile, ...updates.profile }
          : currentUser.profile,
      };
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("finora_token");
    queryClient.clear();
    setUser(null);
    setIsSessionUnavailable(false);
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isSessionUnavailable,
        retrySession: restoreSession,
        login,
        register,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
