import axios from "axios";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/api/organization";
import { queryKeys } from "@/api/queryKeys";
import type { EmployeProfile, LoginPayload } from "@/api/types";

interface AuthContextValue {
  user: EmployeProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<EmployeProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: queryKeys.auth,
    queryFn: async () => {
      try {
        return await authApi.me();
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          return null;
        }
        throw error;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const login = useCallback(
    async (payload: LoginPayload) => {
      const profile = await authApi.login(payload);
      queryClient.setQueryData(queryKeys.auth, profile);
      await queryClient.invalidateQueries();
      return profile;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Même si le serveur est injoignable, on purge la session locale.
    } finally {
      // On conserve la requête « me » et on la vide explicitement : un
      // queryClient.clear() supprimerait aussi cette clé et laisserait les
      // composants montés sur un profil périmé, empêchant la redirection.
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== queryKeys.auth[0],
      });
      queryClient.setQueryData(queryKeys.auth, null);
    }
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.auth });
  }, [queryClient]);

  useEffect(() => {
    const handleExpired = () => {
      queryClient.setQueryData(queryKeys.auth, null);
    };
    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, [queryClient]);

  const user = meQuery.data ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading: meQuery.isPending,
      isAuthenticated: user !== null,
      login,
      logout,
      refreshUser,
    }),
    [user, meQuery.isPending, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé dans un AuthProvider.");
  }
  return context;
}
