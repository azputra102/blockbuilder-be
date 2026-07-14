"use client"

import { TaskTemplate } from "@/types/taskTemplate";
import { useAlertContext } from "../providers/AlertProvider";
import { deleteTaskTemplateById } from "@/services/taskTemplateService";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { X } from "lucide-react";

export function ModalDeleteTaskTemplate(
  { data, isShow, setIsShow }:
  {
    data: TaskTemplate | null
    isShow: boolean,
    setIsShow: (val: boolean) => void
  }
) {
  const { showSuccess, showError, showWarning, showInfo } = useAlertContext();

  const queryClient = useQueryClient();
  const handleClose = () => {
    setIsShow(false);
  }

  const handleDeleteButton = async () => {
    try {
      await deleteTaskTemplateById(data!.task_template_id);
      showSuccess("Template is deleted!", `${new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })} at ${new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      })}`);
      
      // Invalidate and refetch task templates list
      await queryClient.invalidateQueries({ queryKey: ["task-templates"] });
      queryClient.refetchQueries({ queryKey: ["task-templates"] });
      handleClose(); 
    } catch(error) {
      console.error("Error deleting task template:", error);
      showError("Failed to delete task template", "Please try again later.");
    }
  }

  return (
    <Dialog
      open={isShow}
      onOpenChange={handleClose}
    >
      <DialogContent
        className="bg-black border border-zinc-800 rounded-lg"
        backdropClassName="backdrop-blur-[2px]"
        isShowClose={false}
      >
        <div className="flex items-start justify-between">
          <DialogHeader>
            <DialogTitle className="text-zinc-100 text-lg font-semibold">
              Delete template
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-sm">
              The action cannot be undone, are you sure you want to delete this
              template?
            </DialogDescription>
          </DialogHeader>
          <button
            onClick={handleClose}
            className="p-1 text-zinc-400 hover:text-zinc-200 transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex justify-end items-center space-x-3 mt-4">
          <Button
            variant="ghost"
            onClick={handleClose}
            className="text-zinc-300 hover:bg-zinc-800"
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteButton}
            className="bg-red-600 hover:bg-red-600 text-white"
          >
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}