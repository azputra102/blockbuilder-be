// hooks/useChainageDragAndDrop.ts
import { useState, useCallback, useRef, useEffect } from 'react';
import { Chainage } from '@/types/chainage';

interface Position {
  x: number;
  y: number;
}

interface UseChainageDragAndDropProps {
  chainages: Chainage[];
  setChainages: (chainages: Chainage[]) => void;
  containerRef: React.RefObject<HTMLElement>;
  panelLength: number;
  meterScale: number;
  onDragEnd?: (chainageId: string, newLength: number) => void;
}

export function useChainageDragAndDrop({
  chainages,
  setChainages,
  containerRef,
  panelLength,
  meterScale,
  onDragEnd,
}: UseChainageDragAndDropProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [draggedChainageId, setDraggedChainageId] = useState<string | null>(null);
  const [justDragged, setJustDragged] = useState(false);
  const [currentLength, setCurrentLength] = useState<number>(0);
  
  const rafRef = useRef<number>(0);
  const dragStartTime = useRef<number>(0);
  const initialChainageLength = useRef<number>(0);
  const initialClientPos = useRef<Position>({ x: 0, y: 0 });
  const hasMoved = useRef<boolean>(false);

  const getValidLength = useCallback((newLength: number, chainage: Chainage): number => {
    // Minimum length constraint
    const minLength = 1; // minimum 1 meter
    
    // Maximum length constraint - can't exceed remaining panel length
    const maxLength = chainage.starting_position;
    
    // Find the current chainage index
    const currentIndex = chainages.findIndex(c => c.chainage_id === chainage.chainage_id);
    
    // For the last chainage (index 0)
    // Can't drag it backwards past any previous chainage
    if (currentIndex === 0 && chainages.length > 1) {
      // Find the chainage that comes before this one (higher index)
      const previousChainage = chainages[1];
      if (previousChainage) {
        // Calculate the end position of the previous chainage
        const previousChainageEnd = previousChainage.starting_position - previousChainage.length;
        
        // Current chainage can't extend past the previous chainage's end position
        const maxAllowedLength = chainage.starting_position - previousChainageEnd;
        
        if (newLength < initialChainageLength.current - 0.5) {
          const constrainedMaxLength = Math.max(minLength, maxAllowedLength - 0.1); // Very small buffer
          return Math.max(minLength, Math.min(constrainedMaxLength, newLength));
        }
      }
    }
    
    return Math.max(minLength, Math.min(maxLength, newLength));
  }, [chainages, isDragging, draggedChainageId, initialChainageLength]);

  const updateDragLength = useCallback((clientX: number, clientY: number) => {
    if (!containerRef.current || !isDragging || !draggedChainageId) return;

    const deltaX = Math.abs(clientX - initialClientPos.current.x);
    const deltaY = Math.abs(clientY - initialClientPos.current.y);
    const DRAG_THRESHOLD = 8; // pixels

    if (deltaX > DRAG_THRESHOLD || deltaY > DRAG_THRESHOLD) {
      hasMoved.current = true;
    }

    // Calculate the change in X position from the initial mouse position
    const deltaXFromStart = clientX - initialClientPos.current.x;
    
    // Convert pixel change to meter change
    const deltaMeters = deltaXFromStart / meterScale;
    
    // Calculate new length
    const newLength = initialChainageLength.current + deltaMeters;
    
    const chainage = chainages.find(c => c.chainage_id === draggedChainageId);
    if (chainage) {
      const validLength = getValidLength(newLength, chainage);
      setCurrentLength(validLength);
    }
  }, [isDragging, meterScale, draggedChainageId, chainages, getValidLength]);

  const handleStart = useCallback((e: React.MouseEvent | React.TouchEvent, chainageId: string) => {
    e.preventDefault();
    e.stopPropagation();

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    if (!containerRef.current) return;

    const chainage = chainages.find(c => c.chainage_id === chainageId);
    if (!chainage) return;

    // Only allow dragging chainage with lowest starting_position (the last chainage)
    const minStartingPosition = Math.min(...chainages.map(c => c.starting_position));
    if (chainage.starting_position !== minStartingPosition) {
      return;
    }

    setDraggedChainageId(chainageId);
    setCurrentLength(chainage.length);
    setIsDragging(true);
    setJustDragged(false);
    
    dragStartTime.current = Date.now();
    initialChainageLength.current = chainage.length;
    initialClientPos.current = { x: clientX, y: clientY };
    hasMoved.current = false;

    // Add cursor style
    document.body.style.userSelect = 'none';
  }, [chainages, containerRef]);

  const handleMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    updateDragLength(clientX, clientY);

    // Use requestAnimationFrame for smooth animation
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      updateDragLength(clientX, clientY);
    });

    // Change cursor to grabbing after we've actually moved
    if (hasMoved.current && document.body.style.cursor !== 'grabbing') {
      document.body.style.cursor = 'grabbing';
    }
  }, [isDragging, updateDragLength]);

  const handleEnd = useCallback(() => {
    if (!isDragging || !draggedChainageId) return;

    const dragDuration = Date.now() - dragStartTime.current;
    
    const lengthChanged = Math.abs(currentLength - initialChainageLength.current) > 0.5;

    const wasActualDrag = hasMoved.current && (lengthChanged || dragDuration > 150);

    if (wasActualDrag) {
      // Update the chainage length
      const newChainages = chainages.map(chainage => {
        if (chainage.chainage_id === draggedChainageId) {
          return {
            ...chainage,
            length: currentLength
          };
        }
        return chainage;
      });
      
      setChainages(newChainages);

      // Call onDragEnd callback only if length actually changed
      if (onDragEnd && lengthChanged) {
        onDragEnd(draggedChainageId, currentLength);
      }

      setJustDragged(true);
      // Reset justDragged after a short delay
      setTimeout(() => setJustDragged(false), 200);
    }

    // Cleanup
    setIsDragging(false);
    setDraggedChainageId(null);
    hasMoved.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
  }, [isDragging, draggedChainageId, currentLength, chainages, setChainages, onDragEnd]);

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

  const getDraggedLength = useCallback((chainageId: string): number => {
    if (isDragging && chainageId === draggedChainageId) {
      return currentLength;
    }
    
    const chainage = chainages.find(c => c.chainage_id === chainageId);
    return chainage ? chainage.length : 0;
  }, [isDragging, draggedChainageId, currentLength, chainages]);

  const getResizeHandlePosition = useCallback((chainageId: string): Position => {
    const chainage = chainages.find(c => c.chainage_id === chainageId);
    if (!chainage) return { x: 0, y: 0 };
    
    const buttonAreaOffset = 200;
    const chainageX = (panelLength - chainage.starting_position) * meterScale + buttonAreaOffset;
    const length = isDragging && chainageId === draggedChainageId ? currentLength : chainage.length;
    const rightEdge = chainageX + (length * meterScale);
    
    return { x: rightEdge, y: 0 };
  }, [chainages, panelLength, meterScale, isDragging, draggedChainageId, currentLength]);

  const getPillarPosition = useCallback((chainageId: string): number => {
    const chainage = chainages.find(c => c.chainage_id === chainageId);
    if (!chainage) return 0;
    
    const length = isDragging && chainageId === draggedChainageId ? currentLength : chainage.length;
    return Math.round(chainage.starting_position - length);
  }, [chainages, isDragging, draggedChainageId, currentLength]);

  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent, chainageId: string) => {
    handleStart(e, chainageId);
  }, [handleStart]);

  return {
    startDrag,
    isDragging,
    draggedChainageId,
    getDraggedLength,
    getResizeHandlePosition,
    getPillarPosition,
    justDragged,
  };
}
