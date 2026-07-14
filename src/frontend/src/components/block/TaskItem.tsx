// components/block/TaskItem.tsx
"use client";

import { ChainagesArray } from '@/types/chainage';
import React, { useState, useEffect } from 'react';
import { Task } from '@/types/task';
import type { Crew } from '@/types/crew';

interface PositionedTask {
  x: number;
  y: number;
  task: Task;
}

interface TaskItemProps {
  task: PositionedTask;
  index: number;
  position: { x: number; y: number };
  isBeingDragged: boolean;
  onMouseDown: (e: React.MouseEvent<HTMLDivElement>, index: number) => void;
  onTouchStart: (e: React.TouchEvent<HTMLDivElement>, index: number) => void;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  meterScale: number;
  chainages: ChainagesArray | undefined;
  panelLength: number;
  crews?: Crew[];
  onWarningClick?: (taskIndex: number, position: { x: number; y: number }) => void;
  onAlertClick?: (taskIndex: number, position: { x: number; y: number }) => void;
  screenRes?: "2k" | "3k" | "4k";
  containerHeight?: number;
}

export const TaskItem = React.memo(({ 
  task, 
  index,
  position, 
  isBeingDragged, 
  onMouseDown,
  onTouchStart,
  onClick,
  meterScale,
  chainages = [],
  panelLength,
  crews = [],
  onWarningClick,
  onAlertClick,
  screenRes = "2k",
  containerHeight = window?.innerHeight
}: TaskItemProps) => {
  const [showWarningAnimation, setShowWarningAnimation] = useState(false);
  const [showAlertAnimation, setShowAlertAnimation] = useState(false);
  
  const getTaskItemSize = () => {
    switch (screenRes) {
      case "3k": return 64; // 3k:w-16 = 64px
      case "4k": return 96; // 4k:w-24 = 96px
      default: return 40;   // 2k:w-[40px] = 40px
    }
  };

  const getTaskCenterX = () => {
    const taskItemSize = getTaskItemSize();
    return task.x + (taskItemSize / 2);
  };

  // Calculate task position in meters for display
  const getTaskPositionInMeters = (useCurrentPosition = false) => {
    const taskCenterX = useCurrentPosition ? position.x + (getTaskItemSize() / 2) : getTaskCenterX();
    // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
    const buttonAreaOffset = 200;
    const adjustedTaskCenterX = taskCenterX - buttonAreaOffset;
    return Math.round((panelLength * meterScale - adjustedTaskCenterX) / meterScale);
  };

  // Function for determining whether the label should be above or below
  const shouldShowLabelAbove = () => {
    const viewportHeight = containerHeight || window.innerHeight;
    const taskItemSize = getTaskItemSize();
    const labelHeight = 40;
    
    const bottomThreshold = viewportHeight * 0.7;
    
    return position.y > bottomThreshold;
  };

  const isNearWarningThreshold = () => {
    if (chainages.length === 0 || task.task.is_complete) return false;
    
    const warningDistance = task.task.warning_distance;
    if (isNaN(warningDistance)) return false;
    
    // Find chainage with lowest starting_position (the last chainage)
    const lastChainage = chainages.reduce((prev, curr) => 
      curr.starting_position < prev.starting_position ? curr : prev
    );
    const chainagePositionMeters = panelLength - lastChainage.starting_position + lastChainage["length"];
    
    const taskCenterX = getTaskCenterX();
    // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
    const buttonAreaOffset = 200;
    const adjustedTaskCenterX = taskCenterX - buttonAreaOffset;
    const taskPositionMeters = adjustedTaskCenterX / meterScale;
    const distance = Math.abs(taskPositionMeters - chainagePositionMeters);

    return distance <= warningDistance || chainagePositionMeters > taskPositionMeters;
  };

  const isNearAlertThreshold = () => {
    if (chainages.length === 0 || task.task.is_complete) return false;
    
    const alertDistance = task.task.alarm_distance;
    if (isNaN(alertDistance)) return false;
    
    // Find chainage with lowest starting_position (the last chainage)
    const lastChainage = chainages.reduce((prev, curr) => 
      curr.starting_position < prev.starting_position ? curr : prev
    );
    const chainagePositionMeters = panelLength - lastChainage.starting_position + lastChainage["length"];
    
    const taskCenterX = getTaskCenterX();
    // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
    const buttonAreaOffset = 200;
    const adjustedTaskCenterX = taskCenterX - buttonAreaOffset;
    const taskPositionMeters = adjustedTaskCenterX / meterScale;
    const distance = Math.abs(taskPositionMeters - chainagePositionMeters);

    return distance <= alertDistance || chainagePositionMeters > taskPositionMeters;
  };

  const isWarning = isNearWarningThreshold();
  const isAlert = isNearAlertThreshold();

  useEffect(() => {
    if (isAlert) {
      setShowAlertAnimation(true);
      setShowWarningAnimation(false);
    } else if (isWarning) {
      setShowWarningAnimation(true);
      setShowAlertAnimation(false);
    } else {
      setShowWarningAnimation(false);
      setShowAlertAnimation(false);
    }
  }, [isWarning, isAlert]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    // Only trigger click if not being dragged
    if (!isBeingDragged) {
      onClick(e);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onMouseDown(e, index);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onTouchStart(e, index);
  };

  const handleAlertClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (onAlertClick) {
      const rect = e.currentTarget.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      onAlertClick(index, { x: centerX, y: centerY });
    }
  };

  const handleWarningClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (onWarningClick) {
      const rect = e.currentTarget.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      onWarningClick(index, { x: centerX, y: centerY });
    }
  };

  const isCompleted = task.task.is_complete;
  const showLabelAbove = shouldShowLabelAbove();

  const getTaskColor = () => {
    if (isCompleted && task.task.crew_completed_colour) {
      return task.task.crew_completed_colour;
    } else if (isCompleted && task.task.crew_completed && crews.length > 0) {
      const crew = crews.find(c => c.name === task.task.crew_completed);
      return crew ? crew.colour : '#80EF80';
    }
    // Default 
    return '#80EF80';
  };

  const taskColor = getTaskColor();

  const getBorderColor = () => {
    if (isAlert) return 'border-[#EF4444]';
    if (isWarning) return 'border-[#FB923C]';
    return 'border-white';
  };
  

  return (
    <div className="absolute" style={{ top: position.y, left: position.x }}>
      {/* Main Task Circle */}
      <div
        className={`
          group relative w-8 h-8 2k:w-[40px] 3k:h-16 4k:h-24 2k:h-[40px] 3k:w-16 4k:w-24 rounded-full shadow cursor-grab select-none
          transition-all duration-200 ease-out z-50
          ${isBeingDragged 
            ? 'cursor-grabbing shadow-2xl scale-110' 
            : 'hover:shadow-lg hover:scale-105'
          }
          ${isCompleted ? 'opacity-30' : ''}
          border-[4px] 3k:border-6 4k:border-8 ${getBorderColor()}
          ${(showAlertAnimation || showWarningAnimation) && !isBeingDragged ? 'animate-pulse-scale' : ''}
        `}
        style={{ 
          backgroundColor: isCompleted ? `${taskColor}` : taskColor,
          zIndex: isBeingDragged ? 50 : 20,
          boxShadow: isBeingDragged 
            ? '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)' 
            : undefined,
          willChange: isBeingDragged ? 'transform' : 'auto',
          transform: isBeingDragged ? 'translateZ(0)' : 'none',
          touchAction: 'none',
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onClick={handleClick}
      >
        {/* Task Name Label - Dinamis positioning */}
        <div 
          className={`
            absolute left-1/2 transform -translate-x-1/2 pointer-events-none
            ${showLabelAbove 
              ? 'bottom-full mb-2' 
              : 'top-full mt-2'
            }
          `}
        >
          <span 
            className={`
              text-[24px] font-medium select-none whitespace-nowrap
              ${isCompleted ? 'text-white/60' : 'text-white'}
              ${showLabelAbove ? 'drop-shadow-lg' : ''}
            `}
          >
            {task.task.name}
          </span>
        </div>

      </div>

      {/* Alert Icon */}
      {isAlert && (
        <div
          className={`
            absolute -top-2 -right-2 w-6 h-6 2k:w-6 2k:h-6 3k:w-8 3k:h-8 4k:w-12 4k:h-12 bg-[#EF4444] rounded-full 
            flex items-center justify-center cursor-pointer z-20
            shadow-lg hover:shadow-xl transition-all duration-200
            ${showAlertAnimation ? 'animate-bounce' : ''}
          `}
          onClick={handleAlertClick}
        >
          <span className="text-white text-sm font-bold">!</span>
        </div>
      )}

      {/* Warning Icon */}
      {isWarning && !isAlert && (
        <div
          className={`
            absolute -top-2 -right-2 w-6 h-6 2k:w-6 2k:h-6 3k:w-8 3k:h-8 4k:w-12 4k:h-12 bg-[#FB923C] rounded-full 
            flex items-center justify-center cursor-pointer z-20
            shadow-lg hover:shadow-xl transition-all duration-200
            ${showWarningAnimation ? 'animate-bounce' : ''}
          `}
          onClick={handleWarningClick}
        >
          <span className="text-white text-sm font-bold">!</span>
        </div>
      )}

      {/* Task Position Display - only show during drag */}
      {isBeingDragged && (
        <div
          className="absolute z-[60] bg-zinc-800 text-white px-2 py-1 rounded text-sm font-medium pointer-events-none"
          style={{ 
            left: '50%',
            top: '-40px',
            transform: 'translateX(-50%)',
          }}
        >
          {getTaskPositionInMeters(true)}m
        </div>
      )}

      <style jsx>{`
        @keyframes pulse-scale {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.1);
          }
        }
        
        .animate-pulse-scale {
          animation: pulse-scale 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
});

TaskItem.displayName = 'TaskItem';