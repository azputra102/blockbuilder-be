// hooks/useDragAndDrop.ts
import { useState, useCallback, useRef, useEffect } from 'react';

interface Position {
  x: number;
  y: number;
}

interface RestrictedArea {
  top: number;
  bottom: number;
}

interface UseDragAndDropProps<T> {
  items: T[];
  setItems: (items: T[]) => void;
  containerRef: React.RefObject<HTMLElement>;
  itemWidth: number;
  itemHeight: number;
  restrictedAreas?: RestrictedArea[];
  onDragEnd?: (index: number, newPosition: Position) => void;
}

export function useDragAndDrop<T extends { x: number; y: number }>({
  items,
  setItems,
  containerRef,
  itemWidth,
  itemHeight,
  restrictedAreas = [],
  onDragEnd,
}: UseDragAndDropProps<T>) {
  const [isDragging, setIsDragging] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number>(-1);
  const [dragStartPos, setDragStartPos] = useState<Position>({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = useState<Position>({ x: 0, y: 0 });
  const [justDragged, setJustDragged] = useState(false);
  
  const rafRef = useRef<number>(0);
  const dragStartTime = useRef<number>(0);
  const initialItemPos = useRef<Position>({ x: 0, y: 0 });
  const initialClientPos = useRef<Position>({ x: 0, y: 0 }); // Track initial mouse/touch position
  const hasMoved = useRef<boolean>(false); // Track if actually moved

  const isPositionRestricted = useCallback((y: number): boolean => {
    return restrictedAreas.some(area => y >= area.top && y <= area.bottom);
  }, [restrictedAreas]);

  const getValidPosition = useCallback((x: number, y: number): Position => {
    if (!containerRef.current) return { x, y };

    const container = containerRef.current;
    
    // Boundary constraints
    const minX = 0;
    const maxX = container.scrollWidth - itemWidth;
    const minY = 0;
    const maxY = container.scrollHeight - itemHeight;

    const validX = Math.max(minX, Math.min(maxX, x));
    let validY = Math.max(minY, Math.min(maxY, y));

    // Check restricted areas
    if (isPositionRestricted(validY)) {
      let nearestValid = validY;
      let minDistance = Infinity;

      for (const area of restrictedAreas) {
        const distanceToTop = Math.abs(validY - (area.top - itemHeight));
        const distanceToBottom = Math.abs(validY - area.bottom);

        if (distanceToTop < minDistance && area.top - itemHeight >= minY) {
          minDistance = distanceToTop;
          nearestValid = area.top - itemHeight;
        }

        if (distanceToBottom < minDistance && area.bottom <= maxY) {
          minDistance = distanceToBottom;
          nearestValid = area.bottom;
        }
      }

      validY = nearestValid;
    }

    return { x: validX, y: validY };
  }, [containerRef, itemWidth, itemHeight, isPositionRestricted, restrictedAreas]);

  const updateDragPosition = useCallback((clientX: number, clientY: number) => {
    if (!containerRef.current || !isDragging) return;

    // Check if we've moved enough to consider it a drag
    const deltaX = Math.abs(clientX - initialClientPos.current.x);
    const deltaY = Math.abs(clientY - initialClientPos.current.y);
    const DRAG_THRESHOLD = 8; // pixels

    if (deltaX > DRAG_THRESHOLD || deltaY > DRAG_THRESHOLD) {
      hasMoved.current = true;
    }

    const container = containerRef.current;
    const rect = container.getBoundingClientRect();
    
    const x = clientX - rect.left + container.scrollLeft - dragStartPos.x;
    const y = clientY - rect.top + container.scrollTop - dragStartPos.y;
    
    const validPos = getValidPosition(x, y);
    setCurrentPos(validPos);
  }, [isDragging, dragStartPos, containerRef, getValidPosition]);

  const handleStart = useCallback((e: React.MouseEvent | React.TouchEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    if (!containerRef.current) return;

    const container = containerRef.current;
    const rect = container.getBoundingClientRect();
    
    const startX = clientX - rect.left + container.scrollLeft - items[index].x;
    const startY = clientY - rect.top + container.scrollTop - items[index].y;

    setDraggedIndex(index);
    setDragStartPos({ x: startX, y: startY });
    setCurrentPos({ x: items[index].x, y: items[index].y });
    setIsDragging(true);
    setJustDragged(false);
    
    dragStartTime.current = Date.now();
    initialItemPos.current = { x: items[index].x, y: items[index].y };
    initialClientPos.current = { x: clientX, y: clientY };
    hasMoved.current = false; // Reset movement flag

    // Add cursor style only after we start dragging
    document.body.style.userSelect = 'none';
  }, [items, containerRef]);

  const handleMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    // Use requestAnimationFrame for smooth animation
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      updateDragPosition(clientX, clientY);
    });

    // Only change cursor to grabbing after we've actually moved
    if (hasMoved.current && document.body.style.cursor !== 'grabbing') {
      document.body.style.cursor = 'grabbing';
    }
  }, [isDragging, updateDragPosition]);

  const handleEnd = useCallback(() => {
    if (!isDragging || draggedIndex === -1) return;

    const dragDuration = Date.now() - dragStartTime.current;
    
    // Only consider it a real drag if:
    // 1. We actually moved (hasMoved flag)
    // 2. Position changed significantly (> 3px)
    // 3. Duration was long enough (> 150ms)
    const positionChanged = Math.sqrt(
      Math.pow(currentPos.x - initialItemPos.current.x, 2) +
      Math.pow(currentPos.y - initialItemPos.current.y, 2)
    ) > 3;

    const wasActualDrag = hasMoved.current && (positionChanged || dragDuration > 150);

    if (wasActualDrag) {
      // Update the item position
      const newItems = [...items];
      newItems[draggedIndex] = { ...newItems[draggedIndex], ...currentPos };
      setItems(newItems);

      // Call onDragEnd callback only if position actually changed
      if (onDragEnd && positionChanged) {
        onDragEnd(draggedIndex, currentPos);
      }

      setJustDragged(true);
      // Reset justDragged after a short delay
      setTimeout(() => setJustDragged(false), 200);
    }

    // Cleanup
    setIsDragging(false);
    setDraggedIndex(-1);
    hasMoved.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
  }, [isDragging, draggedIndex, currentPos, items, setItems, onDragEnd]);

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

  const getDraggedPosition = useCallback((index: number): Position => {
    if (isDragging && index === draggedIndex) {
      return currentPos;
    }
    return { x: items[index]?.x || 0, y: items[index]?.y || 0 };
  }, [isDragging, draggedIndex, currentPos, items]);

  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent, index: number) => {
    handleStart(e, index);
  }, [handleStart]);

  return {
    startDrag,
    isDragging,
    draggedIndex,
    getDraggedPosition,
    justDragged,
  };
}