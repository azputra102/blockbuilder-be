// components/ui/alert.tsx
"use client";

import { useState, useEffect } from "react";
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertType = "success" | "error" | "warning" | "info";

interface AlertProps {
  type?: AlertType;
  title: string;
  message?: string;
  isVisible: boolean;
  onClose: () => void;
  autoClose?: boolean;
  autoCloseDelay?: number;
  position?: "top-right" | "top-left" | "top-center" | "bottom-right" | "bottom-left" | "bottom-center";
  className?: string;
}

const alertIcons = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const alertStyles = {
  success: {
    container: "bg-green-50 border-green-200 text-green-800",
    icon: "text-green-600",
    closeButton: "text-green-600 hover:text-green-800",
  },
  error: {
    container: "bg-red-50 border-red-200 text-red-800",
    icon: "text-red-600",
    closeButton: "text-red-600 hover:text-red-800",
  },
  warning: {
    container: "bg-yellow-50 border-yellow-200 text-yellow-800",
    icon: "text-yellow-600",
    closeButton: "text-yellow-600 hover:text-yellow-800",
  },
  info: {
    container: "bg-blue-50 border-blue-200 text-blue-800",
    icon: "text-blue-600",
    closeButton: "text-blue-600 hover:text-blue-800",
  },
};

const positionStyles = {
  "top-right": "top-4 right-4",
  "top-left": "top-4 left-4",
  "top-center": "top-4 left-1/2 transform -translate-x-1/2",
  "bottom-right": "bottom-4 right-4",
  "bottom-left": "bottom-4 left-4",
  "bottom-center": "bottom-4 left-1/2 transform -translate-x-1/2",
};

export function Alert({
  type = "info",
  title,
  message,
  isVisible,
  onClose,
  autoClose = true,
  autoCloseDelay = 5000,
  position = "bottom-right",
  className,
}: AlertProps) {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setIsAnimating(true);
      
      if (autoClose) {
        const timer = setTimeout(() => {
          handleClose();
        }, autoCloseDelay);

        return () => clearTimeout(timer);
      }
    }
  }, [isVisible, autoClose, autoCloseDelay]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(() => {
      onClose();
    }, 300); // Animation duration
  };

  if (!isVisible && !isAnimating) return null;

  const Icon = alertIcons[type];
  const styles = alertStyles[type];

  return (
    <div
      className={cn(
        "fixed z-[9999] transition-all duration-300 ease-in-out",
        positionStyles[position],
        isAnimating && isVisible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-2 scale-95"
      )}
    >
      <div
        className={cn(
          "flex items-start space-x-3 p-2 rounded-lg border shadow-lg min-w-[320px] max-w-md",
          "2k:p-4 2k:min-w-[400px] 2k:max-w-lg 2k:rounded-xl",
          "3k:p-4 3k:min-w-[480px] 3k:max-w-xl 3k:rounded-2xl", 
          "4k:p-6 4k:min-w-[560px] 4k:max-w-2xl 4k:rounded-3xl",
          styles.container,
          className
        )}
      >
        {/* Content */}
        <div className="flex-1 min-w-0">
          <h4
            className={cn(
              "font-medium text-sm",
              "2k:text-base",
              "3k:text-xl",
              "4k:text-4xl"
            )}
          >
            {title}
          </h4>
          {message && (
            <p
              className={cn(
                "mt-1 text-sm opacity-90",
                "2k:text-base",
                "3k:text-xl",
                "4k:text-4xl"
              )}
            >
              {message}
            </p>
          )}
        </div>

        {/* Close Button */}
        <button
          onClick={handleClose}
          className={cn(
            "flex-shrink-0 p-1 rounded-md transition-colors",
            "2k:p-1.5",
            "3k:p-2",
            "4k:p-2.5",
            styles.closeButton
          )}
        >
          <X
            className={cn(
              "w-4 h-4",
              "2k:w-5 2k:h-5",
              "3k:w-6 3k:h-6",
              "4k:w-7 4k:h-7"
            )}
          />
        </button>
      </div>
    </div>
  );
}