// hooks/useSegmentDragAndDrop.ts
import { useState, useCallback, useRef, useEffect } from 'react';
import { Segment } from '@/types/segment';

interface Position {
  x: number;
  y: number;
}

interface UseSegmentDragAndDropProps {
  segments: Segment[];
  setSegments: (segments: Segment[]) => void;
  containerRef: React.RefObject<HTMLElement>;
  panelLength: number;
  meterScale: number;
  onDragEnd?: (segmentId: string, newLength: number) => void;
}

export function useSegmentDragAndDrop({
  segments,
  setSegments,
  containerRef,
  panelLength,
  meterScale,
  onDragEnd,
}: UseSegmentDragAndDropProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [draggedSegmentId, setDraggedSegmentId] = useState<string | null>(null);
  const [justDragged, setJustDragged] = useState(false);
  const [currentLength, setCurrentLength] = useState<number>(0);
  const renderPanelLengthRef = useRef(panelLength);
  
  const rafRef = useRef<number>(0);
  const dragStartTime = useRef<number>(0);
  const initialSegmentLength = useRef<number>(0);
  const initialClientPos = useRef<Position>({ x: 0, y: 0 });
  const hasMoved = useRef<boolean>(false);

  const getValidLength = useCallback((newLength: number, segment: Segment): number => {
    // Mirror panel logic: chainage decreases to the right, length cannot exceed starting_position.
    const minLength = 1;
    const maxLength = segment.starting_position;
    return Math.max(minLength, Math.min(maxLength, newLength));
  }, []);

  const updateDragLength = useCallback((clientX: number, clientY: number) => {
    if (!containerRef.current || !isDragging || !draggedSegmentId) return;

    const deltaX = Math.abs(clientX - initialClientPos.current.x);
    const deltaY = Math.abs(clientY - initialClientPos.current.y);
    const DRAG_THRESHOLD = 8; // pixels

    if (deltaX > DRAG_THRESHOLD || deltaY > DRAG_THRESHOLD) {
      hasMoved.current = true;
    }

    const deltaXFromStart = clientX - initialClientPos.current.x;
    
    const deltaMeters = deltaXFromStart / meterScale;
    
    const newLength = initialSegmentLength.current + deltaMeters;
    
    const segment = segments.find(s => s.chainage_id === draggedSegmentId);
    if (segment) {
      const validLength = getValidLength(newLength, segment);
      setCurrentLength(validLength);
    }
  }, [isDragging, meterScale, draggedSegmentId, segments, getValidLength]);

  const handleStart = useCallback((e: React.MouseEvent | React.TouchEvent, segmentId: string) => {
    e.preventDefault();
    e.stopPropagation();

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    if (!containerRef.current) return;

    const segment = segments.find(s => s.chainage_id === segmentId);
    if (!segment) return;

    // Only allow dragging segment with lowest starting_position (the last segment)
    const minStartingPosition = Math.min(...segments.map(s => s.starting_position));
    if (segment.starting_position !== minStartingPosition) {
      return;
    }

    setDraggedSegmentId(segmentId);
    setCurrentLength(segment.length);
    setIsDragging(true);
    setJustDragged(false);
    
    dragStartTime.current = Date.now();
    initialSegmentLength.current = segment.length;
    initialClientPos.current = { x: clientX, y: clientY };
    hasMoved.current = false;

    document.body.style.userSelect = 'none';
  }, [segments, containerRef]);

  const handleMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    updateDragLength(clientX, clientY);

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      updateDragLength(clientX, clientY);
    });

    if (hasMoved.current && document.body.style.cursor !== 'grabbing') {
      document.body.style.cursor = 'grabbing';
    }
  }, [isDragging, updateDragLength]);

  const handleEnd = useCallback(() => {
    if (!isDragging || !draggedSegmentId) return;

    const dragDuration = Date.now() - dragStartTime.current;
    
    const lengthChanged = Math.abs(currentLength - initialSegmentLength.current) > 0.5;

    const wasActualDrag = hasMoved.current && (lengthChanged || dragDuration > 150);

    if (wasActualDrag) {
      const newSegments = segments.map(segment => {
        if (segment.chainage_id === draggedSegmentId) {
          return {
            ...segment,
            length: currentLength
          };
        }
        return segment;
      });
      
      setSegments(newSegments);

      if (onDragEnd && lengthChanged) {
        onDragEnd(draggedSegmentId, currentLength);
      }

      setJustDragged(true);
      setTimeout(() => setJustDragged(false), 200);
    }

    // Cleanup
    setIsDragging(false);
    setDraggedSegmentId(null);
    hasMoved.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
  }, [isDragging, draggedSegmentId, currentLength, segments, setSegments, onDragEnd]);

  // Event listeners
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => handleMove(e);
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault(); // Prevent scrolling
      handleMove(e);
    };
    const handleMouseUp = () => handleEnd();
    const handleTouchEnd = () => handleEnd();

    // Mouse events
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    // Touch events
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, handleMove, handleEnd]);

  const getDraggedLength = useCallback((segmentId: string): number => {
    if (isDragging && segmentId === draggedSegmentId) {
      return currentLength;
    }
    
    const segment = segments.find(s => s.chainage_id === segmentId);
    return segment ? segment.length : 0;
  }, [isDragging, draggedSegmentId, currentLength, segments]);

  const getResizeHandlePosition = useCallback((segmentId: string): Position => {
    const segment = segments.find(s => s.chainage_id === segmentId);
    if (!segment) return { x: 0, y: 0 };
    
    const buttonAreaOffset = 200;
    const segmentX = (panelLength - segment.starting_position) * meterScale + buttonAreaOffset;
    const length = isDragging && segmentId === draggedSegmentId ? currentLength : segment.length;
    const rightEdge = segmentX + (length * meterScale);
    
    return { x: rightEdge, y: 0 };
  }, [segments, panelLength, meterScale, isDragging, draggedSegmentId, currentLength]);

  const getPillarPosition = useCallback((segmentId: string): number => {
    const segment = segments.find(s => s.chainage_id === segmentId);
    if (!segment) return 0;
    
    const length = isDragging && segmentId === draggedSegmentId ? currentLength : segment.length;
    // Match panel: chainage decreases to the right (start - length)
    return Math.round(segment.starting_position - length);
  }, [segments, isDragging, draggedSegmentId, currentLength]);

  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent, segmentId: string) => {
    handleStart(e, segmentId);
  }, [handleStart]);

  return {
    startDrag,
    isDragging,
    draggedSegmentId,
    getDraggedLength,
    getResizeHandlePosition,
    getPillarPosition,
    justDragged,
  };
}

