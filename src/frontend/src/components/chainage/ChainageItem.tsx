'use client';

import React from 'react';
import { Chainage } from '@/types/chainage';
import { Crew } from '@/types/crew';

interface ChainageItemProps {
  chainage: Chainage;
  index: number;
  position: { x: number; y: number };
  width: number;
  isBeingDragged: boolean;
  isLastChainage: boolean;
  isSelected?: boolean;
  onMouseDown: (e: React.MouseEvent<HTMLDivElement>, chainageId: string) => void;
  onTouchStart: (e: React.TouchEvent<HTMLDivElement>, chainageId: string) => void;
  onClick: (e: React.MouseEvent<HTMLDivElement>, chainage: Chainage) => void;
  onResizeHandleMouseDown: (e: React.MouseEvent<HTMLDivElement>, chainageId: string) => void;
  onResizeHandleTouchStart: (e: React.TouchEvent<HTMLDivElement>, chainageId: string) => void;
  meterScale: number;
  panelLength: number;
  resizeHandlePosition: { x: number; y: number };
  currentLength: number;
  pillarPosition: number;
  crews?: Crew[];
  chainageMode?: 'standard' | 'by-crew';
}

export const ChainageItem = React.memo(({ 
  chainage, 
  position, 
  width,
  isBeingDragged, 
  isLastChainage,
  isSelected = false,
  onClick,
  onResizeHandleMouseDown,
  onResizeHandleTouchStart,
  resizeHandlePosition,
  currentLength,
  pillarPosition,
  crews = [],
  chainageMode = 'standard'
}: ChainageItemProps) => {
  
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    // Only allow selection for the last chainage
    if (!isBeingDragged && isLastChainage) {
      onClick(e, chainage);
    }
  };



  const handleResizeHandleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onResizeHandleMouseDown(e, chainage.chainage_id);
  };

  const handleResizeHandleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onResizeHandleTouchStart(e, chainage.chainage_id);
  };

  // Determine chainage color based on mode
  const getChainageColor = () => {
    if (chainageMode === 'by-crew') {
      
      if (crews.length > 0) {
        // Try to find crew by crew_completed first (could be ID or name)
        if (chainage.crew_completed) {
          // Try to find by crew_id first, then by name
          let crew = crews.find(c => c.crew_id === chainage.crew_completed);
          if (!crew) {
            crew = crews.find(c => c.name === chainage.crew_completed);
          }
          
          if (crew) {
            return crew.colour;
          }
        }
        
        // Fallback: use crew color based on chainage ID hash
        const chainageIdHash = chainage.chainage_id.split('').reduce((a, b) => {
          a = ((a << 5) - a) + b.charCodeAt(0);
          return a & a;
        }, 0);
        const crewIndex = Math.abs(chainageIdHash) % crews.length;
        const fallbackCrew = crews[crewIndex];
        return fallbackCrew.colour;
      }
    }
    
    return '#f97316';
  };

  const chainageColor = getChainageColor();
  
  // Make color transparent by default, solid when selected
  const getTransparentColor = (color: string) => {
    // Convert hex to rgba with transparency
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    return `rgba(${r}, ${g}, ${b}, 0.3)`; // 30% opacity
  };
  
  const transparentColor = getTransparentColor(chainageColor);

  return (
    <>
      {/* Main Chainage Bar */}
      <div
        className={`
          absolute z-[10] top-0 bottom-0 chainage-item
          ${isLastChainage ? 'cursor-pointer' : ''}
          transition-all duration-200
          ${isLastChainage && isSelected ? 'ring-2 ring-white ring-opacity-50' : ''}
          ${isBeingDragged ? 'shadow-lg ring-2 ring-white ring-opacity-75' : ''}
        `}
        style={{ 
          width: `${width}px`,
          left: `${position.x}px`,
          zIndex: isBeingDragged ? 20 : 12,
          backgroundColor: isBeingDragged 
            ? chainageColor 
            : (isLastChainage && isSelected) 
              ? chainageColor 
              : transparentColor,
          opacity: isBeingDragged ? 1 : undefined, 
        }}
        onClick={handleClick}
      >
        {/* Chainage length indicator */}
        <div 
          className={`
            absolute bottom-1 left-1/2 transform -translate-x-1/2
            text-xs font-medium text-white opacity-0
            transition-opacity duration-200
            hover:opacity-100
          `}
        >
          {Math.round(currentLength)}m
        </div>
      </div>

      {/* Resize Handle - only for the last chainage */}
      {isLastChainage && (
        <div
          className={`
            absolute z-[15] cursor-ew-resize
            transition-all duration-200
            flex items-center justify-center
            hover:scale-110 active:scale-105
            ${isBeingDragged ? 'scale-110 shadow-lg' : ''}
          `}
          style={{ 
            left: `${resizeHandlePosition.x - 8}px`, 
            top: `${resizeHandlePosition.y}px`,
            width: '16px', 
            height: '100%',
            zIndex: isBeingDragged ? 50 : 15,
            backgroundColor: 'transparent', 
          }}
          onMouseDown={handleResizeHandleMouseDown}
          onTouchStart={handleResizeHandleTouchStart}
        >
          {/* Resize handle visual indicator - more prominent */}
          <div 
            className={`
              w-2 h-12 rounded-full shadow-md
              transition-all duration-200
              ${isBeingDragged ? 'opacity-100 scale-110' : 'opacity-70 hover:opacity-90'}
            `}
            style={{
              backgroundColor: (isLastChainage && isSelected) ? chainageColor : '#ffffff',
              boxShadow: isBeingDragged ? '0 0 8px rgba(255,255,255,0.6)' : undefined,
            }}
          />
        </div>
      )}

      {/* Pillar Position Display - only show during drag */}
      {isBeingDragged && (
        <div
          className="absolute z-[60] bg-zinc-800 text-white px-2 py-1 rounded text-sm font-medium pointer-events-none"
          style={{ 
            left: `${resizeHandlePosition.x - 20}px`,
            top: `${resizeHandlePosition.y - 30}px`,
          }}
        >
          {pillarPosition}m
        </div>
      )}
    </>
  );
});

ChainageItem.displayName = 'ChainageItem';
