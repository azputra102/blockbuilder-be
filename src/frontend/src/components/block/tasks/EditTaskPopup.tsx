"use client";

import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAlertContext } from "@/components/providers/AlertProvider";

import { useTasks } from "@/hooks/useTask";
import { Task } from "@/types/task";

interface EditTaskPopupProps {
  x: number;
  y: number;
  task: Task;
  taskId: string;
  blockId: string;
  chainage: number;
  onClose: () => void;
  onUpdate: (task: Task) => void;
}

export function EditTaskPopup({
  x,
  y,
  task,
  taskId,
  blockId,
  chainage,
  onClose,
  onUpdate,
}: EditTaskPopupProps) {
  const taskEditRef = useRef<HTMLDivElement>(null);
  const [adjustedPosition, setAdjustedPosition] = useState({ x, y });

  const { updateTask, isUpdating } = useTasks();
  const { showSuccess, showError } = useAlertContext();

  const [name, setName] = useState(task.name);
  const [alarm, setAlarm] = useState(task.alarm_distance);
  const [warning, setWarning] = useState(task.warning_distance);
  const [detail, setDetail] = useState(task.detail);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Context menu style positioning
  useEffect(() => {
    const adjustPosition = () => {
      // Estimated edit popup size based on screen resolution
      const popupWidth = window.innerWidth >= 3840 ? 576 : 
                        window.innerWidth >= 2560 ? 448 : 384;
      const popupHeight = 500; // Edit popup height estimation
      
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      let adjustedX = x;
      let adjustedY = y;
      
      // If the popup will exit from the right viewport
      if (x + popupWidth > viewportWidth) {
        adjustedX = x - popupWidth; // Show on left of cursor
        // If it still comes out from the left, position it on the right edge of the viewport.
        if (adjustedX < 0) {
          adjustedX = viewportWidth - popupWidth - 16;
        }
      }
      
      // If the popup will exit from below the viewport
      if (y + popupHeight > viewportHeight) {
        adjustedY = y - popupHeight; // Show above cursor
        // If it still comes out of the top, position it at the bottom edge of the viewport.
        if (adjustedY < 0) {
          adjustedY = viewportHeight - popupHeight - 16;
        }
      }
      
      // Make sure it's not negative
      adjustedX = Math.max(16, adjustedX);
      adjustedY = Math.max(16, adjustedY);
      
      setAdjustedPosition({ x: adjustedX, y: adjustedY });
    };

    // Slight delay to make sure the DOM is rendered
    const timeoutId = setTimeout(adjustPosition, 0);
    
    return () => clearTimeout(timeoutId);
  }, [x, y]);

  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const clickedInsideEditTaskPopup = taskEditRef.current?.contains(target);
      const selectContents = document.querySelectorAll("[role='listbox']");
      const clickedInsideAnySelect = Array.from(selectContents).some((el) =>
        el.contains(target)
      );

      if (!clickedInsideEditTaskPopup && !clickedInsideAnySelect) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  const handleSave = async () => {
    if (isSubmitting || isUpdating) return;

    if (!name.trim()) {
      showError("Validation Error", "Task name is required.");
      return;
    }

    // Validate alarm and warning distances
    if (alarm < 0) {
      showError("Validation Error", "Alarm distance must be a positive number.");
      return;
    }

    if (warning < 0) {
      showError("Validation Error", "Warning distance must be a positive number.");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        name: name.trim(),
        detail: detail.trim(),
        alarm_distance: alarm,
        warning_distance: warning,
      };

      const response = await updateTask(taskId, blockId, payload);

      if (response) {
        showSuccess(
          "Task is updated!",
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

        onUpdate(response);
        onClose();
      }
    } catch (error) {
      console.error("Error updating task:", error);
      showError("Failed to update task", "Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      ref={taskEditRef}
      className={`
        absolute z-50 bg-zinc-600 text-white rounded-xl shadow-lg border-2 border-zinc-500
        w-80 
        2k:w-96 
        3k:w-[28rem] 
        4k:w-[36rem]
      `}
      style={{ 
        top: adjustedPosition.y, 
        left: adjustedPosition.x,
        position: 'fixed'
      }}
    >
      {/* Header */}
      <div
        className={`
        flex items-center justify-between
        px-4 py-3 border-b border-zinc-500 rounded-t-xl
        2k:px-5 2k:py-4 
        3k:px-6 3k:py-5 
        4k:px-7 4k:py-6
      `}
      >
        <h3
          className={`
          text-white font-medium
          text-lg 
          2k:text-xl 
          3k:text-2xl 
          4k:text-3xl
        `}
        >
          Edit Task
        </h3>

        <div className="flex items-center space-x-2">
          <Button
            onClick={handleSave}
            disabled={!name.trim() || isUpdating || isSubmitting}
            className={`
              bg-zinc-600 text-white hover:bg-zinc-500 font-medium
              rounded-lg transition-colors duration-200
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              px-4 py-2 2k:px-5 2k:py-3 3k:px-6 3k:py-4 4k:px-8 4k:py-5
              h-auto
              disabled:bg-zinc-500 disabled:text-zinc-400 disabled:cursor-not-allowed
            `}
          >
            {isUpdating || isSubmitting ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                <span>Saving...</span>
              </div>
            ) : (
              "Save"
            )}
          </Button>
          <button
            onClick={onClose}
            className="text-zinc-300 hover:text-white transition-colors p-1"
          >
            <X className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
          </button>
        </div>
      </div>

      <div
        className={`
        p-4 space-y-4
        2k:p-5 2k:space-y-5
        3k:p-6 3k:space-y-6
        4k:p-7 4k:space-y-7
      `}
      >
        {/* Task Name */}
        <div className="flex items-center space-x-3">
          <label
            className={`
            text-zinc-300 font-medium w-20
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}
          >
            Name:
          </label>
          <Input
            type="text"
            placeholder="Task name..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`
              bg-zinc-600 text-white border-zinc-500 
              focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              h-10 2k:h-12 3k:h-14 4k:h-16
              flex-1
              placeholder:text-zinc-400
            `}
            disabled={isUpdating}
          />
        </div>

        {/* Alarm Input */}
        <div className="flex items-center space-x-3">
          <label
            className={`
            text-zinc-300 font-medium w-20
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}
          >
            Alarm:
          </label>
          <div className="relative flex-1">
            <Input
              type="number"
              value={alarm}
              onChange={(e) => setAlarm(Number(e.target.value))}
              min="0"
              placeholder="Alarm distance..."
              className={`
                bg-zinc-600 text-white border-zinc-500 
                focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400
                text-sm 2k:text-base 3k:text-lg 4k:text-xl
                h-10 2k:h-12 3k:h-14 4k:h-16
                pr-8 2k:pr-10 3k:pr-12 4k:pr-14
                placeholder:text-zinc-400
              `}
              disabled={isUpdating}
            />
            <span
              className={`
              absolute right-3 2k:right-4 3k:right-5 4k:right-6 top-1/2 transform -translate-y-1/2
              text-zinc-400 font-medium pointer-events-none
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
            `}
            >
              m
            </span>
          </div>
        </div>

        {/* Warning Input */}
        <div className="flex items-center space-x-3">
          <label
            className={`
            text-zinc-300 font-medium w-20
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}
          >
            Warning:
          </label>
          <div className="relative flex-1">
            <Input
              type="number"
              value={warning}
              onChange={(e) => setWarning(Number(e.target.value))}
              min="0"
              placeholder="Warning distance..."
              className={`
                bg-zinc-600 text-white border-zinc-500 
                focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400
                text-sm 2k:text-base 3k:text-lg 4k:text-xl
                h-10 2k:h-12 3k:h-14 4k:h-16
                pr-8 2k:pr-10 3k:pr-12 4k:pr-14
                placeholder:text-zinc-400
              `}
              disabled={isUpdating}
            />
            <span
              className={`
              absolute right-3 2k:right-4 3k:right-5 4k:right-6 top-1/2 transform -translate-y-1/2
              text-zinc-400 font-medium pointer-events-none
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
            `}
            >
              m
            </span>
          </div>
        </div>

        {/* Chainage - Read only */}
        <div className="flex items-center space-x-3">
          <label
            className={`
            text-zinc-300 font-medium w-20
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}
          >
            Chainage:
          </label>
          <div className="relative flex-1">
            <Input
              type="number"
              value={chainage}
              readOnly
              className={`
                bg-zinc-700 text-zinc-400 border-zinc-600 cursor-not-allowed
                text-sm 2k:text-base 3k:text-lg 4k:text-xl
                h-10 2k:h-12 3k:h-14 4k:h-16
                pr-8 2k:pr-10 3k:pr-12 4k:pr-14
              `}
            />
            <span
              className={`
              absolute right-3 2k:right-4 3k:right-5 4k:right-6 top-1/2 transform -translate-y-1/2
              text-zinc-400 font-medium pointer-events-none
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
            `}
            >
              m
            </span>
          </div>
        </div>

        {/* Task Detail */}
        <div className="flex items-start space-x-3">
          <label
            className={`
            text-zinc-300 font-medium w-20 mt-2
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}
          >
            Detail:
          </label>
          <Textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Task detail..."
            className={`
              bg-zinc-600 text-white border-zinc-500 
              focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              flex-1
              resize-none
              min-h-[80px]
              placeholder:text-zinc-400
            `}
            rows={3}
            disabled={isUpdating}
          />
        </div>
      </div>
    </div>
  );
}