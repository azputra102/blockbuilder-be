// components/providers/AlertProvider.tsx
"use client";

import { createContext, useContext, ReactNode } from "react";
import { useAlert } from "@/hooks/useAlert";
import { Alert } from "@/components/ui/alert";

interface AlertContextType {
  showSuccess: (title: string, message?: string) => void;
  showError: (title: string, message?: string) => void;
  showWarning: (title: string, message?: string) => void;
  showInfo: (title: string, message?: string) => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export function AlertProvider({ children }: { children: ReactNode }) {
  const {
    alert,
    hideAlert,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  } = useAlert();

  return (
    <AlertContext.Provider value={{
      showSuccess,
      showError,
      showWarning,
      showInfo,
    }}>
      {children}
      <Alert
        type={alert.type}
        title={alert.title}
        message={alert.message}
        isVisible={alert.isVisible}
        onClose={hideAlert}
        autoClose={alert.autoClose}
        autoCloseDelay={alert.autoCloseDelay}
      />
    </AlertContext.Provider>
  );
}

export function useAlertContext() {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error("useAlertContext must be used within AlertProvider");
  }
  return context;
}