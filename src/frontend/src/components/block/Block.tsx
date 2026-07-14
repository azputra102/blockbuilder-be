"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Header } from "@/components/layout/Header";

import { TaskWrapper } from "@/components/block/tasks/TaskWrapper";
import { DetailTaskPopup } from "@/components/block/tasks/DetailTaskPopup";
import { DeleteTaskPopup } from "@/components/block/tasks/DeleteTaskPopup";
import { EditTaskPopup } from "@/components/block/tasks/EditTaskPopup";
import { TaskItem } from "@/components/block/TaskItem";
import { TaskListFloating } from "@/components/block/tasksList/TaskListFloating";

import { WarningPopup } from "@/components/block/WarningPopup";
import { AlertPopup } from "@/components/block/AlertPopup";
import { ChainageModeToggle, ChainageMode } from "@/components/block/ChainageModeToggle";

import { ChainageCreatePopup } from "@/components/chainage/CreatePopup";
import { ChainageItem } from "@/components/chainage/ChainageItem";
import {
  Chainage,
  ChainagesArray
} from "@/types/chainage";
import { ChainageDetailPopup as ChainageDetailPopupStandard } from "../chainage/DetailPopup";
import { ChainageEditPopup as ChainageEditPopupStandard } from "../chainage/EditPopup";
import { ChainageDeletePopup as ChainageDeletePopupStandard } from "../chainage/DeletePopup";
import { PillarCreateLine } from "./PillarCreateLine";
import { PillarWithCompleteButton } from "./PillarWithCompleteButton";
import { PillarCreatePopup } from "./PillarCreatePopup";
import { PillarEditPopup } from "./PillarEditPopup";
import { PillarDeletePopup } from "./PillarDeletePopup";

import { useDragAndDrop } from "@/hooks/useDragAndDrop";
import { useChainageDragAndDrop } from "@/hooks/useChainageDragAndDrop";
import { usePillars } from "@/hooks/usePillar";
import { useTasks } from "@/hooks/useTask";
import { getBlockById } from "@/services/blockService";

import type { Block } from "@/types/block";
import { Task, PositionedTask } from "@/types/task";
import { Pillar } from "@/types/pillar";

import { DateFormatter } from "@/utils/dateFormatter";
import { getListChainage, updateChainage } from "@/services/chainageService";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { Monorail } from "@/components/block/monorail/Monorail";
import { ChainageDetailPopup as MonorailChainageDetailPopup } from "@/components/block/monorail/ChainageDetailPopup";
import { ChainageEditPopup as MonorailChainageEditPopup } from "@/components/block/monorail/ChainageEditPopup";
import { ChainageDeletePopup as MonorailChainageDeletePopup } from "@/components/block/monorail/ChainageDeletePopup";
import { getListSegment, updateSegment, createSegment } from "@/services/segmentService";
import { useSegmentDragAndDrop } from "@/hooks/useSegmentDragAndDrop";
import { Segment, SegmentsArray, CreateSegmentPayload } from "@/types/segment";

// Screen resolution types
type ScreenResolution = "2k" | "3k" | "4k";

// Responsive configuration functions (same as before)
const getScreenResolution = (): ScreenResolution => {
  if (typeof window === "undefined") return "2k";
  const width = window.innerWidth;
  if (width >= 3840) return "4k";
  if (width >= 2560) return "3k";
  return "2k";
};

const getResponsiveMeterScale = (screenRes: ScreenResolution, zoomLevel: number = 100): number => {
  const meterScaleConfigs = { "2k": 4.8, "3k": 6.3, "4k": 9.4 };
  const baseScale = meterScaleConfigs[screenRes];
  return (baseScale * zoomLevel) / 100;
};

const getResponsiveTextSizes = (screenRes: ScreenResolution, zoomLevel: number = 100) => {
  const textSizeConfigs = {
    "2k": { mainLabel: "text-base", mediumLabel: "text-[8px]", gapLabel: "text-[8px]" },
    "3k": { mainLabel: "text-xl", mediumLabel: "text-xs", gapLabel: "text-base" },
    "4k": { mainLabel: "text-2xl", mediumLabel: "text-base", gapLabel: "text-lg" },
  };
  return textSizeConfigs[screenRes];
};

const getResponsiveSpacing = (screenRes: ScreenResolution, zoomLevel: number = 100) => {
  const spacingConfigs = {
    "2k": { labelOffset: { main: "35px", medium: "20px" }, markHeight: { main: 40, medium: 25, small: 15 } },
    "3k": { labelOffset: { main: "42px", medium: "25px" }, markHeight: { main: 52, medium: 33, small: 20 } },
    "4k": { labelOffset: { main: "50px", medium: "30px" }, markHeight: { main: 64, medium: 40, small: 24 } },
  };
  const baseSpacing = spacingConfigs[screenRes];
  
  // Apply zoom scaling to mark heights
  const zoomMultiplier = zoomLevel / 100;
  return {
    ...baseSpacing,
    markHeight: {
      main: Math.round(baseSpacing.markHeight.main * zoomMultiplier),
      medium: Math.round(baseSpacing.markHeight.medium * zoomMultiplier),
      small: Math.round(baseSpacing.markHeight.small * zoomMultiplier),
    }
  };
};

const METER_GAP = 5.4;



export function Block() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const blockId = searchParams.get('id') || '';

  const { showSuccess, showError } = useAlertContext();
  const queryClient = useQueryClient();

  const headerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const panelWrapper = useRef<HTMLDivElement>(null);

  // Zoom control state - mapped to viewMode
  const [viewMode, setViewMode] = useState<'normal' | 'overview'>('normal');
  const zoomLevel = viewMode === 'normal' ? 100 : 25;
  
  // Scroll visibility state
  const [showScrollbar, setShowScrollbar] = useState(false);
  
  // Responsive state
  const [screenRes, setScreenRes] = useState<ScreenResolution>(getScreenResolution());
  const [responsiveMeterScale, setResponsiveMeterScale] = useState(
    getResponsiveMeterScale(getScreenResolution(), zoomLevel)
  );

  const [contentHeight, setContentHeight] = useState(900);
  const [positionedTasks, setPositionedTasks] = useState<PositionedTask[]>([]);
  const [popupTask, setPopupTask] = useState<{ 
  x: number; 
  y: number; 
  globalX: number; 
  globalY: number; 
} | null>(null);

  const [popupDetail, setpopupDetail] = useState<{ x: number; y: number } | null>(null);

  const [selectedTask, setSelectedTask] = useState<{
    task: PositionedTask;
    index: number;
  } | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<number | null>(null);

  // Chainage states (same as before)
  const [selectedChainageMeter, setSelectedChainageMeter] = useState<{
    x: number;
    y: number;
    meter: number;
  } | null>(null);
  const [showCreateChainage, setShowCreateChainage] = useState(false);
  const [selectedChainage, setSelectedChainage] = useState<Chainage | null>(null);
  const [popupChainagePosition, setPopupChainagePosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [showDetailChainage, setShowDetailChainage] = useState(false);
  const [showEditChainage, setShowEditChainage] = useState(false);
  const [showDeleteChainage, setShowDeleteChainage] = useState(false);
  
  // Chainage drag and drop state
  const [chainages, setChainages] = useState<ChainagesArray>([]);
  
  // Chainage mode state
  const [chainageMode, setChainageMode] = useState<ChainageMode>('standard');
  
  const [selectedChainageId, setSelectedChainageId] = useState<string | null>(null);

  // Segment states
  const [segments, setSegments] = useState<SegmentsArray>([]);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [showAddSegmentDialog, setShowAddSegmentDialog] = useState(false);
  const [addSegmentDialogPosition, setAddSegmentDialogPosition] = useState<{ x: number; y: number } | null>(null);
  const [draggedSegmentIdForSave, setDraggedSegmentIdForSave] = useState<string | null>(null); // Store dragged segment ID for save button
  const [segmentStartingPosition, setSegmentStartingPosition] = useState<number | null>(null); // Starting position from track click
  const [segmentLength, setSegmentLength] = useState<number | null>(null); // Length from track click
  const [pendingSegment, setPendingSegment] = useState<Segment | null>(null);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);
  const [popupSegmentPosition, setPopupSegmentPosition] = useState<{ x: number; y: number } | null>(null);
  const [showDetailSegment, setShowDetailSegment] = useState(false);
  const [showEditSegment, setShowEditSegment] = useState(false);
  const [showDeleteSegment, setShowDeleteSegment] = useState(false);
  const [showAddButton, setShowAddButton] = useState(false); // Show + button after clicking Add from detail popup

  // Warning/Alert states
  const [warningPopup, setWarningPopup] = useState<{
    taskIndex: number;
    position: { x: number; y: number };
    currentDistance: number;
  } | null>(null);
  const [showWarningInDetail, setShowWarningInDetail] = useState(false);

  const [alertPopup, setAlertPopup] = useState<{
    taskIndex: number;
    position: { x: number; y: number };
    currentDistance: number;
  } | null>(null);
  const [showAlertInDetail, setShowAlertInDetail] = useState(false);
  const [editPosition, setEditPosition] = useState<{ x: number; y: number } | null>(null);

  const [showCreatePillarPopup, setShowCreatePillarPopup] = useState<{
  isOpen: boolean;
  position: { x: number; y: number };
  gateroad: "Maingate" | "Tailgate";
} | null>(null);

const [selectedPillar, setSelectedPillar] = useState<Pillar | null>(null);
const [showEditPillar, setShowEditPillar] = useState(false);
const [showDeletePillar, setShowDeletePillar] = useState(false);

 // React Query for fetch block detail
  const {
    data: fetchedBlockDetail,
    isLoading: isFetchingBlock,
    error: blockFetchError,
  } = useQuery({
    queryKey: ["block-detail", blockId],
    queryFn: () => getBlockById(blockId),
    enabled: !!blockId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Use tasks hook
  const {
    tasks: fetchedTasks,
    crews,
    isLoadingTasks,
    taskError,
    isLoadingCrews,
    addTask,
    updateTask,
    deleteTask,
    markComplete,
    updateTaskPosition,
    isCreating,
    isUpdating,
    isDeleting,
    isMarking,
    isUpdatingPosition
  } = useTasks(blockId);

  // React Query for fetch chainages
  const {
    data: fetchedChainages,
    isLoading: isFetchingChainage,
    error: chainageFetchError
  } = useQuery({
    queryKey: ["chainages", blockId],
    queryFn: () => getListChainage(blockId),
    enabled: !!blockId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  // React Query for fetch segments
  // TODO: When API is ready, remove retry: false and retryOnMount: false
  const {
    data: fetchedSegments,
    isLoading: isFetchingSegment,
    error: segmentFetchError
  } = useQuery({
    queryKey: ["segments", blockId],
    queryFn: () => getListSegment(blockId),
    enabled: !!blockId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
    refetchOnWindowFocus: true,
  })

  // Convert API tasks to positioned tasks for UI
  useEffect(() => {
    if (fetchedTasks) {
      const positioned = fetchedTasks.map((task) => ({
        x: task.position_x,
        y: task.position_y,
        task,
      }));
      setPositionedTasks(positioned);
    }
  }, [fetchedTasks]);

  // Convert API chainages to local state for drag operations
  useEffect(() => {
    if (fetchedChainages) {
      
      // Sort chainages by starting_position descending (highest to lowest)
      // This ensures consistent ordering regardless of API response order
      const sortedChainages = [...fetchedChainages].sort((a, b) => 
        b.starting_position - a.starting_position
      );
      
      setChainages(sortedChainages);
    }
  }, [fetchedChainages]);

  // Convert API segments to local state for drag operations
  useEffect(() => {
    if (!Array.isArray(fetchedSegments)) {
      setSegments([]);
      return;
    }

    // Normalize to Segment shape (just in case)
    const normalized = fetchedSegments.map((s: any) => ({
      ...s,
      length: s.length ?? s.length_metres ?? 0,
      starting_position: s.starting_position ?? s.starting_position_metres ?? 0,
    }));

    // Dedup by chainage_id
    const dedup = Array.from(new Map(normalized.map(s => [s.chainage_id, s])).values());

    // Sort by starting_position ascending (left to right)
    const sorted = dedup.sort((a, b) => a.starting_position - b.starting_position);
    setSegments(sorted);
  }, [fetchedSegments]);


  const panelLength = fetchedBlockDetail?.length || 400;
  const sectionHeight = contentHeight / 4;
  const panelHeight = contentHeight / 2;

  const {
    maingatePillars,
    tailgatePillars,
    isLoading: isFetchingPillars,
    error: pillarsError,
    addPillar,
    updatePillar,
    deletePillar,
  } = usePillars(blockId);

  // Responsive resize handler
  useEffect(() => {
    const handleResize = () => {
      const newRes = getScreenResolution();
      const newMeterScale = getResponsiveMeterScale(newRes, zoomLevel);
      setScreenRes(newRes);
      setResponsiveMeterScale(newMeterScale);
      
      // Update scrollbar visibility on resize
      const totalPanelWidth = panelLength * newMeterScale;
      const additionalButtonSpace = 200; // Minimum space for lock/unlock gate buttons
      const totalRequiredWidth = totalPanelWidth + additionalButtonSpace;
      const needsScroll = totalRequiredWidth > window.innerWidth;
      setShowScrollbar(needsScroll);
    };

    handleResize();
    let timeoutId: NodeJS.Timeout;
    const throttledResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(handleResize, 16);
    };

    window.addEventListener("resize", throttledResize);
    return () => {
      window.removeEventListener("resize", throttledResize);
      clearTimeout(timeoutId);
    };
  }, [zoomLevel, panelLength]);

  const handlePillarClick = useCallback((pillar: Pillar, event: React.MouseEvent) => {
    // Close other popups
    closeTaskPopups();
    closeChainagePopups();
    
    // Check block status to determine which popup to show
    const status = fetchedBlockDetail?.status?.toLowerCase();
    const isInProgress = status === "inprogress" || status === "in_progress" || status === "on progress";
    if (isInProgress) {
      // If block is On Progress, show add task popup instead of edit pillar
      if (wrapperRef.current) {
        const rect = wrapperRef.current.getBoundingClientRect();
        const relativeX = event.clientX - rect.left + wrapperRef.current.scrollLeft;
        const relativeY = event.clientY - rect.top;
        
        setPopupTask({ 
          x: relativeX,
          y: relativeY,
          globalX: event.clientX,
          globalY: event.clientY
        });
      }
    } else {
      // If block is Draft or other status, show edit pillar popup as before
      setSelectedPillar(pillar);
      setShowEditPillar(true);
    }
  }, [fetchedBlockDetail?.status]);

  const handlePillarEditSuccess = useCallback(() => {
    showSuccess(
      "Pillar Updated!",
      `Pillar ${selectedPillar?.cut_through} has been successfully updated.`
    );
    setSelectedPillar(null);
    setShowEditPillar(false);
  }, [selectedPillar, showSuccess]);

  const handlePillarDeleteRequest = useCallback(() => {
    setShowEditPillar(false);
    setShowDeletePillar(true);
  }, []);

  const handlePillarDeleteSuccess = useCallback(() => {
    showSuccess(
      "Pillar Deleted!",
      `Pillar ${selectedPillar?.cut_through} has been successfully deleted.`
    );
    setSelectedPillar(null);
    setShowDeletePillar(false);
  }, [selectedPillar, showSuccess]);

  const isLastPillarInGateroad = useCallback((pillar: Pillar, pillarsInGateroad: Pillar[]) => {
    if (!pillarsInGateroad.length) return false;
    const sortedPillars = pillarsInGateroad.sort((a, b) => a.cut_through - b.cut_through);
    const lastPillar = sortedPillars[sortedPillars.length - 1];
    return pillar.pillar_id === lastPillar.pillar_id;
  }, []);

  const closePillarPopups = useCallback(() => {
    setSelectedPillar(null);
    setShowEditPillar(false);
    setShowDeletePillar(false);
  }, []);


  const handleDragEnd = useCallback(
    async (index: number, newPosition: { x: number; y: number }) => {
      const task = positionedTasks[index];
      if (task) {
        try {
          const roundedX = Math.round(newPosition.x);
          const roundedY = Math.round(newPosition.y);
          
          await updateTaskPosition(
            blockId,
            task.task.task_id,
            roundedX,
            roundedY
          );
        } catch (error) {
          console.error("Failed to update task position:", error);
        }
      }
    },
    [positionedTasks, blockId, updateTaskPosition]
  );

  const calculateOptimalPopupPosition = (
    clickX: number,
    clickY: number,
    popupWidth: number,
    popupHeight: number,
    containerElement: HTMLElement
  ) => {
    const containerRect = containerElement.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    let x = clickX;
    let y = clickY;
    
    // Check if the popup will exit the viewport horizontally
    if (clickX + popupWidth > viewportWidth) {
      // Place the popup to the left of the cursor/task
      x = clickX - popupWidth - 16; // 16px offset
      
      // Make sure it doesn't go outside the left side
      if (x < 0) {
        x = 16; // Min 16px from left
      }
    }
    
    // Check if the popup will exit the viewport vertically
    if (clickY + popupHeight > viewportHeight) {
      // Place popup above cursor/task
      y = clickY - popupHeight - 16; // 16px offset
      
      //Make sure it doesn't come out of the top side
      if (y < 0) {
        y = 16; // Min 16px from top
      }
    }
    
    return { x, y };
  };


  // For the container height
  useEffect(() => {
    let frame: number;

    const updateHeight = () => {
      const header = headerRef.current;
      if (header) {
        const headerHeight = header?.offsetHeight ?? 0;
        const available = window.innerHeight - headerHeight;
        setContentHeight(available);
        window.addEventListener("resize", updateHeight);
      } else {
        frame = requestAnimationFrame(updateHeight);
      }
    };

    setTimeout(() => {
      updateHeight();
    }, 300)
    return () => {
      window.removeEventListener("resize", updateHeight);
      cancelAnimationFrame(frame);
    }
  }, [isFetchingBlock]);

  const {
    startDrag,
    isDragging,
    draggedIndex,
    getDraggedPosition,
    justDragged,
  } = useDragAndDrop({
    items: positionedTasks,
    setItems: setPositionedTasks,
    containerRef: wrapperRef as React.RefObject<HTMLDivElement>,
    itemWidth: 60,
    itemHeight: 60,
    restrictedAreas: [
      {
        top: sectionHeight + METER_GAP * responsiveMeterScale,
        bottom:
          sectionHeight +
          METER_GAP * responsiveMeterScale +
          sectionHeight +
          METER_GAP * responsiveMeterScale,
      },
    ],
    onDragEnd: handleDragEnd
  });

  // Chainage drag and drop handlers
  const handleChainageDragEnd = useCallback(
    async (chainageId: string, newLength: number) => {
      try {
        // Find the chainage to update
        const chainageToUpdate = chainages.find(c => c.chainage_id === chainageId);
        if (!chainageToUpdate) return;

        // Round the length to avoid decimal places
        const roundedLength = Math.round(newLength);

        // Call API to update chainage length
        await updateChainage(chainageId, {
          length: roundedLength,
          starting_position: chainageToUpdate.starting_position,
          block_id: chainageToUpdate.block_id,
          crew_completed: chainageToUpdate.crew_completed
        });

        // Show success message
        showSuccess(
          "Chainage Updated!",
          `Chainage length has been updated to ${roundedLength}m.`
        );

        // Refresh chainage data
        queryClient.invalidateQueries({ queryKey: ["chainages", blockId] });

      } catch (error) {
        console.error("Failed to update chainage length:", error);
        showError("Failed to update chainage", "Please try again later.");
      }
    },
    [chainages, blockId, showSuccess, showError, queryClient]
  );

  const {
    startDrag: startChainageDrag,
    isDragging: isChainageDragging,
    draggedChainageId,
    getDraggedLength,
    getResizeHandlePosition,
    getPillarPosition,
    justDragged: chainageJustDragged,
  } = useChainageDragAndDrop({
    chainages,
    setChainages,
    containerRef: wrapperRef as React.RefObject<HTMLDivElement>,
    panelLength,
    meterScale: responsiveMeterScale,
    onDragEnd: handleChainageDragEnd
  });

  // Segment drag and drop handlers
  // Don't save immediately - only update state, save when "Save Segment" button is clicked
  const handleSegmentDragEnd = useCallback(
    (segmentId: string, newLength: number) => {
      // Mark which segment needs saving
      setDraggedSegmentIdForSave(segmentId);

      // Keep pending segment in sync with dragged length so it renders at the new size
      setPendingSegment((prev) => {
        if (prev && prev.chainage_id === segmentId) {
          return { ...prev, length: newLength };
        }
        return prev;
      });
    },
    []
  );

  // Include pending segment in segments for drag operations
  const segmentsForDrag = pendingSegment 
    ? [...segments, pendingSegment].sort((a, b) => a.starting_position - b.starting_position)
    : segments;

  const {
    startDrag: startSegmentDrag,
    isDragging: isSegmentDragging,
    draggedSegmentId,
    getDraggedLength: getSegmentDraggedLength,
    getResizeHandlePosition: getSegmentResizeHandlePosition,
    getPillarPosition: getSegmentPillarPosition,
    justDragged: segmentJustDragged,
  } = useSegmentDragAndDrop({
    segments: segmentsForDrag,
    setSegments,
    containerRef: wrapperRef as React.RefObject<HTMLDivElement>,
    panelLength,
    meterScale: responsiveMeterScale,
    onDragEnd: handleSegmentDragEnd
  });

  const handleScrollButton = (type: string) => {
    const scrollIncrement = 400 * responsiveMeterScale;
    if (type === "left") {
      containerRef.current!.scrollBy({
        left: -scrollIncrement,
        behavior: "smooth"
      })
    }
    if (type === "right") {
      containerRef.current!.scrollBy({
        left: scrollIncrement,
        behavior: "smooth"
      })
    }
  }

  const handleGapClick = useCallback(
    (x: number, y: number, target: HTMLElement) => {
      if (isDragging || isChainageDragging || isSegmentDragging) return;
      closeChainagePopups();
      setpopupDetail(null);
      
      const rect = target.getBoundingClientRect();
      
      const relativeX = x - rect.left + target.scrollLeft;
      const relativeY = y - rect.top;
      
      const globalX = x;
      const globalY = y;
      
      
      setPopupTask({ 
        x: relativeX,
        y: relativeY,
        globalX: globalX,
        globalY: globalY
      });
    },
    [isDragging, isChainageDragging, isSegmentDragging]
  );


  // Updated task handlers to use API
  const handleTaskUpdate = useCallback(
    async (updatedTaskData: Task) => {
      if (selectedTask) {
        const payload = { 
          name: updatedTaskData.name,
          detail: updatedTaskData.detail,
          alarm_distance: updatedTaskData.alarm_distance,
          warning_distance: updatedTaskData.warning_distance
        };
        const updatedTask = await updateTask(
          selectedTask.task.task.task_id,
          blockId,
          payload
        );

        if (updatedTask) {
          setSelectedTask(null);
          setShowEdit(false);
        }
      }
    },
    [selectedTask, blockId, updateTask]
  );

  const handleTaskComplete = useCallback(
    async (crewName: string) => {
      if (selectedTask) {
        const completed = await markComplete(
          blockId,
          selectedTask.task.task.task_id,
          crewName,
          true
        );

        if (completed) {
          showSuccess(
            "Task is completed!",
            `${new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })} at ${new Date().toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            })}`
          );
          setSelectedTask(null);
          setpopupDetail(null);
        }
      }
    },
    [selectedTask, blockId, markComplete]
  );

  const handleTaskDelete = useCallback(() => {
    setShowDeleteConfirm(true);
    setTaskToDelete(selectedTask?.index ?? null);
    setpopupDetail(null);
  }, [selectedTask]);

  const confirmDelete = useCallback(
    async () => {
      if (taskToDelete !== null && selectedTask) {
        try {
          await deleteTask(blockId, selectedTask.task.task.task_id);
          showSuccess(
            "Task is deleted!",
            `${new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })} at ${new Date().toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            })}`
          );

          setTaskToDelete(null);
          setShowDeleteConfirm(false);
          setSelectedTask(null);
        } catch (error) {
          console.error("Failed to delete task:", error);
        }
      }
    },
    [taskToDelete, selectedTask, blockId, deleteTask]
  );

  const handleEditTask = useCallback(() => {
    if (selectedTask && popupDetail) {
      const containerRect = wrapperRef.current?.getBoundingClientRect();
      if (containerRect) {
        const globalX = containerRect.left + popupDetail.x;
        const globalY = containerRect.top + popupDetail.y;
        
        setEditPosition({ x: globalX, y: globalY });
      }
    }
    
    setShowEdit(true);
  }, [selectedTask, popupDetail]);


  const handleTaskClick = useCallback(
    (x: number, y: number, target: HTMLElement, taskIndex: number) => {
      // Don't process click if currently dragging or just finished dragging
      if (isDragging || justDragged || isChainageDragging || chainageJustDragged || isSegmentDragging || segmentJustDragged) return;

      closeChainagePopups();

      const rect = target.getBoundingClientRect();  
      const getTaskItemSize = () => {
        switch (screenRes) {
          case "3k": return 64; // 3k:w-16 = 64px
          case "4k": return 96; // 4k:w-24 = 96px
          default: return 40;   // 2k:w-[40px] = 40px
        }
      };

      const taskItemSize = getTaskItemSize();
      const taskCenterX = positionedTasks[taskIndex].x + (taskItemSize / 2);
      
      const chainage = Math.round((panelLength * responsiveMeterScale - taskCenterX) / responsiveMeterScale);

      const getPopupDimensions = () => {
        switch (screenRes) {
          case "3k": return { width: 480, height: 400 }; // 30rem = 480px
          case "4k": return { width: 576, height: 480 }; // 36rem = 576px
          default: return { width: 352, height: 320 };   // 22rem = 352px
        }
      };

      const popupDimensions = getPopupDimensions();

      // Check for alert first (higher priority)
      const isNearAlertThreshold = (() => {
        if (!fetchedChainages || fetchedChainages.length === 0) return false;
        
        // if task completed
        if (positionedTasks[taskIndex].task.is_complete) return false;

        const alertDistance = positionedTasks[taskIndex].task.alarm_distance;
        if (isNaN(alertDistance)) return false;
        
        // Find chainage with lowest starting_position (the last chainage)
        const lastChainage = fetchedChainages.reduce((prev, curr) => 
          curr.starting_position < prev.starting_position ? curr : prev
        );
        const lastChainagePosition = panelLength - lastChainage.starting_position + lastChainage["length"];
        
        // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
        const buttonAreaOffset = 200;
        const adjustedTaskCenterX = taskCenterX - buttonAreaOffset;
        const taskPositionMeters = adjustedTaskCenterX / responsiveMeterScale;
        const distance = Math.abs(taskPositionMeters - lastChainagePosition);
        
        return distance <= alertDistance || lastChainagePosition > taskPositionMeters;
      })();

      // Check for warning only if no alert
      const isNearWarningThreshold = !isNearAlertThreshold && (() => {
        if (!fetchedChainages || fetchedChainages.length === 0) return false;
        
        // if task complete
        if (positionedTasks[taskIndex].task.is_complete) return false;

        const warningDistance = positionedTasks[taskIndex].task.warning_distance;
        if (isNaN(warningDistance)) return false;
        
        // Find chainage with lowest starting_position (the last chainage)
        const lastChainage = fetchedChainages.reduce((prev, curr) => 
          curr.starting_position < prev.starting_position ? curr : prev
        );
        const lastChainagePosition = panelLength - lastChainage.starting_position + lastChainage["length"];
        
        // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
        const buttonAreaOffset = 200;
        const adjustedTaskCenterX = taskCenterX - buttonAreaOffset;
        const taskPositionMeters = adjustedTaskCenterX / responsiveMeterScale;
        const distance = Math.abs(taskPositionMeters - lastChainagePosition);
        
        return distance <= warningDistance || lastChainagePosition > taskPositionMeters;
      })();

      const optimalPosition = calculateOptimalPopupPosition(
        x,
        y,
        popupDimensions.width,
        popupDimensions.height,
        target
      );


      setSelectedTask({
        task: positionedTasks[taskIndex],
        index: taskIndex,
      });
      setpopupDetail({ 
        x: optimalPosition.x - rect.left + target.scrollLeft, 
        y: optimalPosition.y - rect.top 
      });
      setShowEdit(false);

      const isCompleted = positionedTasks[taskIndex].task.is_complete;
      setShowAlertInDetail(isNearAlertThreshold && !isCompleted);
      setShowWarningInDetail(isNearWarningThreshold && !isCompleted);
    },
    [isDragging, justDragged, isChainageDragging, chainageJustDragged, isSegmentDragging, segmentJustDragged, positionedTasks, responsiveMeterScale, panelLength, fetchedChainages]
  );

  const getTaskItemSize = useCallback(() => {
    switch (screenRes) {
      case "3k": return 64; // 3k:w-16 = 64px
      case "4k": return 96; // 4k:w-24 = 96px
      default: return 40;   // 2k:w-[40px] = 40px
    }
  }, [screenRes]);

  const getTaskCenterX = useCallback((taskX: number) => {
    const taskItemSize = getTaskItemSize();
    return taskX + (taskItemSize / 2);
  }, [getTaskItemSize]);

  const getChainageFromTaskX = useCallback((taskX: number) => {
    const taskCenterX = getTaskCenterX(taskX);
    // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
    const buttonAreaOffset = 200;
    const adjustedTaskX = taskX - buttonAreaOffset;
    return Math.round((panelLength * responsiveMeterScale - adjustedTaskX) / responsiveMeterScale);
  }, [getTaskCenterX, panelLength, responsiveMeterScale]);

  const handleCompletePillar = useCallback((gateroad: "Maingate" | "Tailgate") => {
  }, []);

  const handleAddPillar = useCallback((gateroad: "Maingate" | "Tailgate") => {
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    
    setShowCreatePillarPopup({
      isOpen: true,
      position: { x: centerX, y: centerY },
      gateroad
    });
  }, []);

  const handleCreatePillarFromLine = useCallback((gateroad: "Maingate" | "Tailgate", event: React.MouseEvent) => {
    const x = event.clientX;
    const y = event.clientY;
    
    setShowCreatePillarPopup({
      isOpen: true,
      position: { x, y },
      gateroad
    });
  }, []);

  const handleCreateTask = useCallback(
  (_taskData: Task) => {
    setPopupTask(null);
  },
  []
);

  const closeTaskPopups = useCallback(() => {
    setPopupTask(null);
    setpopupDetail(null);
    setSelectedTask(null);
    setShowEdit(false);
    setShowDeleteConfirm(false);
    setWarningPopup(null);
    setAlertPopup(null);
    setShowWarningInDetail(false);
    setShowAlertInDetail(false);
  }, []);

  const closeChainagePopups = useCallback(() => {
    setSelectedChainageMeter(null);
    setShowCreateChainage(false);
    setSelectedChainage(null);
    setPopupChainagePosition(null);
    setShowDetailChainage(false);
    setShowEditChainage(false);
    setShowDeleteChainage(false);
  }, []);

  const closeSegmentPopups = useCallback(() => {
    setSelectedSegment(null);
    setPopupSegmentPosition(null);
    setShowDetailSegment(false);
    setShowEditSegment(false);
    setShowDeleteSegment(false);
    setSelectedSegmentId(null);
    setShowAddButton(false);
  }, []);

  const closeAllPopup = useCallback(() => {
    setPopupTask(null);
    setpopupDetail(null);
    setSelectedTask(null);
    setShowEdit(false);
    setShowDeleteConfirm(false);
    setSelectedChainageMeter(null);
    setShowCreateChainage(false);
    setSelectedChainage(null);
    setPopupChainagePosition(null);
    setShowDetailChainage(false);
    setShowEditChainage(false);
    setShowDeleteChainage(false);
    setWarningPopup(null);
    setAlertPopup(null);
    setShowWarningInDetail(false);
    setShowAlertInDetail(false);
    // Add pillar popup closers
    closePillarPopups();
    // Add segment popup closers
    closeSegmentPopups();
  }, [closePillarPopups, closeSegmentPopups]);

      // Add click outside handler for chainage popups and selection
      useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
          const target = event.target as HTMLElement;
          
          // Check if click is on a chainage item or its children
          const isClickOnChainage = target.closest('.chainage-item');
          
          // Check if click is on a segment item or its children
          const isClickOnSegment = target.closest('.segment-item');
          
          // Check if click is inside any chainage popup
          const isClickInsidePopup = target.closest('[data-chainage-popup]');
          
          // Check if click is inside any segment popup
          const isClickInsideSegmentPopup = target.closest('[data-segment-popup]');
          
          // Check if click is on dropdown/select elements (from shadcn/ui)
          const isClickOnSelect = target.closest('[role="listbox"]') || 
                                  target.closest('[role="option"]') ||
                                  target.closest('[data-radix-select-viewport]') ||
                                  target.closest('[data-radix-popper-content-wrapper]');
          
          // Check if click is on the Add Segment button (+ button)
          const isClickOnAddButton = target.closest('[data-add-segment-button]');
          
          // If click is not on chainage, segment, popup, select dropdown, or add button
          if (!isClickOnChainage && !isClickOnSegment && !isClickInsidePopup && !isClickInsideSegmentPopup && !isClickOnSelect && !isClickOnAddButton) {
            // Reset chainage selection (make it transparent again)
            setSelectedChainageId(null);
            
            // Reset segment selection
            setSelectedSegmentId(null);
            setShowAddButton(false);
            
            // Check if any chainage popup is open
            const isAnyChainagePopupOpen = showDetailChainage || showEditChainage || showDeleteChainage || showCreateChainage;
            
            // Close all chainage popups if any is open
            if (isAnyChainagePopupOpen) {
              closeChainagePopups();
            }
            
            // Close segment popups if any is open
            const isAnySegmentPopupOpen = showDetailSegment || showEditSegment || showDeleteSegment;
            if (isAnySegmentPopupOpen) {
              closeSegmentPopups();
            }
            
            // Close segment dialog if open (but not if clicking the add button)
            if (showAddSegmentDialog && !isClickOnAddButton) {
              setShowAddSegmentDialog(false);
            }
          }
        };
    
    // Add event listener with slight delay to avoid conflicts with popup opening
    const timeoutId = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 100);
    
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDetailChainage, showEditChainage, showDeleteChainage, showCreateChainage, showDetailSegment, showEditSegment, showDeleteSegment, showAddSegmentDialog, closeChainagePopups, closeSegmentPopups]);

  // View mode change handler
  const handleViewModeChange = useCallback((mode: 'normal' | 'overview') => {
    setViewMode(mode);
  }, []);

  useEffect(() => {
    if (isDragging || isChainageDragging || isSegmentDragging) {
      closeAllPopup();
    }
  }, [isDragging, isChainageDragging, isSegmentDragging, closeAllPopup]);

  // Update responsive meter scale when zoom level changes
  useEffect(() => {
    const newMeterScale = getResponsiveMeterScale(screenRes, zoomLevel);
    setResponsiveMeterScale(newMeterScale);
    
  }, [zoomLevel, screenRes, panelLength]);

  // Update task positions when zoom level changes to maintain correct meter positions
  const prevMeterScaleRef = useRef<number>(getResponsiveMeterScale(screenRes, 100));
  
  useEffect(() => {
    const newMeterScale = getResponsiveMeterScale(screenRes, zoomLevel);
    const oldMeterScale = prevMeterScaleRef.current;
    const scaleFactor = newMeterScale / oldMeterScale;
    
    // Only update if scale factor is significantly different (avoid unnecessary updates)
    if (Math.abs(scaleFactor - 1) > 0.01) {
      // Update task positions to maintain the same meter positions
      setPositionedTasks(prevTasks => {
        if (prevTasks.length === 0) return prevTasks;
        
        const updatedTasks = prevTasks.map(task => {
          // Calculate the meter position from the current pixel position using the same logic as getChainageFromTaskX
          const buttonAreaOffset = 200;
          const taskCenterX = task.x + (getTaskItemSize() / 2); // Get task center X
          const adjustedTaskX = taskCenterX - buttonAreaOffset;
          const meterPosition = Math.round((panelLength * oldMeterScale - adjustedTaskX) / oldMeterScale);
          
          // Convert back to pixel position with new meter scale
          const newAdjustedTaskX = panelLength * newMeterScale - (meterPosition * newMeterScale);
          const newTaskCenterX = newAdjustedTaskX + buttonAreaOffset;
          const newPixelPosition = newTaskCenterX - (getTaskItemSize() / 2);
          
          return {
            ...task,
            x: newPixelPosition
          };
        });
        
        
        return updatedTasks;
      });
      
      prevMeterScaleRef.current = newMeterScale;
    }
  }, [zoomLevel, screenRes, panelLength]);

  // Update scrollbar visibility when zoom level or panel length changes
  useEffect(() => {
    // Calculate if scrolling is needed
    // We need scroll when the total panel width exceeds viewport width
    // Also consider additional space needed for lock/unlock gate buttons (200px minimum)
    const totalPanelWidth = panelLength * responsiveMeterScale;
    const additionalButtonSpace = 200; // Minimum space for lock/unlock gate buttons
    const totalRequiredWidth = totalPanelWidth + additionalButtonSpace;
    const needsScroll = totalRequiredWidth > window.innerWidth;
    
    
    setShowScrollbar(needsScroll);
  }, [zoomLevel, panelLength, responsiveMeterScale]);

  // Update scrollbar visibility when fetchedBlockDetail changes
  useEffect(() => {
    if (fetchedBlockDetail?.length) {
      const totalPanelWidth = (fetchedBlockDetail.length || 400) * responsiveMeterScale;
      const additionalButtonSpace = 200; // Minimum space for lock/unlock gate buttons
      const totalRequiredWidth = totalPanelWidth + additionalButtonSpace;
      const needsScroll = totalRequiredWidth > window.innerWidth;
      setShowScrollbar(needsScroll);
    }
  }, [fetchedBlockDetail?.length, responsiveMeterScale]);

  // Recalculate text sizes and spacing when zoom level changes
  const textSizes = useMemo(() => getResponsiveTextSizes(screenRes, zoomLevel), [screenRes, zoomLevel]);
  const spacing = useMemo(() => getResponsiveSpacing(screenRes, zoomLevel), [screenRes, zoomLevel]);

  // Chainage handlers (same as before)
  const calculateChainagePosition = useCallback((event: React.MouseEvent) => {
    const targetElement = event.currentTarget as HTMLElement;
    const currentMeter = Number(targetElement.dataset.meter);
    const target = panelWrapper.current as HTMLElement;
    const rect = target.getBoundingClientRect();
    if (rect) {
      // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
      const buttonAreaOffset = 200;
      const adjustedScrollLeft = target.scrollLeft - buttonAreaOffset;
      
      const x = event.clientX - rect.left + adjustedScrollLeft;
      const y = event.clientY - rect.top;
      return { x, y, meter: currentMeter };
    }
    return { x: 0, y: 0, meter: currentMeter };
  }, []);

  const handleCloseChainagePopup = useCallback((type: string = "") => {
    if (type === "create") {
      setShowCreateChainage(false);
      setSelectedChainageMeter(null);
    }
    if (type === "update") {
      setPopupChainagePosition(null);
      setShowEditChainage(false);
      setSelectedChainage(null);
    }
    setShowDeleteChainage(false);
    setPopupChainagePosition(null);
    setShowEditChainage(false);
    setSelectedChainage(null);
  }, []);

  const selectChainageLine = useCallback(
    (event: React.MouseEvent) => {
      closeTaskPopups();
      const { x, y, meter } = calculateChainagePosition(event);
      setSelectedChainageMeter({ x, y, meter });
      setPopupChainagePosition({ x, y });
      setShowCreateChainage(true);
      setPopupChainagePosition(null);
      setSelectedChainage(null);
    },
    [calculateChainagePosition]
  );

  const handleClickChainage = useCallback(
    (event: React.MouseEvent, mc: Chainage) => {
      // Don't process click if currently dragging chainage or just finished dragging
      if (isChainageDragging || chainageJustDragged) return;
      
      closeTaskPopups();
      const { x, y } = calculateChainagePosition(event);
      
      // Set selected chainage for transparency control (make it solid)
      setSelectedChainageId(mc.chainage_id);
      
      // Show detail popup
      setSelectedChainage(mc);
      setPopupChainagePosition({ x, y });
      setShowDetailChainage(true);
      setShowCreateChainage(false);
      setSelectedChainageMeter(null);
      setShowEditChainage(false);
    },
    [calculateChainagePosition, isChainageDragging, chainageJustDragged]
  );

  const handleClickEditChainage = useCallback((_event: React.MouseEvent) => {
    closeTaskPopups();
    setShowDetailChainage(false);
    setShowEditChainage(true);
  }, [closeTaskPopups]);

  const handleClickDeleteChainage = useCallback((_event: React.MouseEvent) => {
    setShowDetailChainage(false);
    setShowDeleteChainage(true);
  }, []);

  const handleWarningClick = useCallback(
    (taskIndex: number, position: { x: number; y: number }) => {
      closeChainagePopups();
      setPopupTask(null);
      setpopupDetail(null);
      setSelectedTask(null);
      setShowEdit(false);

      let currentDistance = 0;
      if (fetchedChainages && fetchedChainages.length > 0) {
        // Find chainage with lowest starting_position (the last chainage)
        const lastChainage = fetchedChainages.reduce((prev, curr) => 
          curr.starting_position < prev.starting_position ? curr : prev
        );
        const lastChainagePosition =
          panelLength -
          lastChainage.starting_position +
          lastChainage["length"];
        
        // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
        const buttonAreaOffset = 200;
        const adjustedTaskX = positionedTasks[taskIndex].x - buttonAreaOffset;
        const taskPosition = adjustedTaskX / responsiveMeterScale;
        currentDistance = Math.abs(taskPosition - lastChainagePosition);
      }

      setWarningPopup({ taskIndex, position, currentDistance });
    },
    [panelLength, positionedTasks, responsiveMeterScale, fetchedChainages, closeChainagePopups]
  );

  const handleAlertClick = useCallback(
    (taskIndex: number, position: { x: number; y: number }) => {
      closeChainagePopups();
      setpopupDetail(null);
      setSelectedTask(null);
      setShowEdit(false);
      setWarningPopup(null);

      let currentDistance = 0;
      if (fetchedChainages && fetchedChainages.length > 0) {
        // Find chainage with lowest starting_position (the last chainage)
        const lastChainage = fetchedChainages.reduce((prev, curr) => 
          curr.starting_position < prev.starting_position ? curr : prev
        );
        const lastChainagePosition =
          panelLength -
          lastChainage.starting_position +
          lastChainage["length"];
        
        // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
        const buttonAreaOffset = 200;
        const adjustedTaskX = positionedTasks[taskIndex].x - buttonAreaOffset;
        const taskPosition = adjustedTaskX / responsiveMeterScale;
        currentDistance = Math.abs(taskPosition - lastChainagePosition);
      }

      setAlertPopup({ taskIndex, position, currentDistance });
    },
    [panelLength, positionedTasks, responsiveMeterScale, fetchedChainages, closeChainagePopups]
  );

  const panelMeterMarks = useMemo(() => {
    return (
      Array.from({ length: panelLength }, (_, i) => {
        const meterMark = panelLength - 1 - i;
        const isMainMark = meterMark % 25 === 0;
        const isMediumMark = meterMark % 5 === 0;
        const isSmallMark = meterMark % 1 === 0;
        
        // Calculate position with button area offset
        const buttonAreaOffset = 200;
        const meterPosition = (panelLength - 1 - meterMark) * responsiveMeterScale + buttonAreaOffset;

        return (
          <div
            key={i}
            className="absolute flex flex-col justify-center items-center h-full"
            style={{ 
              width: responsiveMeterScale,
              left: `${meterPosition}px`
            }}
            data-meter={meterMark}
            onClick={(e) => selectChainageLine(e)}
          >
            {isMainMark && (
              <div
                className="absolute bg-zinc-700"
                style={{
                  width: "2px",
                  height: `${spacing.markHeight.main}px`,
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                }}
              ></div>
            )}

            {isMediumMark && !isMainMark && (
              <div
                className="absolute bg-zinc-700"
                style={{
                  width: "1px",
                  height: `${spacing.markHeight.medium}px`,
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                }}
              ></div>
            )}

            {isSmallMark && !isMediumMark && (
              <div
                className="absolute bg-zinc-700"
                style={{
                  width: "1px",
                  height: `${spacing.markHeight.small}px`,
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                }}
              ></div>
            )}

            {isMediumMark && (
              <div
                className={`absolute text-zinc-600 ${
                  isMainMark
                    ? `${textSizes.mainLabel} font-bold`
                    : `${textSizes.mediumLabel} text-zinc-700`
                }`}
                style={{
                  top: "50%",
                  left: "50%",
                  transform: `translate(-50%, calc(-50% + ${
                    isMainMark
                      ? spacing.labelOffset.main
                      : spacing.labelOffset.medium
                  }))`,
                  whiteSpace: "nowrap",
                  zIndex: 10,
                }}
              >
                {meterMark}
              </div>
            )}
          </div>
        );
      })
    )
  }, [
    panelLength,
    responsiveMeterScale,
    spacing.markHeight.main,
    spacing.markHeight.medium,
    spacing.markHeight.small,
    spacing.labelOffset.main,
    spacing.labelOffset.medium,
    textSizes.mainLabel,
    textSizes.mediumLabel,
  ])

  // Loading states
  if (isFetchingBlock || isLoadingTasks || isLoadingCrews || isFetchingSegment) {
    return (
      <div
        className="flex flex-col bg-zinc-950 text-white overflow-hidden block-page"
        style={{ height: "100vh" }}
      >
        <div className="flex items-center justify-center h-full">
          <div className="text-zinc-400 2k:text-base 3k:text-xl 4k:text-3xl">Loading block details...</div>
        </div>
      </div>
    );
  }

  // Error state (exclude segmentFetchError since segments API might not exist yet)
  if (blockFetchError || pillarsError || taskError) {
    return (
      <div
        className="flex flex-col bg-zinc-950 text-white overflow-hidden block-page"
        style={{ height: "100vh" }}
      >
        <div className="flex items-center justify-center h-full">
          <div className="text-red-400">
            Error loading data: {blockFetchError?.message || pillarsError || taskError?.message}
          </div>
        </div>
      </div>
    );
  }

  // Not found state
  if (!fetchedBlockDetail) {
    return (
      <div
        className="flex flex-col bg-zinc-950 text-white overflow-hidden block-page"
        style={{ height: "100vh" }}
      >
        <div className="flex items-center justify-center h-full">
          <div className="text-red-400">Block not found</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col bg-zinc-950 text-white overflow-hidden block-page"
      style={{ height: "100vh" }}
    >
      <style jsx>{`
        .block-page .custom-scrollbar::-webkit-scrollbar {
          height: 40px;
        }
        .block-page .custom-scrollbar::-webkit-scrollbar-track {
          background: #27272a;
          border-top: 1px solid #3f3f46;
          border-radius: 6px;
        }
        .block-page .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #52525b;
          border-radius: 100px;
          border: 14px solid #09090b;
        }
        .block-page .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #71717a;
        }
        .block-page .custom-scrollbar::-webkit-scrollbar-track-piece {
          background: #09090b;
        }
        .block-page .custom-scrollbar::-webkit-scrollbar-button:horizontal:decrement {
          width: 60px;
          height: 40px;
          background: #09090b;
          border-top: 1px solid #3f3f46;
          border-right: 1px solid #3f3f46;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='%23ffffff' viewBox='0 0 24 24'%3E%3Cpath d='M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: center;
          background-size: 20px;
        }
        .block-page .custom-scrollbar::-webkit-scrollbar-button:horizontal:increment {
          width: 60px;
          height: 40px;
          background: #09090b;
          border-top: 1px solid #3f3f46;
          border-left: 1px solid #3f3f46;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='%23ffffff' viewBox='0 0 24 24'%3E%3Cpath d='M8.59 16.59L10 18l6-6-6-6-1.41 1.41L13.17 12z'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: center;
          background-size: 20px;
        }
        .block-page .custom-scrollbar::-webkit-scrollbar-button:hover {
          background-color: #27272a;
        }
        .block-page .custom-scrollbar::-webkit-scrollbar-corner {
          background: #09090b;
        }
        
        /* Chainage hover effects */
        .chainage-item {
          transition: all 0.2s ease-out;
        }
        
        .chainage-item:hover {
          transform: scale(1.02);
        }
        
        .chainage-item.dragging {
          transform: scale(1.05);
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2);
        }
      `}</style>

      <div ref={headerRef}>
        <Header
          variant="detail"
          detailTitle={fetchedBlockDetail?.title}
          detailSubtitle={`Secondary Details ( ${DateFormatter.toDDMMMYYYY(
            fetchedBlockDetail?.created_at
          )} / ${fetchedBlockDetail?.length || 0}m )`}
          onBack={() => router.back()}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          chainageMode={chainageMode}
          onChainageModeChange={(mode) => {
            setChainageMode(mode);
          }}
          crews={crews || []}
              onCrewClick={(crew) => {
                // Handle crew click if needed
              }}
          taskListComponent={
            <TaskListFloating
              tasks={positionedTasks}
              meterScale={responsiveMeterScale}
              headerOffset={headerRef.current?.offsetHeight}
              crews={crews}
            />
          }
        />
      </div>

      <div className="relative" style={{ height: contentHeight }}>

        {/* Scrollbar button left, right - Only show when content needs scrolling */}
        {showScrollbar && (
          <>
            <div
              className="fixed bottom-0 left-0 z-[100] h-[40px] w-[60px] cursor-pointer translate-y-50 text-white border border-zinc-500 flex items-center justify-center bg-zinc-950"
              onClick={() => handleScrollButton('left')}
            >
              <ArrowLeft className="w-[20px]" />
            </div>
            <div className="fixed bottom-0 left-[60px] z-[100] h-[40px] w-[calc(100vw-120px)] pointer-events-none border-t border-t-zinc-500"></div>
            <div
              className="fixed bottom-0 right-0 z-[100] h-[40px] w-[60px] cursor-pointer translate-y-50 text-white border border-zinc-500 flex items-center justify-center bg-zinc-950"
              onClick={() => handleScrollButton('right')}
            >
              <ArrowRight className="w-[20px]" />
            </div>
          </>
        )}

        <div
          ref={containerRef}
          className={`relative w-full ${showScrollbar ? 'custom-scrollbar' : ''}`}
          style={{
            height: contentHeight,
            overflowX: showScrollbar ? "auto" : "hidden",
            overflowY: "hidden",
          }}
        >
          <div
            ref={wrapperRef}
            className="relative flex flex-col min-w-max"
            style={{
              width: Math.max(panelLength * responsiveMeterScale + 200, panelLength * responsiveMeterScale),
              height: "100%",
            }}
          >
            {/* gap */}
            <div
              className="w-full cursor-pointer bg-zinc-950"
              style={{ height: METER_GAP * responsiveMeterScale }}
              onClick={(e) =>
                handleGapClick(e.clientX, e.clientY, wrapperRef.current!)
              }
            />

            {/* Top Pillar */}
            {isFetchingPillars ? (
              <div
                className="w-full flex items-center justify-center bg-zinc-900"
                style={{ height: sectionHeight }}
              >
                <div className="text-zinc-400">Loading pillars...</div>
              </div>
            ) : maingatePillars && maingatePillars.length > 0 ? (
              <PillarWithCompleteButton
                dataList={maingatePillars}
                sectionHeight={sectionHeight}
                gapClick={handleGapClick}
                wrapperRef={wrapperRef}
                meterScale={responsiveMeterScale}
                gateroad="Maingate"
                onComplete={() => handleCompletePillar("Maingate")}
                onAddPillar={() => handleAddPillar("Maingate")}
                onPillarClick={handlePillarClick}
                panelLength={panelLength}
                blockId={blockId}
                blockStatus={fetchedBlockDetail?.status}
              />
            ) : (
              <PillarCreateLine
                sectionHeight={sectionHeight}
                panelLength={panelLength}
                meterScale={responsiveMeterScale}
                gateroad="Maingate"
                onClick={(e:any) => handleCreatePillarFromLine("Maingate", e)}
              />
            )}

            {/* Gap */}
            <div
              className="w-full cursor-pointer bg-zinc-950"
              style={{ height: METER_GAP * responsiveMeterScale }}
              onClick={(e) =>
                handleGapClick(e.clientX, e.clientY, wrapperRef.current!)
              }
            />

            {/* Panel */}
            <div
              className="relative flex border-y border-zinc-600 bg-zinc-800 justify-end"
              style={{ height: panelHeight }}
              ref={panelWrapper}
            >
              {/* Panel Loading */}
              {isFetchingChainage && (
                <div className="absolute top-0 z-20 h-full w-screen flex items-center justify-center border-zinc-600 bg-zinc-800">
                  <div className="flex gap-2">
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                    <div className="text-zinc-50">Loading chainage...</div>
                  </div>
                </div>
              )}

              {/* Overlay all chainage */}
              {chainages && chainages.length ? chainages.map((mc, i) => {
                const isBeingDragged = isChainageDragging && draggedChainageId === mc.chainage_id;
                const currentLength = getDraggedLength(mc.chainage_id);
                const resizeHandlePosition = getResizeHandlePosition(mc.chainage_id);
                const pillarPosition = getPillarPosition(mc.chainage_id);
                
                // Calculate position and width
                const buttonAreaOffset = 200;
                const chainageX = (panelLength - mc.starting_position) * responsiveMeterScale + buttonAreaOffset;
                const width = Math.max(1, currentLength * responsiveMeterScale - 5); // Ensure minimum width
                
                // Determine if this is the last chainage based on starting_position (lowest = last)
                // Chainage with lowest starting_position is the one that should be draggable
                const minStartingPosition = Math.min(...chainages.map(c => c.starting_position));
                const isLastChainage = mc.starting_position === minStartingPosition;
                
                const isSelected = selectedChainageId === mc.chainage_id;
                
                return (
                  <ChainageItem
                    key={mc.chainage_id}
                    chainage={mc}
                    index={i}
                    position={{ x: chainageX, y: 0 }}
                    width={width}
                    isBeingDragged={isBeingDragged}
                    isLastChainage={isLastChainage}
                    isSelected={isSelected}
                    onMouseDown={() => {}} // Not used for main chainage bar
                    onTouchStart={() => {}} // Not used for main chainage bar
                    onClick={handleClickChainage}
                    onResizeHandleMouseDown={startChainageDrag}
                    onResizeHandleTouchStart={startChainageDrag}
                    meterScale={responsiveMeterScale}
                    panelLength={panelLength}
                    resizeHandlePosition={resizeHandlePosition}
                    currentLength={currentLength}
                    pillarPosition={pillarPosition}
                    crews={crews}
                    chainageMode={chainageMode}
                  />
                )
              }) : ""}

              {/* Overlay Select Chainage */}
              {selectedChainage != null && showDetailChainage && (
                <ChainageDetailPopupStandard
                  data={selectedChainage}
                  position={popupChainagePosition}
                  onUpdate={handleClickEditChainage}
                  onDelete={handleClickDeleteChainage}
                  onClose={() => {
                    setShowDetailChainage(false);
                    setSelectedChainage(null);
                    setPopupChainagePosition(null);
                    setSelectedChainageId(null);
                  }}
                />
              )}

              {selectedChainage != null && showEditChainage && (
                <ChainageEditPopupStandard
                  data={selectedChainage}
                  position={popupChainagePosition}
                  onClose={handleCloseChainagePopup}
                />
              )}

              {selectedChainage != null && showDeleteChainage && (
                <ChainageDeletePopupStandard
                  data={selectedChainage}
                  position={popupChainagePosition}
                  onClose={handleCloseChainagePopup}
                />
              )}
            
              {/* Overlay Selected Chainage Meter Line */}
              {fetchedChainages && selectedChainageMeter !== null && (() => {
                // Find chainage with lowest starting_position (the last chainage)
                const lastChainage = fetchedChainages.length > 0
                  ? fetchedChainages.reduce((prev, curr) => 
                      curr.starting_position < prev.starting_position ? curr : prev
                    )
                  : null;
                const lastStarting = lastChainage?.starting_position || panelLength;
                const lastLength = lastChainage?.["length"] || 0;
                const lastPosition = lastStarting - lastLength;
                // Adjust for button area offset (200px minimum space for lock/unlock gate buttons)
                const buttonAreaOffset = 200;
                const lastLeft = (panelLength - lastPosition) * responsiveMeterScale + buttonAreaOffset;
                const chainageWidth = lastPosition - selectedChainageMeter.meter;

                return (
                  <div
                    className="absolute z-[10] top-0 bottom-0 bg-primary-foreground [background-image:repeating-linear-gradient(-45deg,#fb923cb3_0_5px,#3c3a44_6px_24px)] opacity-60 pointer-events-none"
                    style={{
                      width: `${chainageWidth * responsiveMeterScale - 5}px`,
                      left: `${lastLeft}px`,
                      zIndex: 11,
                    }}
                  ></div>
                )
              })()}

              {/* Popup Selected Chainage */}
              {selectedChainageMeter !== null && showCreateChainage && (
                <ChainageCreatePopup
                  dataList={fetchedChainages}
                  data={selectedChainageMeter}
                  onClose={handleCloseChainagePopup}
                  panelLength={panelLength}
                />
              )}

              {/* Panel meter marks */}
              {panelMeterMarks}
            </div>

            {/* Gap */}
            <div
              className="w-full cursor-pointer bg-zinc-950"
              style={{ height: METER_GAP * responsiveMeterScale }}
              onClick={(e) =>
                handleGapClick(e.clientX, e.clientY, wrapperRef.current!)
              }
            />

            {/* Bottom pillar */}
            {isFetchingPillars ? (
              <div
                className="w-full flex items-center justify-center bg-zinc-900"
                style={{ height: sectionHeight }}
              >
                <div className="text-zinc-400">Loading pillars...</div>
              </div>
            ) : tailgatePillars && tailgatePillars.length > 0 ? (
              <PillarWithCompleteButton
                dataList={tailgatePillars}
                sectionHeight={sectionHeight}
                gapClick={handleGapClick}
                wrapperRef={wrapperRef}
                meterScale={responsiveMeterScale}
                gateroad="Tailgate"
                onComplete={() => handleCompletePillar("Tailgate")}
                onAddPillar={() => handleAddPillar("Tailgate")}
                onPillarClick={handlePillarClick}
                panelLength={panelLength}
                blockId={blockId}
                blockStatus={fetchedBlockDetail?.status}
              />
            ) : (
              <PillarCreateLine
                sectionHeight={sectionHeight}
                panelLength={panelLength}
                meterScale={responsiveMeterScale}
                gateroad="Tailgate"
                onClick={(e) => handleCreatePillarFromLine("Tailgate", e)}
              />
            )}

            {/* gap */}
            <div
              className="w-full cursor-pointer bg-zinc-950"
              style={{ height: METER_GAP * responsiveMeterScale }}
              onClick={(e) =>
                handleGapClick(e.clientX, e.clientY, wrapperRef.current!)
              }
            />

            {/* Monorail */}
            <Monorail
              segments={segments}
              panelLength={panelLength}
              meterScale={responsiveMeterScale}
              crews={crews}
              isDragging={isSegmentDragging}
              draggedSegmentId={draggedSegmentIdForSave || draggedSegmentId} // Use stored ID if available, otherwise use current dragged ID
              getDraggedLength={getSegmentDraggedLength}
              getResizeHandlePosition={getSegmentResizeHandlePosition}
              getPillarPosition={getSegmentPillarPosition}
              onSegmentClick={(e, segment) => {
                if (isSegmentDragging || segmentJustDragged) return;
                
                // Close other popups (chainage, task) but not segment popups yet
                closeChainagePopups();
                closeTaskPopups();
                
                // Only allow selection for the last segment (lowest starting_position; chainage decreases to the right)
                const allSegmentsForCheck = Array.isArray(segments) 
                  ? (pendingSegment ? [...segments, pendingSegment] : segments)
                  : (pendingSegment ? [pendingSegment] : []);
                
                if (allSegmentsForCheck.length === 0) {
                  console.warn('No segments to check');
                  return;
                }
                
                const minStartingPosition = Math.min(...allSegmentsForCheck.map(s => s.starting_position));
                const isPending = pendingSegment?.chainage_id === segment.chainage_id;
                if (isPending || segment.starting_position === minStartingPosition) {
                  setSelectedSegmentId(segment.chainage_id);
                  setSelectedSegment(segment);
                  // Calculate popup position using getBoundingClientRect for fixed positioning
                  const rect = e.currentTarget.getBoundingClientRect();
                  
                  // Dialog dimensions (approximate - adjust based on screen size)
                  const getDialogDimensions = () => {
                    const width = window.innerWidth;
                    if (width >= 3840) return { width: 576, height: 300 }; // 4k: w-[36rem]
                    if (width >= 2560) return { width: 448, height: 250 }; // 3k: w-[28rem]
                    if (width >= 1920) return { width: 384, height: 200 }; // 2k: w-96
                    return { width: 288, height: 200 }; // Default: w-72
                  };
                  
                  const { width: dialogWidth, height: dialogHeight } = getDialogDimensions();
                  
                  // Calculate optimal position using global coordinates (for fixed positioning)
                  const globalX = rect.right;
                  const globalY = rect.top;
                  
                  // Check if dialog will go outside viewport horizontally
                  let popupX = globalX;
                  if (popupX + dialogWidth > window.innerWidth) {
                    // Place dialog to the left of the segment
                    popupX = rect.left - dialogWidth - 16;
                    // Ensure it doesn't go outside left edge
                    if (popupX < 16) {
                      popupX = 16;
                    }
                  } else {
                    // Add small offset to the right
                    popupX = globalX + 16;
                  }
                  
                  // Check if dialog will go outside viewport vertically
                  let popupY = globalY;
                  if (popupY + dialogHeight > window.innerHeight) {
                    // Place dialog above the segment
                    popupY = rect.top - dialogHeight - 16;
                    // Ensure it doesn't go outside top edge
                    if (popupY < 16) {
                      popupY = 16;
                    }
                  }
                  
                  const optimalPos = { x: popupX, y: popupY };
                  setPopupSegmentPosition(optimalPos);
                  setShowDetailSegment(true);
                  setShowAddButton(false); // Reset add button state
                } else {
                  setSelectedSegmentId(null);
                  setSelectedSegment(null);
                  setPopupSegmentPosition(null);
                  setShowDetailSegment(false);
                }
              }}
              onResizeHandleMouseDown={startSegmentDrag}
              onResizeHandleTouchStart={startSegmentDrag}
              selectedSegmentId={selectedSegmentId}
              showAddSegmentDialog={showAddSegmentDialog}
              onAddSegmentClick={() => {
                // Check if there are segments
                const hasSegments = Array.isArray(segments) && segments.length > 0;
                
                if (!hasSegments) {
                  // No segments: center the dialog
                  setAddSegmentDialogPosition(null); // null means center in AddSegmentDialog
                } else {
                  // Has segments: Calculate position near the monorail (bottom of screen, near the + button)
                  // Try to find the + button element first
                  const addButton = document.querySelector('[data-add-segment-button]');
                  
                  if (addButton) {
                    const buttonRect = addButton.getBoundingClientRect();
                    // Position dialog to the right and above the button (not too low)
                    const dialogX = buttonRect.right + 16;
                    const dialogY = buttonRect.top - 150; // Position above the button, not too low
                    
                    setAddSegmentDialogPosition({ x: dialogX, y: dialogY });
                  } else {
                    // Fallback: Find last segment to position dialog near it
                    const lastSegment = segments.reduce((prev, curr) => 
                      curr.starting_position < prev.starting_position ? curr : prev
                    );
                    
                    if (lastSegment && wrapperRef.current) {
                      // Calculate position based on last segment
                      const buttonAreaOffset = 200;
                      const segmentX = (panelLength - lastSegment.starting_position) * responsiveMeterScale + buttonAreaOffset;
                      const segmentWidth = lastSegment.length * responsiveMeterScale;
                      const buttonX = segmentX + segmentWidth + 8; // Position after the + button
                      
                      // Get monorail container position - find the monorail element
                      const monorailElement = wrapperRef.current.querySelector('.bg-zinc-800.border-t');
                      if (monorailElement) {
                        const rect = monorailElement.getBoundingClientRect();
                        const dialogX = rect.left + buttonX + 50; // Offset to the right of button
                        const dialogY = rect.top - 150; // Position above the monorail, not too low
                        
                        setAddSegmentDialogPosition({ x: dialogX, y: dialogY });
                      } else {
                        // Fallback: position near bottom but not too low
                        const rect = wrapperRef.current.getBoundingClientRect();
                        const dialogX = rect.left + buttonX + 50;
                        const dialogY = window.innerHeight - 400; // Higher up, not too low
                        
                        setAddSegmentDialogPosition({ x: dialogX, y: dialogY });
                      }
                    }
                  }
                }
                
                setShowAddSegmentDialog(true);
              }}
              onCloseAddSegmentDialog={() => {
                setShowAddSegmentDialog(false);
                setSelectedSegmentId(null);
                setSegmentStartingPosition(null);
                setSegmentLength(null);
              }}
              onMonorailTrackClick={(e) => {
                // Calculate position from click
                if (!wrapperRef.current) return;
                
                const rect = wrapperRef.current.getBoundingClientRect();
                const buttonAreaOffset = 200;
                const clickX = e.clientX - rect.left + wrapperRef.current.scrollLeft - buttonAreaOffset;
                
                // Convert click position to meter position (from right to left, like chainage)
                const clickPositionMeters = (panelLength * responsiveMeterScale - clickX) / responsiveMeterScale;
                
                // Check if clicked position is within any existing segment
                // Segment extends from starting_position to (starting_position - length)
                const isWithinSegment = segments.some(segment => {
                  const segmentEnd = segment.starting_position - segment.length;
                  const segmentStart = segment.starting_position;
                  // Check if click is within segment range (from end to start, going left)
                  return clickPositionMeters >= segmentEnd && clickPositionMeters <= segmentStart;
                });
                
                // If clicked within an existing segment, don't allow adding new segment
                if (isWithinSegment) {
                  return;
                }
                
                // Find last segment (farthest to the right = lowest starting_position, chainage decreases to the right)
                const lastSegment = segments.length > 0 
                  ? segments.reduce((prev, curr) => 
                      curr.starting_position < prev.starting_position ? curr : prev
                    )
                  : null;
                
                // Calculate start position: end of last segment (or panelLength if no segments)
                // Chainage decreases to the right, so append with smaller starting_position
                const lastPosition = lastSegment?.starting_position ?? panelLength;
                const lastWidth = lastSegment?.length ?? 0;
                // Start exactly after the last segment (no extra 1m gap)
                const startPosition = segments.length ? Math.max(0, lastPosition - lastWidth) : panelLength;
                
                // Only allow clicking to the right (smaller chainage) of the last segment's end
                if (clickPositionMeters >= startPosition) {
                  return; // Don't allow clicking to the left/greater chainage
                }
                
                // Calculate length: from start position down to clicked position
                // Ensure minimum length of 1 meter
                const calculatedLength = Math.max(1, startPosition - clickPositionMeters);
                
                // Set starting position and length
                setSegmentStartingPosition(startPosition);
                setSegmentLength(calculatedLength);
                
                // Calculate dialog position near click
                const dialogX = e.clientX + 16;
                const dialogY = e.clientY - 150;
                setAddSegmentDialogPosition({ x: dialogX, y: dialogY });
                
                // Open dialog
                setShowAddSegmentDialog(true);
              }}
              onSaveSegment={async () => {
                // Save pending new segment (API create) first
                if (pendingSegment) {
                  try {
                    // If the pending segment was dragged, use the dragged length; otherwise use its current length
                    const pendingLength = draggedSegmentIdForSave === pendingSegment.chainage_id
                      ? Math.round(getSegmentDraggedLength(pendingSegment.chainage_id))
                      : Math.round(pendingSegment.length);

                    const payload: CreateSegmentPayload = {
                      block_id: pendingSegment.block_id,
                      crew_id: pendingSegment.crew_id,
                      starting_position: pendingSegment.starting_position,
                      length: pendingLength,
                    };

                    await createSegment(payload);

                    showSuccess(
                      "Chainage Saved!",
                      `Chainage has been successfully saved.`
                    );
                    setPendingSegment(null);
                    setDraggedSegmentIdForSave(null);
                    setSelectedSegmentId(null);
                    setShowAddButton(false);
                    queryClient.invalidateQueries({ queryKey: ["segments", blockId] });
                    return;
                  } catch (error) {
                    console.error("Failed to create segment:", error);
                    showError("Failed to create chainage", "Please try again later.");
                    return;
                  }
                }

                if (draggedSegmentIdForSave) {
                  // Save dragged segment changes to localStorage
                  try {
                    const currentLength = getSegmentDraggedLength(draggedSegmentIdForSave);
                    const segmentToUpdate = segments.find(s => s.chainage_id === draggedSegmentIdForSave);
                    
                    if (segmentToUpdate) {
                      const roundedLength = Math.round(currentLength);

                      // TODO: Replace with actual API call when backend is ready
                      // Currently updates localStorage
                      await updateSegment(draggedSegmentIdForSave, {
                        length: roundedLength,
                        starting_position: segmentToUpdate.starting_position,
                        block_id: segmentToUpdate.block_id,
                        crew_id: segmentToUpdate.crew_id
                      });

                      // Show success message
                      showSuccess(
                        "Chainage Updated!",
                        `Chainage length has been updated to ${roundedLength}m.`
                      );

                      // Refresh segment data
                      queryClient.invalidateQueries({ queryKey: ["segments", blockId] });
                    }
                  } catch (error) {
                    console.error("Failed to update segment length:", error);
                    showError("Failed to update segment", "Please try again later.");
                  }
                  
                  setDraggedSegmentIdForSave(null);
                  setPendingSegment(null);
                  // Hide resize handle after save
                  setSelectedSegmentId(null);
                  setShowAddButton(false);
                } else if (pendingSegment) {
                  // Save pending segment (newly created segment) - already in localStorage
                  // Just refresh to ensure consistency
                  showSuccess(
                    "Chainage Saved!",
                    `Chainage has been successfully saved.`
                  );
                  setPendingSegment(null);
                  setShowAddButton(false);
                  queryClient.invalidateQueries({ queryKey: ["segments", blockId] });
                }
              }}
              justDragged={segmentJustDragged}
              pendingSegment={pendingSegment}
              segmentStartingPosition={segmentStartingPosition}
              segmentLength={segmentLength}
              onSegmentCreated={(segment) => {
                if (!segment) return;
                setPendingSegment(segment);
                // Add to segments state immediately for display
                setSegments(prev => {
                  const safePrev = Array.isArray(prev) ? prev : [];
                  return [...safePrev, segment].sort((a, b) => a.starting_position - b.starting_position);
                });
                // Auto-select the newly created segment so resize handle appears (easier to drag 1m segment)
                // But don't show detail popup for newly created segment
                setSelectedSegmentId(segment.chainage_id);
                setShowDetailSegment(false); // Don't show popup for new segment
              }}
              showAddButton={showAddButton}
              addDialogPosition={addSegmentDialogPosition}
            />

            {/* Segment Detail Popup */}
            {selectedSegment && showDetailSegment && popupSegmentPosition && (
              <MonorailChainageDetailPopup
                data={selectedSegment}
                position={popupSegmentPosition}
                crews={crews}
                onAdd={(e) => {
                  setShowDetailSegment(false);
                  // Calculate position for AddSegmentDialog when "Add" is clicked from detail popup
                  const target = e.currentTarget as HTMLButtonElement;
                  const rect = target.getBoundingClientRect();
                  const dialogX = rect.left + 16;
                  const dialogY = rect.top - 50; // Position above the button
                  setAddSegmentDialogPosition({ x: dialogX, y: dialogY });
                  // Reset starting position and length (use default behavior)
                  setSegmentStartingPosition(null);
                  setSegmentLength(null);
                  // Open dialog directly
                  setShowAddSegmentDialog(true);
                }}
                onUpdate={(e) => {
                  setShowDetailSegment(false);
                  
                  // Calculate position for edit popup (same as add segment when clicked from + button)
                  const addButton = document.querySelector('[data-add-segment-button]');
                  
                  if (addButton) {
                    const buttonRect = addButton.getBoundingClientRect();
                    const dialogX = buttonRect.right + 16;
                    const dialogY = buttonRect.top - 150;
                    setPopupSegmentPosition({ x: dialogX, y: dialogY });
                  } else if (selectedSegment && wrapperRef.current) {
                    // Calculate position based on selected segment
                    const buttonAreaOffset = 200;
                    const segmentX = (panelLength - selectedSegment.starting_position) * responsiveMeterScale + buttonAreaOffset;
                    const segmentWidth = selectedSegment.length * responsiveMeterScale;
                    const buttonX = segmentX + segmentWidth + 8;
                    
                    const monorailElement = wrapperRef.current.querySelector('.bg-zinc-800.border-t');
                    if (monorailElement) {
                      const rect = monorailElement.getBoundingClientRect();
                      const dialogX = rect.left + buttonX + 50;
                      const dialogY = rect.top - 150;
                      setPopupSegmentPosition({ x: dialogX, y: dialogY });
                    } else {
                      const rect = wrapperRef.current.getBoundingClientRect();
                      const dialogX = rect.left + buttonX + 50;
                      const dialogY = window.innerHeight - 400;
                      setPopupSegmentPosition({ x: dialogX, y: dialogY });
                    }
                  } else {
                    // Fallback: use existing popup position or center
                    if (!popupSegmentPosition) {
                      setPopupSegmentPosition({ 
                        x: window.innerWidth / 2, 
                        y: window.innerHeight / 2 
                      });
                    }
                  }
                  
                  setShowEditSegment(true);
                }}
                onDelete={(e) => {
                  setShowDetailSegment(false);
                  setShowDeleteSegment(true);
                }}
                onClose={() => {
                  setShowDetailSegment(false);
                  setSelectedSegment(null);
                  setPopupSegmentPosition(null);
                  setSelectedSegmentId(null);
                  setShowAddButton(false);
                }}
              />
            )}

            {/* Segment Edit Popup */}
            {selectedSegment && showEditSegment && popupSegmentPosition && (
              <MonorailChainageEditPopup
                data={selectedSegment}
                crews={crews}
                position={popupSegmentPosition}
                onClose={() => {
                  setShowEditSegment(false);
                  setSelectedSegment(null);
                  setPopupSegmentPosition(null);
                  setSelectedSegmentId(null);
                }}
              />
            )}

            {/* Segment Delete Popup */}
            {selectedSegment && showDeleteSegment && popupSegmentPosition && (
              <MonorailChainageDeletePopup
                data={selectedSegment}
                position={popupSegmentPosition}
                onClose={() => {
                  setShowDeleteSegment(false);
                  setSelectedSegment(null);
                  setPopupSegmentPosition(null);
                  setSelectedSegmentId(null);
                }}
              />
            )}

            {/* Task items - Updated to use positionedTasks */}
            {positionedTasks.map((task, index) => {
              const isBeingDragged = isDragging && draggedIndex === index;
              const position = getDraggedPosition(index);

              return (
                <TaskItem
                  key={`task-${task.task.task_id}-${index}`}
                  task={task}
                  index={index}
                  position={position}
                  isBeingDragged={isBeingDragged}
                  onMouseDown={startDrag}
                  onTouchStart={startDrag}
                  onClick={(e) => {
                    // Only handle click if not currently dragging and not just dragged
                    if (!isDragging && !justDragged) {
                      handleTaskClick(
                        e.clientX,
                        e.clientY,
                        wrapperRef.current!,
                        index
                      );
                    }
                  }}
                  meterScale={responsiveMeterScale}
                  chainages={fetchedChainages}
                  panelLength={panelLength}
                  crews={crews}
                  onWarningClick={handleWarningClick}
                  onAlertClick={handleAlertClick}
                />
              );
            })}

            {/* Popup Create Task */}
            {popupTask && (
              <TaskWrapper
                blockId={blockId}
                x={popupTask.globalX}
                y={popupTask.globalY}
                onCreate={handleCreateTask}
                onClose={() => setPopupTask(null)}
                apiX={popupTask.x}
                apiY={popupTask.y}
              />
            )}

            {/* Detail Task - Updated to pass crews */}
            {popupDetail && selectedTask && !showEdit && (
              <DetailTaskPopup
                x={popupDetail.x}
                y={popupDetail.y}
                task={selectedTask.task.task}
                taskId={selectedTask.task.task.task_id}
                chainage={getChainageFromTaskX(selectedTask.task.x)}
                crews={crews}
                onUpdate={handleEditTask}
                onDetail={() => {}}
                onDelete={handleTaskDelete}
                onComplete={handleTaskComplete}
                onClose={() => {
                  setpopupDetail(null);
                  setSelectedTask(null);
                  setShowWarningInDetail(false);
                  setShowAlertInDetail(false);
                }}
                showWarning={showWarningInDetail}
                showAlert={showAlertInDetail}
              />
            )}

            {/* Edit Task */}
            {showEdit && selectedTask && editPosition && (
              <EditTaskPopup
                x={editPosition.x}
                y={editPosition.y}
                task={selectedTask.task.task}
                taskId={selectedTask.task.task.task_id}
                blockId={blockId}
                chainage={getChainageFromTaskX(selectedTask.task.x)}
                onUpdate={handleTaskUpdate}
                onClose={() => {
                  setShowEdit(false);
                  setEditPosition(null);
                }}
              />
            )}

            {/* Delete Task */}
            <DeleteTaskPopup
              isOpen={showDeleteConfirm}
              onClose={() => {
                setShowDeleteConfirm(false);
                setTaskToDelete(null);
                setSelectedTask(null);
              }}
              onConfirm={confirmDelete}
            />

            {/* Warning Popup */}
            {warningPopup && (
              <WarningPopup
                task={positionedTasks[warningPopup.taskIndex]}
                taskId={positionedTasks[warningPopup.taskIndex].task.task_id}
                position={warningPopup.position}
                currentDistance={warningPopup.currentDistance}
                onClose={() => setWarningPopup(null)}
              />
            )}

            {/* Alert Popup */}
            {alertPopup && (
              <AlertPopup
                task={positionedTasks[alertPopup.taskIndex]}
                taskId={positionedTasks[alertPopup.taskIndex].task.task_id}
                position={alertPopup.position}
                currentDistance={alertPopup.currentDistance}
                onClose={() => setAlertPopup(null)}
              />
            )}
          </div>
        </div>
      </div>

      {/* Add Pillar Popup */}
      {showCreatePillarPopup && (
        <PillarCreatePopup
          isOpen={showCreatePillarPopup.isOpen}
          position={showCreatePillarPopup.position}
          gateroad={showCreatePillarPopup.gateroad}
          blockId={blockId}
          onClose={() => setShowCreatePillarPopup(null)}
          onSuccess={() => {
            // Optional: show success message
            showSuccess(
              "Pillar Created!",
              `${showCreatePillarPopup.gateroad} pillar has been successfully created.`
            );
          }}
        />
      )}

      {/* Pillar Edit Popup */}
      {showEditPillar && selectedPillar && (
        <PillarEditPopup
          isOpen={showEditPillar}
          position={{ x: window.innerWidth / 2, y: window.innerHeight / 2 }}
          pillar={selectedPillar}
          blockId={blockId}
          onClose={closePillarPopups}
          onSuccess={handlePillarEditSuccess}
          onDelete={handlePillarDeleteRequest}
          isLastPillar={
            (selectedPillar.gateroad === 'Maingate' && maingatePillars) 
              ? isLastPillarInGateroad(selectedPillar, maingatePillars)
              : (selectedPillar.gateroad === 'Tailgate' && tailgatePillars)
              ? isLastPillarInGateroad(selectedPillar, tailgatePillars)
              : false
          }
          allPillars={[...(maingatePillars || []), ...(tailgatePillars || [])]}
        />
      )}

      {/* Pillar Delete Popup */}
      {showDeletePillar && selectedPillar && (
        <PillarDeletePopup
          isOpen={showDeletePillar}
          pillar={selectedPillar}
          blockId={blockId}
          onClose={closePillarPopups}
          onSuccess={handlePillarDeleteSuccess}
        />
      )}


      {/* Loading overlay for mutations */}
      {(isCreating || isUpdating || isDeleting || isMarking || isUpdatingPosition) && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-zinc-800 rounded-lg p-4 flex items-center space-x-3">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            <span className="text-white text-base 2k:text-base 3k:text-xl 4k:text-3xl">
              {isCreating && "Creating task..."}
              {isUpdating && "Updating task..."}
              {isDeleting && "Deleting task..."}
              {isMarking && "Marking task as complete..."}
              {isUpdatingPosition && "Updating position..."}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}