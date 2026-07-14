"use client";

import { useEffect, useRef, useState } from "react";

import { TaskPopup } from "@/components/block/tasks/TaskPopup";
import { CreateTaskPopup } from "@/components/block/tasks/CreateTaskPopup";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { Task } from "@/types/task";

interface TaskWrapperProps {
  blockId: string;
  x: number;
  y: number;
  apiX?: number;
  apiY?: number;
  onCreate: (task: Task) => void;
  onClose: () => void;
}

export function TaskWrapper({
  blockId,
  x,
  y,
  apiX,
  apiY,
  onCreate,
  onClose,
}: TaskWrapperProps) {
  const refTask = useRef<HTMLDivElement>(null);
  const refCreate = useRef<HTMLDivElement>(null);

  const { showSuccess } = useAlertContext();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [displayPosition, setDisplayPosition] = useState({ x, y });

  const handleCreateNewTaskClick = () => {
    setShowCreateModal(true);
  };

  const handleCreateTask = (task: Task) => {
    onCreate(task);
  };

  const handleCreateFromTemplate = (task: Task) => {
    showSuccess(
      "Task created from template!",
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
    onCreate(task);
    onClose();
  };

  useEffect(() => {
    const adjustPosition = () => {
      // estimation popup
      const popupWidth = showCreateModal ? 
        (window.innerWidth >= 3840 ? 576 : window.innerWidth >= 2560 ? 448 : 384) : // Create popup
        (window.innerWidth >= 3840 ? 528 : window.innerWidth >= 2560 ? 432 : 256);   // Task popup
      
      const popupHeight = showCreateModal ? 500 : 400;
      
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      
      let adjustedX = x;
      let adjustedY = y;
      
      // if popup will be out from right viewport
      if (x + popupWidth > viewportWidth) {
        adjustedX = x - popupWidth; // show from left cursor
        if (adjustedX < 0) {
          adjustedX = viewportWidth - popupWidth - 10;
        }
      }
      
      // if popup will be out from bottom viewport
      if (y + popupHeight > viewportHeight) {
        adjustedY = y - popupHeight; // show from top cursor
        if (adjustedY < 0) {
          adjustedY = viewportHeight - popupHeight - 10;
        }
      }
      
      adjustedX = Math.max(10, adjustedX);
      adjustedY = Math.max(10, adjustedY);
      
      setDisplayPosition({ x: adjustedX, y: adjustedY });
    };

    const timeoutId = setTimeout(adjustPosition, 0);
    
    return () => clearTimeout(timeoutId);
  }, [x, y, showCreateModal]);



  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;

      const clickedInsideTask = refTask.current?.contains(target);
      const clickedInsideCreate = refCreate.current?.contains(target);

      const selectContents = document.querySelectorAll("[role='listbox']");
      const clickedInsideAnySelect = Array.from(selectContents).some((el) =>
        el.contains(target)
      );

      if (
        !clickedInsideTask &&
        !clickedInsideCreate &&
        !clickedInsideAnySelect
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  return (
    <>
      {!showCreateModal && (
        <div ref={refTask}>
          <TaskPopup
            x={displayPosition.x}
            y={displayPosition.y}
            blockId={blockId}
            onCreate={handleCreateNewTaskClick}
            onCreateFromTemplate={handleCreateFromTemplate}
            onClose={onClose}
            apiX={apiX}
            apiY={apiY}
          />
        </div>
      )}

      {showCreateModal && (
        <div ref={refCreate}>
          <CreateTaskPopup
            blockId={blockId}
            x={displayPosition.x}
            y={displayPosition.y}
            onClose={() => setShowCreateModal(false)}
            onCreateTask={handleCreateTask}
            apiX={apiX}
            apiY={apiY}
          />
        </div>
      )}
    </>
  );
}