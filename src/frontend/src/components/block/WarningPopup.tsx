"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { Task } from "@/types/task";

interface PositionedTask {
  x: number;
  y: number;
  task: Task;
}

interface WarningPopupProps {
  task: PositionedTask;
  taskId: string;
  position: { x: number; y: number };
  onClose: () => void;
  currentDistance: number;
}

export function WarningPopup({ 
  task, 
  taskId, 
  position, 
  onClose, 
  currentDistance 
}: WarningPopupProps) {
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popupRef.current && !popupRef.current.contains(target)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  const warningThreshold = task.task.warning_distance || 10;

  return (
    <div
      ref={popupRef}
      className="fixed z-50 bg-orange-100 text-gray-800 rounded-lg shadow-2xl border-2 border-[#FB923C] pt-4 pb-4 pl-4 pr-8 max-w-2xl"
      style={{ 
        top: position.y - 20, 
        left: position.x + 25,
        animation: 'slideIn 0.3s ease-out'
      }}
    >
      <div className="flex items-start space-x-3">
        <div className="w-8 h-8 bg-[#FB923C] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
          <AlertTriangle className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="font-bold text-lg mb-1 text-[#FB923C]">
            Warning! Your task must be completed immediately
          </h3>
          <p className="text-gray-600 mb-2">
            Task: <span className="font-semibold">{task.task.name}</span>
          </p>
          <p className="text-gray-600">
            The chainage is approaching {warningThreshold} meters threshold.
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Current distance: {currentDistance.toFixed(1)}m
          </p>
        </div>
      </div>
      
      <button
        onClick={onClose}
        className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-xl font-bold w-6 h-6 flex items-center justify-center"
      >
        ×
      </button>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}