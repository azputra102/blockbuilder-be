'use client';

import React from 'react';
import { Segment } from '@/types/segment';
import { Crew } from '@/types/crew';

interface ChainageItemProps {
  segment: Segment;
  index: number;
  position: { x: number; y: number };
  width: number;
  isBeingDragged: boolean;
  isLastSegment: boolean;
  isSelected?: boolean;
  onClick: (e: React.MouseEvent<HTMLDivElement>, segment: Segment) => void;
  onResizeHandleMouseDown: (e: React.MouseEvent<HTMLDivElement>, segmentId: string) => void;
  onResizeHandleTouchStart: (e: React.TouchEvent<HTMLDivElement>, segmentId: string) => void;
  meterScale: number;
  panelLength: number;
  resizeHandlePosition: { x: number; y: number };
  currentLength: number;
  pillarPosition: number;
  crews?: Crew[];
}

export const ChainageItem = React.memo(({ 
  segment, 
  position, 
  width,
  isBeingDragged, 
  isLastSegment,
  isSelected = false,
  onClick,
  onResizeHandleMouseDown,
  onResizeHandleTouchStart,
  resizeHandlePosition,
  currentLength,
  pillarPosition,
  crews = []
}: ChainageItemProps) => {
  
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    // Allow selection for any segment (not only last) to inspect details
    if (!isBeingDragged) {
      onClick(e, segment);
    }
  };

  const handleResizeHandleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onResizeHandleMouseDown(e, segment.chainage_id);
  };

  const handleResizeHandleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onResizeHandleTouchStart(e, segment.chainage_id);
  };

  // Get crew color for this segment
  const getSegmentColor = () => {
    if (crews.length > 0 && segment.crew_id) {
      const crew = crews.find((c: Crew) => c.crew_id === segment.crew_id);
      if (crew) {
        return crew.colour;
      }
    }
    return '#6366f1'; // Default purple color
  };

  const segmentColor = getSegmentColor();
  
  // Make color transparent by default, solid when selected
  const getTransparentColor = (color: string) => {
    // Convert hex to rgba with transparency
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    return `rgba(${r}, ${g}, ${b}, 0.3)`; // 30% opacity
  };
  
  const transparentColor = getTransparentColor(segmentColor);

  return (
    <>
      {/* Main Segment Bar */}
      <div
        className={`
          absolute top-0 bottom-0 segment-item
          ${isLastSegment ? 'cursor-pointer' : ''}
          transition-all duration-200
          ${isLastSegment && isSelected ? 'ring-2 ring-white ring-opacity-50' : ''}
          ${isBeingDragged ? 'shadow-lg ring-2 ring-white ring-opacity-75' : ''}
        `}
        style={{ 
          width: `${width}px`,
          left: `${position.x}px`,
          zIndex: isBeingDragged ? 20 : (isLastSegment ? 15 : 12), // Higher z-index for last segment to ensure clickability
          backgroundColor: isBeingDragged 
            ? segmentColor 
            : (isLastSegment && isSelected) 
              ? segmentColor 
              : transparentColor,
          opacity: isBeingDragged ? 1 : undefined,
          pointerEvents: 'auto',
        }}
        onClick={handleClick}
      >
        {/* Segment length indicator */}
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

      {/* Resize Handle - only for the last segment, show when selected or dragging */}
      {isLastSegment && (isSelected || isBeingDragged) && (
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
          {/* Resize handle visual indicator */}
          <div 
            className={`
              w-2 h-12 rounded-full shadow-md
              transition-all duration-200
              ${isBeingDragged ? 'opacity-100 scale-110' : 'opacity-70 hover:opacity-90'}
            `}
            style={{
              backgroundColor: '#ffffff', // Always white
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
            left: `${resizeHandlePosition.x - 36}px`, // align with panel popup offset
            top: `${resizeHandlePosition.y - 36}px`,
            minWidth: '52px',
            textAlign: 'center',
          }}
        >
          {pillarPosition}m
        </div>
      )}
    </>
  );
});

ChainageItem.displayName = 'ChainageItem';

