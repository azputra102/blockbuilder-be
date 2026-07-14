"use client";

import { getCrewById } from "@/services/crewService";
import { Chainage } from "@/types/chainage";
import { useQuery } from "@tanstack/react-query";
import { MoreHorizontal, X } from "lucide-react";
import { useRef, useState } from "react";

export function ChainageDetailPopup(
  { data, position, onUpdate, onDelete, onClose }:
  {
    data: Chainage,
    position: { x: number, y: number } | null,
    onUpdate: (event: React.MouseEvent) => void,
    onDelete: (event: React.MouseEvent) => void,
    onClose?: () => void,
  }
) {
  const wrapper = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLDivElement>(null);
  const [openAction, setOpenAction] = useState(false);

  const handleClickEdit = (event: React.MouseEvent) => {
    setOpenAction(false);
    onUpdate(event);
  }

  const handleClickDelete = (event: React.MouseEvent) => {
    setOpenAction(false);
    onDelete(event);
  }

  const {
    data: crewData,
    isLoading: isFetchingCrew,
    error: crewFetchError
  } = useQuery({
    queryKey: ['crew', data.crew_completed],
    queryFn: () => getCrewById(data.crew_completed),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  return (
    <>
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
        ref={wrapper}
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
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setOpenAction(!openAction)}
              className="text-zinc-300 hover:text-white"
            >
              <MoreHorizontal className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="text-zinc-300 hover:text-white transition-colors"
              >
                <X className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
              </button>
            )}
          </div>
        </div>
        <div className={`
          flex flex-col flex-grow text-sm
          space-y-3 p-3
          2k:space-y-4 2k:p-4 2k:text-base
          3k:space-y-5 3k:p-5 3k:text-lg
          4k:space-y-6 4k:p-6 4k:text-xl
        `}>
          <div>
            <span className="text-zinc-400 mr-2">Crew:</span>
            <span>{ crewData?.name || "" }</span>
          </div>
          <div>
            <span className="text-zinc-400 mr-2">Chainage:</span>
            <span>{ data.starting_position - data["length"] }m</span>
          </div>
          <div>
            <span className="text-zinc-400 mr-2">Last update:</span>
            <span>
              {
                new Date(data.updated_at).toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })
              }
            </span>
          </div>
        </div>
      </div>

      {openAction && (
        <div
          data-chainage-popup
          ref={actionRef}
          className={`
            absolute z-50 bg-zinc-600 text-white rounded-xl shadow-lg border border-zinc-700
            min-h-[6rem] w-64 overflow-hidden
            2k:min-h-[14rem] 2k:w-[20rem]
            3k:min-h-[16rem] 3k:w-[26rem]
            4k:min-h-[18rem] 4k:w-[30rem]
          `}
          style={{
            top: `${position?.y}px`,
            left: `${(position?.x ?? 0) + (wrapper.current?.offsetWidth ?? 256) + 20}px`
          }}
        >
          <div className="p-2 2k:p-3 3k:p-4 4k:p-5">
            <p className="text-xs 2k:text-sm 3k:text-base 4k:text-lg font-semibold pb-2 px-2">
              Actions
            </p>

            <button
              onClick={handleClickEdit}
              className="block w-full text-left rounded px-2 py-1.5 hover:bg-zinc-700 text-zinc-300 text-sm 2k:text-base 3k:text-lg 4k:text-xl"
            >
              Update Chainage
            </button>

            <button
              onClick={handleClickDelete}
              className="block w-full text-left rounded px-2 py-1.5 hover:bg-zinc-700 text-red-500 text-sm 2k:text-base 3k:text-lg 4k:text-xl"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </>
  )
}