// components/crew/DeleteCrew.tsx
"use client"

import { Crew } from "@/types/crew";
import { useAlertContext } from "../providers/AlertProvider";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { X } from "lucide-react";
import { useDeleteCrew } from "@/hooks/useCrews";

export function ModalDeleteCrew(
  { data, isShow, setIsShow }:
  {
    data: Crew | null
    isShow: boolean,
    setIsShow: (val: boolean) => void
  }
) {
  const { showSuccess, showError } = useAlertContext();
  const deleteCrewMutation = useDeleteCrew();

  const handleClose = () => {
    setIsShow(false);
  }

  const handleDeleteButton = async () => {
    if (!data) return;
    
    try {
      await deleteCrewMutation.mutateAsync(data.crew_id);
      
      showSuccess("Crew is deleted!", `${new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })} at ${new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      })}`);
      
      handleClose(); 
    } catch(error) {
      console.error("Error deleting crew:", error);
      showError("Failed to delete crew", "Please try again later.");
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
              Delete Crew?
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-sm">
              Are you sure you want to delete "{data?.name}" Crew ?
              This action cannot be undone.
            </DialogDescription>
            {data && (
              <div className="mt-3 text-zinc-300 text-sm">
                This crew is active on: <br />
                <span className="font-medium">{data.name}</span>
              </div>
            )}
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
            disabled={deleteCrewMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteButton}
            className="bg-red-600 hover:bg-red-700 text-white"
            disabled={deleteCrewMutation.isPending}
          >
            {deleteCrewMutation.isPending ? "Deleting..." : "Delete"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}