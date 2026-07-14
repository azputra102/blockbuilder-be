"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { X } from "lucide-react";
import { Chainage, UpdateChainagePayload } from "@/types/chainage";
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Form, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getCrews } from "@/services/crewService";
import { updateChainage } from "@/services/chainageService";

export function ChainageEditPopup(
  { data, position, onClose }:
  {
    data: Chainage,
    position: { x: number, y: number } | null,
    onClose: (val?: string) => void
  }
) {
  const searchParams = useSearchParams();
  const { showSuccess, showError, showWarning, showInfo } = useAlertContext();
  const [chainagePosition, setChainagePosition] = useState(String(data.starting_position - data["length"]));
  const [crewId, setCrewId] = useState(data.crew_completed);

  const queryClient = useQueryClient();

  const {
    data: crews,
    isLoading: isFetchingCrew,
    error: crewFetchError
  } = useQuery({
    queryKey: ['crews'],
    queryFn: () => getCrews(),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const handleClose = () => {
    setCrewId("");
    onClose("update");
  }

  const handleClickSave = async () => {
    try {
      const chainageId = data.chainage_id;
      const blockId = searchParams.get('id');
      const newLength = Math.round(data.starting_position - Number(chainagePosition));
      const payload: UpdateChainagePayload = {
        length: newLength,
        starting_position: data.starting_position,
        block_id: String(blockId),
        crew_completed: crewId
      }
      
      const success = await updateChainage(chainageId, payload);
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

        queryClient.invalidateQueries({ queryKey: ["chainages", blockId] });
        handleClose();
      }
    } catch(error) {
      console.error("Error updating chainage:", error);
      showError("Failed to update chainage", "Please try again later.");
    }
  }

  return (
    <div
      data-chainage-popup
      className={`
        absolute bg-zinc-600 text-white rounded-xl shadow-lg
        min-w-[18rem] min-h-[10rem]
        w-72 h-fit
        2k:w-96 2k:min-w-[12rem]
        3k:w-[28rem] 3k:min-w-[28rem]
        4k:w-[36rem] 4k:min-w-[36rem]
        flex flex-col justify-between
      `}
      style={{
        left: `${position?.x}px`,
        top: `${position?.y}px`, // you can adjust this
        transform: "translateX(16px)",
        zIndex: 25,
      }}
    >
      <div className={`
        flex justify-between items-center
        p-3 border-b border-b-zinc-500
        2k:p-4
        3k:p-5
        4k:p-6
      `}>
        <h3 className={`
          text-white font-medium mb-0
          text-base
          2k:text-lg
          3k:text-xl
          4k:text-2xl
        `}>
          Chainage
        </h3>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleClickSave}
            className="text-zinc-300 hover:text-white font-medium"
          >
            Save
          </button>
          <button
            onClick={handleClose}
            className="text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
          </button>
        </div>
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
              <SelectValue placeholder="Select Crew" />
            </SelectTrigger>

            <SelectContent className={`
              bg-zinc-600 text-white border border-zinc-500
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
            `}>
              {crews ? crews.map((el, i) => (
                  <SelectItem 
                    key={i}
                    value={String(el.crew_id)}
                    className="!cursor-pointer hover:bg-zinc-500 focus:bg-zinc-500"
                  >
                    {el.name}
                  </SelectItem>
                )) : ""
              }
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center space-x-3">
          <label className={`
            text-zinc-300 font-medium w-16
            text-sm 2k:text-base 3k:text-lg 4k:text-xl
          `}>
            Chainage:
          </label>
          <div className="relative flex-1">
            <Input
              type="number"
              disabled
              value={chainagePosition}
              onChange={(e) => setChainagePosition(e.target.value)}
              className={`
                bg-zinc-600 text-white border-zinc-500 
                focus:border-white focus:ring-1 focus:ring-white
                text-sm 2k:text-base 3k:text-lg 4k:text-xl
                h-10 2k:h-12 3k:h-14 4k:h-16
                pr-8 2k:pr-10 3k:pr-12 4k:pr-14
                placeholder:text-zinc-400
              `}
            />
            <span className={`
              absolute right-3 2k:right-4 3k:right-5 4k:right-6 top-1/2 transform -translate-y-1/2
              text-zinc-300 font-medium pointer-events-none
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
            `}>
              m
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}