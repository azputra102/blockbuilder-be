// components/block/TaskPopup.tsx
"use client";

import { Plus, Search, Loader2, X } from "lucide-react";
import { useRef, useState, useMemo } from "react";
import { useTaskTemplates } from "@/hooks/useTaskTemplates";
import { TaskTemplate } from "@/services/taskTemplateService";
import { useTasks } from "@/hooks/useTask";
import { Task } from "@/types/task";

interface TaskPopupProps {
  x: number;
  y: number;
  apiX?: number;
  apiY?: number;
  blockId: string;
  onCreate: () => void;
  onCreateFromTemplate: (task: Task) => void;
  onClose?: () => void;
}

export function TaskPopup({ x, y, apiX, apiY, blockId, onCreate, onCreateFromTemplate, onClose }: TaskPopupProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreatingFromTemplate, setIsCreatingFromTemplate] = useState(false);

  const { taskTemplates, isLoading, error } = useTaskTemplates();
  const { addTask } = useTasks(blockId);

  // Filter task templates based on search query
  const filteredTemplates = useMemo(() => {
    if (!taskTemplates) return [];
    if (!searchQuery.trim()) return taskTemplates;

    return taskTemplates.filter((template) =>
      template.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [taskTemplates, searchQuery]);

  const handleTemplateClick = async (template: TaskTemplate) => {
    if (isCreatingFromTemplate) return;
    
    setIsCreatingFromTemplate(true);
    try {
      const taskPayload = {
        name: template.name,
        detail: template.detail,
        warning_distance: template.warning_distance,
        alarm_distance: template.alarm_distance,
        position_x: Math.round(apiX ?? x),
        position_y: Math.round(apiY ?? y),
      };

      const newTask = await addTask(blockId, taskPayload);
      if (newTask) {
        onCreateFromTemplate(newTask);
      }
    } catch (error) {
      console.error("Failed to create task from template:", error);
    } finally {
      setIsCreatingFromTemplate(false);
    }
  };

  return (
    <div
      className={`
        absolute z-50 bg-zinc-600 text-white rounded-xl shadow-lg border border-zinc-700
        min-h-[5rem] max-h-[15rem] min-w-[16rem]
        w-64 2k:min-h-[12rem] 2k:max-h-[20rem] 2k:w-[20rem]
        3k:min-h-[14rem] 3k:max-h-[25rem] 3k:w-[27rem]
        4k:min-h-[18rem] 4k:max-h-[30rem] 4k:w-[33rem]
        flex flex-col
      `}
      style={{ 
        top: y, 
        left: x,
        position: 'fixed'
      }}
    >
      {/* Search Input Container */}
      <div
        className={`
          flex items-center bg-zinc-600 border-b border-zinc-500 rounded-t-xl flex-shrink-0
          px-3 py-3
          2k:px-5 2k:py-4
          3k:px-6 3k:py-5
          4k:px-7 4k:py-6
        `}
      >
        <Search
          className={`
            text-white flex-shrink-0 mr-3
            w-4 h-4
            2k:w-5 2k:h-5
            3k:w-6 3k:h-6
            4k:w-7 4k:h-7
          `}
        />
        <input
          ref={inputRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={`
            flex-1 bg-zinc-600 text-white outline-none min-w-0
            text-sm 2k:text-lg 3k:text-xl 4k:text-3xl
            placeholder:text-zinc-400
          `}
          placeholder="Task Name..."
        />
        {onClose && (
          <button
            onClick={onClose}
            className="text-zinc-300 hover:text-white transition-colors ml-2 flex-shrink-0"
          >
            <X className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-7 4k:h-7" />
          </button>
        )}
      </div>

      {/* Task Templates List */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-2 text-zinc-400">
              <Loader2 className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-7 4k:h-7 animate-spin" />
              <span className="text-sm 2k:text-lg 3k:text-xl 4k:text-3xl">
                Loading task...
              </span>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-8">
            <span className="text-red-400 text-sm 2k:text-lg 3k:text-xl 4k:text-3xl">
              Error loading task
            </span>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <span className="text-zinc-400 text-sm 2k:text-lg 3k:text-xl 4k:text-3xl">
              {searchQuery.trim() ? "No task found" : "No task available"}
            </span>
          </div>
        ) : (
          <div className="p-2 2k:p-3 3k:p-4 4k:p-5">
            {filteredTemplates.map((template) => (
              <button
                key={template.task_template_id}
                onClick={() => handleTemplateClick(template)}
                disabled={isCreatingFromTemplate}
                className={`
                  w-full text-left bg-zinc-500 hover:bg-zinc-400 disabled:bg-zinc-600 disabled:cursor-not-allowed rounded-lg mb-2 last:mb-0
                  p-3 2k:p-4 3k:p-5 4k:p-6
                  transition-colors duration-150
                `}
              >
                <div className="flex flex-col gap-1">
                  <div className="font-medium text-white text-sm 2k:text-lg 3k:text-xl 4k:text-3xl">
                    {template.name}
                  </div>
                  {template.detail && (
                    <div className="text-zinc-300 text-xs 2k:text-base 3k:text-lg 4k:text-2xl line-clamp-2">
                      {template.detail}
                    </div>
                  )}
                  <div className="flex gap-2 text-xs 2k:text-base 3k:text-lg 4k:text-2xl text-zinc-400 mt-1">
                    <span>Warning: {template.warning_distance}m</span>
                    <span>•</span>
                    <span>Alarm: {template.alarm_distance}m</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Create New Task Button */}
      <div className="flex-shrink-0 border-t border-zinc-500 p-3 2k:p-4 3k:p-5 4k:p-6">
        <button
          className={`
            w-full flex items-center gap-2 text-left bg-zinc-500 hover:bg-zinc-700 disabled:bg-zinc-600 disabled:cursor-not-allowed rounded-lg
            px-3 py-2 2k:px-4 2k:py-3 3k:px-5 3k:py-4 4k:px-6 4k:py-5
            text-sm 2k:text-base 3k:text-xl 4k:text-3xl
            transition-colors duration-150
          `}
          onClick={onCreate}
          disabled={isCreatingFromTemplate}
        >
          <Plus className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-7 4k:h-7 flex-shrink-0" />
          {isCreatingFromTemplate ? "Creating..." : "Create custom task"}
        </button>
      </div>
    </div>
  );
}