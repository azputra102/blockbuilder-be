'use client';

import React, { useMemo } from 'react';
import { Segment } from '@/types/segment';
import { Crew } from '@/types/crew';
import { ChainageItem } from './ChainageItem';
import { AddChainageDialog } from './AddChainageDialog';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

interface MonorailProps {
  segments: Segment[];
  panelLength: number;
  meterScale: number;
  crews?: Crew[];
  isDragging: boolean;
  draggedSegmentId: string | null;
  getDraggedLength: (segmentId: string) => number;
  getResizeHandlePosition: (segmentId: string) => { x: number; y: number };
  getPillarPosition: (segmentId: string) => number;
  onSegmentClick: (e: React.MouseEvent<HTMLDivElement>, segment: Segment) => void;
  onResizeHandleMouseDown: (e: React.MouseEvent<HTMLDivElement>, segmentId: string) => void;
  onResizeHandleTouchStart: (e: React.TouchEvent<HTMLDivElement>, segmentId: string) => void;
  selectedSegmentId: string | null;
  showAddSegmentDialog: boolean;
  onAddSegmentClick: () => void;
  onCloseAddSegmentDialog: () => void;
  onSaveSegment?: () => void;
  justDragged?: boolean;
  pendingSegment?: Segment | null; // Segment yang baru dibuat tapi belum di-save
  onSegmentCreated?: (segment: Segment) => void; // Callback when segment is created
  showAddButton?: boolean; // Show + button after clicking Add from detail popup
  addDialogPosition?: { x: number; y: number } | null; // Position for AddSegmentDialog
  onMonorailTrackClick?: (e: React.MouseEvent<HTMLDivElement>) => void; // Handler for clicking on monorail track
  segmentStartingPosition?: number | null; // Starting position from track click
  segmentLength?: number | null; // Length from track click
}

export function Monorail({
  segments,
  panelLength,
  meterScale,
  crews = [],
  isDragging,
  draggedSegmentId,
  getDraggedLength,
  getResizeHandlePosition,
  getPillarPosition,
  onSegmentClick,
  onResizeHandleMouseDown,
  onResizeHandleTouchStart,
  selectedSegmentId,
  showAddSegmentDialog,
  onAddSegmentClick,
  onCloseAddSegmentDialog,
  onSaveSegment,
  justDragged = false,
  pendingSegment = null,
  onSegmentCreated,
  showAddButton = false,
  addDialogPosition = null,
  onMonorailTrackClick,
  segmentStartingPosition = null,
  segmentLength = null,
}: MonorailProps) {
  // Calculate monorail height - each bar represents 1 meter
  const monorailHeight = 60; // Fixed height for the monorail
  
  // Get crew color helper
  const getCrewColor = (crewId: string): string => {
    if (crews.length > 0 && crewId) {
      const crew = crews.find(c => c.crew_id === crewId);
      if (crew) {
        return crew.colour;
      }
    }
    return '#6366f1'; // Default purple color
  };

  // Deduplicate segments by chainage_id and include pending segment (latest wins)
  const allSegments = useMemo(() => {
    const safeSegments = Array.isArray(segments) ? segments : [];
    const merged = pendingSegment ? [...safeSegments, pendingSegment] : safeSegments;
    const map = new Map<string, typeof merged[number]>();
    merged.forEach(seg => map.set(seg.chainage_id, seg));
    return Array.from(map.values());
  }, [segments, pendingSegment]);

  // Deduplicate saved segments (without pending) for bar rendering and flags
  const uniqueSavedSegments = useMemo(() => {
    const safeSegments = Array.isArray(segments) ? segments : [];
    const map = new Map<string, typeof safeSegments[number]>();
    safeSegments.forEach(seg => map.set(seg.chainage_id, seg));
    return Array.from(map.values());
  }, [segments]);

  // Normalize coordinates so the smallest starting_position is the origin
  const minStart = useMemo(() => {
    if (allSegments.length === 0) return 0;
    return Math.min(...allSegments.map(s => s.starting_position));
  }, [allSegments]);

  // Use panelLength for positioning to stay consistent with panel
  const renderPanelLength = panelLength;

  // Calculate the rightmost end position across all segments (uses current dragged length)
  const lastSegmentEndPosition = allSegments.length > 0
    ? Math.max(
        ...allSegments.map((segment) => {
          const buttonAreaOffset = 200;
          const currentLength = getDraggedLength(segment.chainage_id);
          const segmentX = (renderPanelLength - segment.starting_position) * meterScale + buttonAreaOffset;
          return segmentX + currentLength * meterScale;
        })
      )
    : null;
  
  // Show save button only for unsaved changes (pending or drag)
  const showSaveButton = Boolean(onSaveSegment && (draggedSegmentId || pendingSegment));
  
      // Show add button as icon only if segments exist, otherwise show full button
      const hasSegments = Array.isArray(segments) && segments.length > 0;


      return (
        <>
          {/* Monorail Container */}
          <div
            className="relative bg-zinc-800 border-t border-zinc-600 cursor-pointer"
            style={{ 
              height: `${monorailHeight}px`,
              width: `${renderPanelLength * meterScale + 200}px`, // Expand if chainage extends beyond panelLength
            }}
            onClick={(e) => {
              // Don't handle click if currently dragging a segment or just finished dragging
              if (isDragging || justDragged) {
                return;
              }
              
              // Only handle click if not clicking on a segment or button
              const target = e.target as HTMLElement;
              const isClickOnSegment = target.closest('.segment-item');
              const isClickOnButton = target.closest('button') || target.closest('[data-add-segment-button]');
              
              if (!isClickOnSegment && !isClickOnButton && onMonorailTrackClick) {
                onMonorailTrackClick(e);
              }
            }}
          >
        {/* Render segments - include pending segment if exists */}
        {allSegments && allSegments.length > 0 && allSegments.map((segment, i) => {
          const isBeingDragged = isDragging && draggedSegmentId === segment.chainage_id;
          const currentLength = getDraggedLength(segment.chainage_id);
          const resizeHandlePosition = getResizeHandlePosition(segment.chainage_id);
          const pillarPosition = getPillarPosition(segment.chainage_id);
          
          // Calculate position and width
          const buttonAreaOffset = 200;
          // Align with panel: position from right origin using panelLength
          const segmentX = (renderPanelLength - segment.starting_position) * meterScale + buttonAreaOffset;
          const width = Math.max(1, currentLength * meterScale - 5); // Ensure minimum width
          
          // Determine if this is the last segment (lowest starting_position = farthest right).
          // Prefer pending segment so its resize handle appears on the newly added chainage.
          const minStartingPosition = Math.min(...allSegments.map(s => s.starting_position));
          const isPendingSegment = pendingSegment?.chainage_id === segment.chainage_id;
          const isLastSegment = isPendingSegment || segment.starting_position === minStartingPosition;
          
          // Selected if matches selectedSegmentId OR if it's the pending segment (newly created)
          const isSelected = selectedSegmentId === segment.chainage_id || (pendingSegment !== null && pendingSegment.chainage_id === segment.chainage_id);
          
          return (
            <ChainageItem
              key={segment.chainage_id}
              segment={segment}
              index={i}
              position={{ x: segmentX, y: 0 }}
              width={width}
              isBeingDragged={isBeingDragged}
              isLastSegment={isLastSegment}
              isSelected={isSelected}
              onClick={onSegmentClick}
              onResizeHandleMouseDown={onResizeHandleMouseDown}
              onResizeHandleTouchStart={onResizeHandleTouchStart}
              meterScale={meterScale}
              panelLength={panelLength}
              resizeHandlePosition={resizeHandlePosition}
              currentLength={currentLength}
              pillarPosition={pillarPosition}
              crews={crews}
            />
          );
        })}

        {/* Monorail bars - 1 bar per meter, only show in areas with saved segments (not during drag) */}
        {uniqueSavedSegments.length > 0 && !isDragging && (
          <div className="absolute inset-0 z-[5]">
            {uniqueSavedSegments.map((segment) => {
              const buttonAreaOffset = 200;
              const segmentX = (renderPanelLength - segment.starting_position) * meterScale + buttonAreaOffset;
              
              // Use saved segment length (bars only show after save)
              const segmentLength = segment.length;
              
              // Get crew color for this segment
              const segmentColor = getCrewColor(segment.crew_id);
              
              // Calculate how many bars fit in this segment (1 bar = 1 meter)
              const barsInSegment = Math.ceil(segmentLength);
              
              // Spacing between bars (small gap to make each bar visible)
              const barSpacing = 1; // 1px gap between bars
              const barWidth = meterScale - barSpacing; // Bar width minus spacing
              
              return Array.from({ length: barsInSegment }, (_, i) => {
                // Calculate position with spacing
                const barPosition = segmentX + (i * meterScale);
                
                return (
                  <div
                    key={`${segment.chainage_id}-bar-${i}`}
                    className="absolute top-0 bottom-0"
                    style={{
                      width: `${barWidth}px`,
                      left: `${barPosition}px`,
                    }}
                  >
                    {/* Bar indicator - color follows crew color, each bar represents 1 meter */}
                    <div
                      className="absolute bottom-0 left-0 right-0"
                      style={{
                        height: '100%',
                        backgroundColor: segmentColor,
                      }}
                    />
                  </div>
                );
              });
            }).flat()}
          </div>
        )}

        {/* Add Chainage Button - Full button if no segments, + icon if segments exist */}
        {/* Hide buttons when dragging to avoid overlap */}
        {!isDragging && (
          <>
            {/* Full "Add Chainage" button - show if no segments exist */}
            {!hasSegments && !showSaveButton && !showAddSegmentDialog && (
              <div className="absolute bottom-1 left-2 z-20">
                <Button
                  onClick={onAddSegmentClick}
                  className={`
                    bg-purple-600 hover:bg-purple-700 text-white
                    rounded-md shadow-md transition-all duration-200
                    flex items-center gap-1.5
                    px-2.5 py-1.5
                    2k:px-3 2k:py-2
                    3k:px-3.5 3k:py-2
                    4k:px-4 4k:py-2.5
                    text-xs 2k:text-sm 3k:text-base 4k:text-lg
                    h-7 2k:h-8 3k:h-9 4k:h-10
                  `}
                >
                  <Plus className="w-3 h-3 2k:w-3.5 2k:h-3.5 3k:w-4 3k:h-4 4k:w-5 4k:h-5" />
                  <span>Add Chainage</span>
                </Button>
              </div>
            )}

            {/* + Icon button - show after clicking Add from detail popup, at end of last chainage */}
            {hasSegments && showAddButton && lastSegmentEndPosition !== null && !showSaveButton && !showAddSegmentDialog && (
                <div 
                  className="absolute bottom-1 z-[100]"
                  style={{ 
                    left: `${lastSegmentEndPosition + 8}px`,
                    pointerEvents: 'auto'
                  }}
                  data-add-segment-button
                >
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      onAddSegmentClick();
                    }}
                    className={`
                      bg-purple-600 hover:bg-purple-700 text-white
                      rounded-full shadow-md transition-all duration-200
                      flex items-center justify-center
                      w-7 h-7
                      2k:w-8 2k:h-8
                      3k:w-9 3k:h-9
                      4k:w-10 4k:h-10
                      p-0
                      cursor-pointer
                      pointer-events-auto
                    `}
                    data-add-segment-button
                    style={{ pointerEvents: 'auto' }}
                  >
                    <Plus className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-7 4k:h-7 pointer-events-none" />
                  </Button>
                </div>
            )}
          </>
        )}

        {/* Save Chainage Button - Show at end of last chainage when pending or just dragged */}
        {!isDragging && showSaveButton && lastSegmentEndPosition !== null && (
          <div 
            className="absolute bottom-1 z-20"
            style={{ left: `${lastSegmentEndPosition + 8}px` }}
          >
            <Button
              onClick={onSaveSegment}
              className={`
                bg-white hover:bg-gray-100 text-black
                rounded-md shadow-md transition-all duration-200
                flex items-center gap-1.5
                px-2.5 py-1.5
                2k:px-3 2k:py-2
                3k:px-3.5 3k:py-2
                4k:px-4 4k:py-2.5
                text-xs 2k:text-sm 3k:text-base 4k:text-lg
                h-7 2k:h-8 3k:h-9 4k:h-10
                font-semibold
              `}
            >
              <span>Save Chainage</span>
            </Button>
          </div>
        )}
      </div>

      {/* Add Chainage Dialog */}
      <AddChainageDialog
        isOpen={showAddSegmentDialog}
        segments={segments}
        panelLength={panelLength}
        onClose={onCloseAddSegmentDialog}
        onSegmentCreated={onSegmentCreated}
        position={addDialogPosition}
        startingPosition={segmentStartingPosition}
        length={segmentLength}
      />
    </>
  );
}

