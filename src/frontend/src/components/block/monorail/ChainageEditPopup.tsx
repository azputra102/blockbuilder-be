"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { X, Save } from "lucide-react";
import { Segment, UpdateSegmentPayload } from "@/types/segment";
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { useQueryClient } from "@tanstack/react-query";
import { updateSegment } from "@/services/segmentService";

export function ChainageEditPopup(
  { data, onClose, crews = [], position }:
  {
    data: Segment,
    onClose: (val?: string) => void,
    crews?: Array<{ crew_id: string; name: string; colour: string }>,
    position?: { x: number; y: number } | null,
  }
) {
  const searchParams = useSearchParams();
  const { showSuccess, showError } = useAlertContext();
  const [crewId, setCrewId] = useState(data.crew_id);
  
  // Get current crew for display
  const currentCrew = crews.find(c => c.crew_id === data.crew_id);

  const queryClient = useQueryClient();

  const handleClose = () => {
    setCrewId("");
    onClose("update");
  }

  const handleClickSave = async () => {
    try {
      const segmentId = data.chainage_id;
      const blockId = searchParams.get('id');
      const payload: UpdateSegmentPayload = {
        length: data.length,
        starting_position: data.starting_position,
        block_id: String(blockId),
        crew_id: crewId
      }
      
      // TODO: When API is ready, this will call the actual API endpoint
      // Currently updates localStorage
      const success = await updateSegment(segmentId, payload);
      if (success) {
        showSuccess("Chainage is updated!", `${new Date().toLocaleDateString('en-US', { 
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
        handleClose();
      }
    } catch(error) {
      console.error("Error updating chainage:", error);
      showError("Failed to update chainage", "Please try again later.");
    }
  }

  // Calculate position - if position prop is provided, use it; otherwise center
  const hasPosition = position !== null && position !== undefined;
  const dialogPosition = position || { 
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0, 
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0 
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50"
      onClick={(e) => {
        // Close if clicking on backdrop
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        data-segment-popup
        className={`
          fixed bg-zinc-600 text-white rounded-xl shadow-lg border border-zinc-700
          min-w-[18rem] min-h-[10rem]
          w-72 h-fit
          2k:w-96 2k:min-w-[12rem]
          3k:w-[28rem] 3k:min-w-[28rem]
          4k:w-[36rem] 4k:min-w-[36rem]
          flex flex-col justify-between
        `}
        style={{
          left: `${dialogPosition.x}px`,
          top: `${dialogPosition.y}px`,
          transform: hasPosition ? 'translateY(0)' : 'translate(-50%, -50%)',
          zIndex: 100,
        }}
        onClick={(e) => e.stopPropagation()}
      >
      <div className={`
        flex justify-between items-center
        p-3 border-b border-b-zinc-500
        2k:p-4
        3k:p-5
        4k:p-6
      `}>
        <h3 className={`
          text-white font-normal mb-0
          text-base
          2k:text-lg
          3k:text-xl
          4k:text-2xl
        `}>
          Edit Chainage
        </h3>
        <button
          onClick={handleClose}
          className="text-zinc-300 hover:text-white transition-colors"
        >
          <X className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
        </button>
      </div>
      <div className={`
        flex flex-col flex-grow
        space-y-3 p-3
        2k:space-y-4 2k:p-4
        3k:space-y-5 3k:p-5
        4k:space-y-6 4k:p-6
      `}>
        <div className="flex items-center space-x-3">
          <label className={`
            text-zinc-300 font-medium w-16
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}>
            Crew:
          </label>
          <Select
            value={crewId}
            onValueChange={(value) => setCrewId(value)}
          >
            <SelectTrigger className={`
              bg-zinc-600 text-white w-full rounded-md border border-zinc-500 
              focus:border-white focus:ring-1 focus:ring-white !cursor-pointer
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              h-10 2k:h-12 3k:h-14 4k:h-16
            `}>
              <SelectValue placeholder="Crew name..." />
            </SelectTrigger>

            <SelectContent 
              className={`
                bg-zinc-600 text-white border border-zinc-500
                text-sm 2k:text-base 3k:text-lg 4k:text-xl
                z-[200] !z-[200]
              `}
            >
              {crews ? crews.map((el, i) => (
                  <SelectItem 
                    key={i}
                    value={String(el.crew_id)}
                    className="!cursor-pointer hover:bg-zinc-500 focus:bg-zinc-500"
                  >
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: el.colour }}
                      />
                      <span>{el.name}</span>
                    </div>
                  </SelectItem>
                )) : ""
              }
            </SelectContent>
          </Select>
        </div>
        
        {/* Action Buttons */}
        <div className="flex gap-2 mt-2 2k:mt-3 3k:mt-4 4k:mt-5">
          <Button
            type="button"
            onClick={handleClose}
            className={`
              flex-1 bg-zinc-700 text-white hover:bg-zinc-600 font-semibold
              rounded-md transition-colors duration-200 !cursor-pointer
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              py-2 2k:py-3 3k:py-4 4k:py-5
              h-10 2k:h-12 3k:h-14 4k:h-16
            `}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleClickSave}
            className={`
              flex-1 bg-white text-black hover:bg-gray-200 font-semibold
              rounded-md transition-colors duration-200 !cursor-pointer
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              py-2 2k:py-3 3k:py-4 4k:py-5
              h-10 2k:h-12 3k:h-14 4k:h-16
              flex items-center justify-center gap-2
            `}
          >
            <Save className="w-4 h-4" />
            Update Chainage
          </Button>
        </div>
      </div>
      </div>
    </div>
  )
}

