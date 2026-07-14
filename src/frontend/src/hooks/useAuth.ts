// src/hooks/useAuth.ts
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { login as loginService } from "@/services/userService";
import { User } from "@/types/user";
import { updateSDKAuthToken } from "@/lib/blockbuilder-client";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const router = useRouter();

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const userData: User = JSON.parse(storedUser);
        setUser(userData);
        // Update SDK auth token jika user sudah login
        updateSDKAuthToken();
      }
    } catch (error) {
      console.error("Error loading user session:", error);
      localStorage.removeItem("user");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (username: string, password: string) => {
    setIsAuthenticating(true);
    try {
      const userData = await loginService({ username, password });
      setUser(userData);

      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("token", JSON.stringify(userData.token));
      
      // Update SDK auth token setelah login berhasil
      // Ini memastikan semua request berikutnya menggunakan token yang baru
      updateSDKAuthToken();
      
      router.push("/dashboard");
    } catch (error: any) {
      console.error("Login failed:", error?.response?.data || error.message);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    // Update SDK untuk clear auth token
    updateSDKAuthToken();
    router.push("/login");
  };

  return {
    user,
    login,
    logout,
    isLoading: isLoading || isAuthenticating,
  };
}

// Dummy AuthProvider
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return children;
}
