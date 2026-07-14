"use client";

import { useState } from "react";
import { X } from "lucide-react";

import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAlertContext } from "@/components/providers/AlertProvider";

import { useTasks } from "@/hooks/useTask";
import { Task } from "@/types/task";

interface CreateTaskPopupProps {
  blockId: string;
  x: number;
  y: number;
  apiX?: number;
  apiY?: number;
  onClose: () => void;
  onCreateTask: (task: Task) => void;
}

export function CreateTaskPopup({
  blockId,
  x,
  y,
  apiX,
  apiY,
  onClose,
  onCreateTask,
}: CreateTaskPopupProps) {
  const { addTask, isCreating } = useTasks();
  const { showSuccess, showError } = useAlertContext();

  const [name, setName] = useState<string>("");
  const [detail, setDetail] = useState<string>("");
  const [warning, setWarning] = useState<number>(0);
  const [alarm, setAlarm] = useState<number>(0);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async () => {
    if (isSubmitting || isCreating) return;
    if (!name.trim() || !detail.trim() || !warning || !alarm) {
      showError("Validation Error", "Please fill in all required fields.");
      return;
    }

    try {
      setIsSubmitting(true);

      const x_rounded: number = Math.round(apiX ?? x);
      const y_rounded: number = Math.round(apiY ?? y);

      const payload = {
        name: name.trim(),
        detail: detail.trim(),
        warning_distance: warning,
        alarm_distance: alarm,
        position_x: x_rounded,
        position_y: y_rounded,
      };


      const response = await addTask(blockId, payload);

      if (response) {
        showSuccess(
          "Task is created!",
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

        onCreateTask(response);
        onClose();
      }
    } catch (error) {
      console.error("Error creating task:", error);
      showError("Failed to create task", "Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`
        absolute z-50 bg-zinc-600 text-white rounded-xl shadow-lg border border-zinc-700
        min-w-[18rem] min-h-[18rem]
        w-72 h-fit 
        2k:w-96 2k:min-w-[24rem] 
        3k:w-[28rem] 3k:min-w-[28rem] 
        4k:w-[36rem] 4k:min-w-[36rem]
        flex flex-col justify-between
      `}
      style={{ 
        top: y, 
        left: x,
        position: 'fixed'
      }}
    >
      <div
        className={`
        flex items-center justify-between
        p-3 border-b border-zinc-500
        2k:p-4 
        3k:p-5 
        4k:p-6
      `}
      >
        <h3
          className={`
          text-white font-normal mb-0
          text-base 
          2k:text-lg 
          3k:text-xl 
          4k:text-2xl
        `}
        >
          Create task
        </h3>
        <button
          onClick={onClose}
          className="text-zinc-300 hover:text-white transition-colors"
        >
          <X className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
        </button>
      </div>

      <div
        className={`
        flex flex-col flex-grow
        space-y-3 p-3
        2k:space-y-4 2k:p-4
        3k:space-y-5 3k:p-5
        4k:space-y-6 4k:p-6
      `}
      >
        {/* Task Name Input */}
        <div className="flex items-center space-x-3">
          <label
            className={`
            text-zinc-300 font-medium w-16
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
              focus:border-white focus:ring-1 focus:ring-white
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              h-10 2k:h-12 3k:h-14 4k:h-16
              placeholder:text-zinc-400
              flex-1
            `}
            disabled={isCreating}
          />
        </div>

        {/* Alarm Input */}
        <div className="flex items-center space-x-3">
          <label
            className={`
            text-zinc-300 font-medium w-16
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}
          >
            Alarm:
          </label>
          <div className="relative flex-1">
            <Input
              type="number"
              placeholder="Alarm distance..."
              value={alarm || ""}
              onChange={(e) => setAlarm(Number(e.target.value) || 0)}
              min={0}
              className={`
                bg-zinc-600 text-white border-zinc-500 
                focus:border-white focus:ring-1 focus:ring-white
                text-sm 2k:text-base 3k:text-lg 4k:text-xl
                h-10 2k:h-12 3k:h-14 4k:h-16
                pr-8 2k:pr-10 3k:pr-12 4k:pr-14
                placeholder:text-zinc-400
              `}
              disabled={isCreating}
            />
            <span
              className={`
              absolute right-3 2k:right-4 3k:right-5 4k:right-6 top-1/2 transform -translate-y-1/2
              text-zinc-300 font-medium pointer-events-none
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
            text-zinc-300 font-medium w-16
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}
          >
            Warning:
          </label>
          <div className="relative flex-1">
            <Input
              type="number"
              placeholder="Warning distance..."
              value={warning || ""}
              onChange={(e) => setWarning(Number(e.target.value) || 0)}
              min={0}
              className={`
                bg-zinc-600 text-white border-zinc-500 
                focus:border-white focus:ring-1 focus:ring-white
                text-sm 2k:text-base 3k:text-lg 4k:text-xl
                h-10 2k:h-12 3k:h-14 4k:h-16
                pr-8 2k:pr-10 3k:pr-12 4k:pr-14
                placeholder:text-zinc-400
              `}
              disabled={isCreating}
            />
            <span
              className={`
              absolute right-3 2k:right-4 3k:right-5 4k:right-6 top-1/2 transform -translate-y-1/2
              text-zinc-300 font-medium pointer-events-none
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
            `}
            >
              m
            </span>
          </div>
        </div>

        {/* Detail Textarea */}
        <div className="flex items-start space-x-3">
          <label
            className={`
            text-zinc-300 font-medium w-16 mt-2
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}
          >
            Detail:
          </label>
          <Textarea
            placeholder="Task detail..."
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            className={`
              bg-zinc-600 text-white resize-none rounded-md border border-zinc-500 
              focus:border-white focus:ring-1 focus:ring-white
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              p-3 2k:p-4 3k:p-5 4k:p-6
              min-h-[80px] 2k:min-h-[100px] 3k:min-h-[120px] 4k:min-h-[140px]
              flex-1
              placeholder:text-zinc-400
            `}
            rows={4}
            disabled={isCreating}
          />
        </div>

        {/* Save Button */}
        <Button
          className={`
            w-full bg-white text-black hover:bg-gray-200 font-semibold
            rounded-md transition-colors duration-200 !cursor-pointer
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
            py-2 2k:py-3 3k:py-4 4k:py-5
            h-10 2k:h-12 3k:h-14 4k:h-16
            mt-2 2k:mt-3 3k:mt-4 4k:mt-5
            disabled:opacity-50 disabled:cursor-not-allowed
          `}
          onClick={handleCreate}
          disabled={
            !name.trim() ||
            !alarm ||
            !warning ||
            !detail.trim() ||
            isCreating ||
            isSubmitting
          }
        >
          {isCreating || isSubmitting ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-black"></div>
              <span>Creating...</span>
            </div>
          ) : (
            "✓ Save Task"
          )}
        </Button>
      </div>
    </div>
  );
}
