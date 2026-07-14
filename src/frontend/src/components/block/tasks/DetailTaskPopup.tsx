"use client";

import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, Check, AlertTriangle, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Task } from "@/types/task";
import type { Crew } from "@/types/crew";

interface DetailTaskPopupProps {
  x: number;
  y: number;
  task: Task;
  taskId: string;
  chainage: number;
  crews?: Crew[];
  onUpdate: () => void;
  onDetail: () => void;
  onDelete: () => void;
  onComplete: (crewId: string) => void;
  onClose: () => void;
  showWarning?: boolean;
  showAlert?: boolean;
}

export function DetailTaskPopup({
  x,
  y,
  task,
  taskId,
  chainage,
  crews = [],
  onUpdate,
  onDetail,
  onDelete,
  onComplete,
  onClose,
  showWarning = false,
  showAlert = false,
}: DetailTaskPopupProps) {
  const taskDetailRef = useRef<HTMLDivElement>(null);
  const taskActionRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [adjustedPosition, setAdjustedPosition] = useState({ x, y });
  const [actionPosition, setActionPosition] = useState({ x: 0, y: 0 });
  const [selectedCrewId, setSelectedCrewId] = useState(() => {
    if (task.crew_completed) {
      const crew = crews.find((c) => c.name === task.crew_completed);
      return crew ? crew.crew_id : "";
    }
    return "";
  });

  useEffect(() => {
    if (taskDetailRef.current) {
      const popup = taskDetailRef.current;
      const rect = popup.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      let newX = x;
      let newY = y;
      
      // check horizontal overflow
      if (rect.right > viewportWidth) {
        newX = x - rect.width - 16;
        if (newX < 0) newX = 16;
      }
      
      // check vertical overflow
      if (rect.bottom > viewportHeight) {
        newY = y - rect.height - 220;
        if (newY < 0) newY = 220;
      }
      
      if (newX !== x || newY !== y) {
        setAdjustedPosition({ x: newX, y: newY });
      }
    }
  }, [x, y]);

  // Calculate the action panel position based on the panel details and viewport.
  useEffect(() => {
    if (open && taskDetailRef.current) {
      const detailRect = taskDetailRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      // Action panel size estimation based on screen resolution
      const getActionPanelWidth = () => {
        const screenRes = window.innerWidth >= 3840 ? "4k" : 
                        window.innerWidth >= 2560 ? "3k" : "2k";
        switch (screenRes) {
          case "3k": return 416; // 26rem = 416px
          case "4k": return 480; // 30rem = 480px
          default: return 320;   // 20rem = 320px
        }
      };
      
      const actionPanelWidth = getActionPanelWidth();
      const actionPanelHeight = 200; // Action panel height estimation
      
      let actionX = detailRect.right + 8; // Default: to the right of the details panel
      let actionY = detailRect.top;
      
      // check if the action panel will come out from the right side of the viewport
      if (actionX + actionPanelWidth > viewportWidth) {
        // Place it to the left of the details panel.
        actionX = detailRect.left - actionPanelWidth - 8;
        
        // If it still comes out of the left side, position it in the viewport.
        if (actionX < 16) {
          actionX = 16;
          // If it can't be on the left or right, place it under the details panel.
          actionY = detailRect.bottom + 8;
        }
      }
      
      // check if the action panel will come out from the bottom of the viewport
      if (actionY + actionPanelHeight > viewportHeight) {
        // Place above the panel details
        actionY = detailRect.top - actionPanelHeight - 8;
        
        // If it still comes out of the top, position it in the viewport.
        if (actionY < 16) {
          actionY = 16;
        }
      }
      
      // Convert to coordinates relative to container
      const containerRect = taskDetailRef.current.offsetParent?.getBoundingClientRect() || { left: 0, top: 0 };
      
      setActionPosition({
        x: actionX - containerRect.left,
        y: actionY - containerRect.top
      });
    }
  }, [open, adjustedPosition]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;

      const clickedInsideDetailTaskPopup =
        taskDetailRef.current?.contains(target);
      const clickedInsideTaskAction = taskActionRef.current?.contains(target);

      const selectContents = document.querySelectorAll("[role='listbox']");
      const clickedInsideAnySelect = Array.from(selectContents).some((el) =>
        el.contains(target)
      );

      if (
        !clickedInsideDetailTaskPopup &&
        !clickedInsideTaskAction &&
        !clickedInsideAnySelect
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  const getActionPanelPosition = () => {
    if (!taskDetailRef.current) return { top: adjustedPosition.y, left: adjustedPosition.x };
    
    const detailRect = taskDetailRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    
    // Default: action panel on the right
    let actionLeft = adjustedPosition.x + detailRect.width + 8;
    
    // If the action panel will go outside the viewport, place it on the left.
    if (actionLeft + 320 > viewportWidth) { // action panel width ~320px
      actionLeft = adjustedPosition.x - 320 - 8;
    }
    
    return {
      top: adjustedPosition.y,
      left: actionLeft
    };
  };

  const actionPanelPosition = getActionPanelPosition();

  return (
    <>
      {/* Detail Panel */}
      <div
        ref={taskDetailRef}
        className={`
          absolute z-50 bg-zinc-600 text-white rounded-xl shadow-lg border border-zinc-700 min-h-[6rem] w-64 overflow-hidden 2k:w-[22rem] 3k:w-[30rem] 4k:w-[36rem]
        `}
        style={{ top: adjustedPosition.y, left: adjustedPosition.x }}
      >
        {/* Header */}
        <div
          className={`
            flex justify-between items-center border-b border-zinc-500 rounded-t-xl
            px-3 py-3
            2k:px-5 2k:py-5
            3k:px-6 3k:py-6
            4k:px-7 4k:py-7
          `}
        >
          <div className="flex items-center space-x-2">
            {/* <p className="font-medium text-sm 2k:text-lg 3k:text-xl 4k:text-3xl">
              {task.name}
            </p> */}
            {task.is_complete && (
              <div className="flex items-center space-x-1 bg-zinc-700 px-3 py-1 rounded-full text-xs 2k:text-sm 3k:text-base 4k:text-lg">
                <Check className="w-3 h-3 2k:w-4 2k:h-4 3k:w-5 3k:h-5 4k:w-6 4k:h-6" />
                <span>Completed</span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setOpen(!open)}
              className="text-zinc-300 hover:text-white"
            >
              <MoreHorizontal className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
            </button>
            <button
              onClick={onClose}
              className="text-zinc-300 hover:text-white transition-colors"
            >
              <X className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
            </button>
          </div>
        </div>

        {/* Alert Message */}
        {showAlert && (
          <div className="mx-3 mt-3 mb-0 p-3 2k:mx-5 2k:mt-5 2k:mb-0 2k:p-5 3k:mx-6 3k:mt-6 3k:mb-0 3k:p-6 4k:mx-7 4k:mt-7 4k:mb-0 4k:p-7 bg-red-100 border-2 border-red-400 rounded-lg">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 2k:w-7 2k:h-7 3k:w-8 3k:h-8 4k:w-9 4k:h-9 bg-[#EF4444] rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-sm 2k:text-sm 3k:text-lg 4k:text-xl font-bold">
                  !
                </span>
              </div>
              <div>
                <p className="text-gray-900 font-semibold text-sm 2k:text-sm 3k:text-lg 4k:text-xl leading-tight">
                  Immediate action required! Chainage at {task.alarm_distance}m.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Warning Message */}
        {showWarning && (
          <div className="mx-3 mt-3 mb-0 p-3 2k:mx-5 2k:mt-5 2k:mb-0 2k:p-5 3k:mx-6 3k:mt-6 3k:mb-0 3k:p-6 4k:mx-7 4k:mt-7 4k:mb-0 4k:p-7 bg-orange-100 border-2 border-orange-300 rounded-lg">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 2k:w-7 2k:h-7 3k:w-8 3k:h-8 4k:w-9 4k:h-9 bg-orange-400 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                <AlertTriangle className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-7 4k:h-7 text-white" />
              </div>
              <div>
                <p className="text-gray-900 font-semibold text-sm 2k:text-sm 3k:text-lg 4k:text-xl leading-tight">
                  Warning! Complete the task now, chainage near{" "}
                  {task.warning_distance}m.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div
          className={`
            ${
              showWarning || showAlert
                ? "border-t-0"
                : "border-t border-zinc-500"
            } px-3 py-2 text-sm
            2k:px-5 2k:py-4 2k:text-base
            3k:px-6 3k:py-5 3k:text-xl
            4k:px-7 4k:py-6 4k:text-3xl
          `}
        >
          <div className="mb-3">
            <span className="text-zinc-400">Task:</span>{" "}
            <span className="font-medium">{task.name}</span>
          </div>
          <div className="mb-3">
            <span className="text-zinc-400">Detail:</span>{" "}
            <span className="font-medium">{task.detail}</span>
          </div>
          <div className="mb-3">
            <span className="text-zinc-400">Alarm Distance:</span>{" "}
            <span className="font-medium">{task.alarm_distance}m</span>
          </div>
          <div className="mb-3">
            <span className="text-zinc-400">Warning Distance:</span>{" "}
            <span className="font-medium">{task.warning_distance}m</span>
          </div>
          <div className="mb-3">
            <span className="text-zinc-400">Chainage:</span>{" "}
            <span className="font-medium">{chainage}m</span>
          </div>
          <div className="mb-3 flex">
            <span className="text-zinc-400">Crew:</span>{" "}
            {task.is_complete ? (
              <span className="font-medium ml-2">
                {task.crew_completed_name}
              </span>
            ) : (
              <div className="w-full ml-2">
                <Select
                  value={selectedCrewId}
                  onValueChange={setSelectedCrewId}
                >
                  <SelectTrigger className="bg-zinc-700 border-zinc-600 text-white hover:bg-zinc-600 focus:ring-blue-500 h-8 text-sm 2k:h-10 2k:text-lg 3k:h-12 3k:text-xl 4k:h-14 4k:text-3xl">
                    <SelectValue placeholder="Select Crew" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-700 border-zinc-600 text-white">
                    {crews.map((crew) => (
                      <SelectItem
                        key={crew.crew_id}
                        value={crew.crew_id}
                        className="text-white hover:bg-zinc-600 focus:bg-zinc-600 text-sm 2k:text-lg 3k:text-xl 4k:text-3xl"
                      >
                        {crew.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        {!task.is_complete && (
          <div
            className={`
              flex justify-between items-center bg-zinc-600 border-t border-zinc-500 rounded-b-xl
              px-3 py-2
              2k:px-5 2k:py-3
              3k:px-6 3k:py-4
              4k:px-7 4k:py-5
            `}
          >
            <button
              onClick={() => {
                if (selectedCrewId) {
                  onComplete(selectedCrewId); // Sekarang mengirim crew ID
                  setOpen(false);
                }
              }}
              disabled={!selectedCrewId}
              className={`
                w-full flex items-center justify-center gap-2
                text-sm 2k:text-lg 3k:text-xl 4k:text-3xl
                hover:bg-zinc-700 py-2 2k:py-3 3k:py-4 4k:py-5 rounded-md transition
                ${
                  selectedCrewId
                    ? "text-green-500 hover:text-green-400"
                    : "text-gray-500 cursor-not-allowed"
                }
              `}
            >
              <Check className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-7 4k:h-7" />
              Mark as complete
            </button>
          </div>
        )}
      </div>

      {/* Action Panel */}
      {open && (
        <div
          ref={taskActionRef}
          className={`
            absolute z-50 bg-zinc-600 text-white rounded-xl shadow-lg border border-zinc-700
            min-h-[6rem] w-64 overflow-hidden
            2k:min-h-[8rem] 2k:w-[20rem]
            3k:min-h-[10rem] 3k:w-[26rem]
            4k:min-h-[12rem] 4k:w-[30rem]
          `}
          style={{
            top: actionPosition.y,
            left: actionPosition.x,
          }}
        >
          <div className="p-2 2k:p-3 3k:p-4 4k:p-5">
            <p className="text-xs 2k:text-sm 3k:text-base 4k:text-lg font-semibold pb-2 px-2">
              Actions
            </p>

            <button
              onClick={() => {
                onUpdate();
                setOpen(false);
              }}
              className="block w-full text-left rounded px-2 py-1.5 2k:px-3 2k:py-2 3k:px-4 3k:py-2.5 4k:px-5 4k:py-3 hover:bg-zinc-700 text-zinc-300 text-sm 2k:text-lg 3k:text-xl 4k:text-3xl"
            >
              Update task
            </button>

            <button
              onClick={() => {
                onDetail();
                setOpen(false);
              }}
              className="block w-full text-left rounded px-2 py-1.5 2k:px-3 2k:py-2 3k:px-4 3k:py-2.5 4k:px-5 4k:py-3 hover:bg-zinc-700 text-zinc-300 text-sm 2k:text-lg 3k:text-xl 4k:text-3xl"
            >
              Task detail
            </button>

            <button
              onClick={() => {
                onDelete();
                setOpen(false);
              }}
              className="block w-full text-left rounded px-2 py-1.5 2k:px-3 2k:py-2 3k:px-4 3k:py-2.5 4k:px-5 4k:py-3 hover:bg-zinc-700 text-red-500 text-sm 2k:text-lg 3k:text-xl 4k:text-3xl"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </>
  );
}
