// hooks/useAlert.ts
"use client";

import { useState, useCallback } from "react";
import { AlertType } from "@/components/ui/alert";

interface ShowAlertParams {
  type?: AlertType;
  title: string;
  message?: string;
  autoClose?: boolean;
  autoCloseDelay?: number;
}

export function useAlert() {
  const [alert, setAlert] = useState<{
    isVisible: boolean;
    type: AlertType;
    title: string;
    message?: string;
    autoClose: boolean;
    autoCloseDelay: number;
  }>({
    isVisible: false,
    type: "info",
    title: "",
    message: "",
    autoClose: true,
    autoCloseDelay: 5000,
  });

  const showAlert = useCallback(({
    type = "info",
    title,
    message,
    autoClose = true,
    autoCloseDelay = 5000,
  }: ShowAlertParams) => {
    setAlert({
      isVisible: true,
      type,
      title,
      message,
      autoClose,
      autoCloseDelay,
    });
  }, []);

  const hideAlert = useCallback(() => {
    setAlert(prev => ({
      ...prev,
      isVisible: false,
    }));
  }, []);

  const showSuccess = useCallback((title: string, message?: string) => {
    showAlert({ type: "success", title, message });
  }, [showAlert]);

  const showError = useCallback((title: string, message?: string) => {
    showAlert({ type: "error", title, message });
  }, [showAlert]);

  const showWarning = useCallback((title: string, message?: string) => {
    showAlert({ type: "warning", title, message });
  }, [showAlert]);

  const showInfo = useCallback((title: string, message?: string) => {
    showAlert({ type: "info", title, message });
  }, [showAlert]);

  return {
    alert,
    showAlert,
    hideAlert,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  };
}