"use client";

import { Segment } from "@/types/segment";
import { X } from "lucide-react";
import { useRef } from "react";

export function ChainageDetailPopup(
  { data, position, onAdd, onUpdate, onDelete, onClose, crews = [] }:
  {
    data: Segment,
    position: { x: number, y: number } | null,
    onAdd: (event: React.MouseEvent) => void,
    onUpdate: (event: React.MouseEvent) => void,
    onDelete: (event: React.MouseEvent) => void,
    onClose?: () => void,
    crews?: Array<{ crew_id: string; name: string; colour: string }>,
  }
) {
  const wrapper = useRef<HTMLDivElement>(null);

  const handleClickAdd = (event: React.MouseEvent) => {
    onAdd(event);
  }

  const handleClickEdit = (event: React.MouseEvent) => {
    onUpdate(event);
  }

  const handleClickDelete = (event: React.MouseEvent) => {
    onDelete(event);
  }

  // Get crew name from crews prop
  const crewName = crews.find(c => c.crew_id === data.crew_id)?.name || "N/A";

  return (
    <div
      data-segment-popup
      className={`
        fixed bg-zinc-600 text-white rounded-xl shadow-lg border border-zinc-700
        w-64 overflow-hidden
        2k:w-[20rem]
        3k:w-[26rem]
        4k:w-[30rem]
      `}
      style={{
        left: `${position?.x || 0}px`,
        top: `${(position?.y || 0) + 100}px`, // Add 100px offset to move dialog down closer to monorail
        zIndex: 100,
      }}
      ref={wrapper}
    >
      <div className="p-2 2k:p-3 3k:p-4 4k:p-5">
        <div className="flex justify-between items-center mb-2">
          <p className="text-xs 2k:text-sm 3k:text-base 4k:text-lg font-semibold">
            Actions
          </p>
          {onClose && (
            <button
              onClick={onClose}
              className="text-zinc-300 hover:text-white transition-colors"
            >
              <X className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-7 4k:h-7" />
            </button>
          )}
        </div>

        <button
          onClick={handleClickAdd}
          className="block w-full text-left rounded px-2 py-1.5 hover:bg-zinc-700 text-white text-sm 2k:text-base 3k:text-lg 4k:text-xl"
        >
          Add
        </button>

        <button
          onClick={handleClickEdit}
          className="block w-full text-left rounded px-2 py-1.5 hover:bg-zinc-700 text-white text-sm 2k:text-base 3k:text-lg 4k:text-xl"
        >
          Edit
        </button>

        <button
          onClick={handleClickDelete}
          className="block w-full text-left rounded px-2 py-1.5 hover:bg-zinc-700 text-red-500 text-sm 2k:text-base 3k:text-lg 4k:text-xl"
        >
          Delete
        </button>
      </div>
    </div>
  )
}

