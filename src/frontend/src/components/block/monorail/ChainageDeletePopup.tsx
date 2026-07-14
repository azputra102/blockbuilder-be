"use client"

import { Segment } from "@/types/segment";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { deleteSegment } from "@/services/segmentService";
import { useQueryClient } from "@tanstack/react-query";
import { X, Trash2 } from "lucide-react";

export function ChainageDeletePopup(
  { data, position, onClose }:
  {
    data: Segment,
    position: { x: number, y: number } | null,
    onClose: () => void
  }
) {
  
  const searchParams = useSearchParams();
  const { showSuccess, showError } = useAlertContext();
  const queryClient = useQueryClient();

  const handleClickCancel = () => {
    onClose();
  }
  const handleClickDelete = async () => {
    try {
      const blockId = String(searchParams.get('id'));
      const segmentId = data.chainage_id;

      // TODO: When API is ready, this will call the actual API endpoint
      // Currently deletes from localStorage
      await deleteSegment(blockId, segmentId);
      
      showSuccess("Chainage is deleted!", `${new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })} at ${new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      })}`);

      queryClient.invalidateQueries({ queryKey: ["segments", blockId] });
      onClose();
    } catch(error) {
      console.error("Error delete chainage:", error);
      showError("Failed to delete chainage", "Please try again later.");
    }
  }

  return (
    <div
      data-segment-popup
      className={`
        absolute bg-zinc-600 text-white rounded-xl shadow-lg
        min-w-[18rem] min-h-[8rem]
        w-96 p-5 h-fit
        2k:w-96 2k:min-w-[12rem]
        3k:w-[28rem] 3k:min-w-[28rem]
        4k:w-[36rem] 4k:min-w-[36rem]
        flex flex-col justify-between
      `}
      style={{
        left: `${position?.x || 0}px`,
        top: `${(position?.y || 0) + 50}px`, // Add 100px offset to move dialog down closer to monorail
        zIndex: 100,
        position: 'fixed',
      }}
    >
      <div className="flex justify-between items-center mb-3">
        <h3 className={`
          text-white font-semibold
          text-base
          2k:text-lg
          3k:text-xl
          4k:text-2xl
        `}>
          Delete Chainage
        </h3>
        <button
          onClick={handleClickCancel}
          className="text-zinc-300 hover:text-white transition-colors"
        >
          <X className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
        </button>
      </div>
      <div className="flex flex-col flex-grow text-sm font-normal mb-6">
        <div>The action cannot be undone, you sure want to delete this Chainage?</div>
      </div>
      <div className={`
        flex flex-col flex-grow items-end
        space-y-3
        2k:space-y-4
        3k:space-y-5
        4k:space-y-6
      `}>
        <div className="flex space-x-2">
          {/* Cancel Button */}
          <Button
            className={`
            bg-zinc-600 text-white px-4
              rounded-md transition-colors duration-200 !cursor-pointer
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              py-2 2k:py-3 3k:py-4 4k:py-5
              h-10 2k:h-12 3k:h-14 4k:h-16
              mt-2 2k:mt-3 3k:mt-4 4k:mt-5
            `}
            onClick={handleClickCancel}
          >
            Cancel
          </Button>

          {/* Delete Button */}
          <Button
            className={`
            px-4
              rounded-md transition-colors duration-200 !cursor-pointer
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              py-2 2k:py-3 3k:py-4 4k:py-5
              h-10 2k:h-12 3k:h-14 4k:h-16
              mt-2 2k:mt-3 3k:mt-4 4k:mt-5
              flex items-center justify-center gap-2
            `}
            style={{
              backgroundColor: '#DC2626',
              color: 'white',
            }}
            onClick={handleClickDelete}
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </Button>
        </div>
      </div>
    </div>
  )
}

