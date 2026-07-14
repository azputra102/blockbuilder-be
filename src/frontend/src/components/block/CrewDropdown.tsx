"use client";

import React from 'react';
import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import { Crew } from '@/types/crew';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import colorCrewIcon from "@/assets/color-crew.svg";

interface CrewDropdownProps {
  crews: Crew[];
  onCrewClick?: (crew: Crew) => void;
}

export function CrewDropdown({ crews, onCrewClick }: CrewDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="bg-zinc-800 border border-zinc-700 text-white rounded-md flex items-center gap-2 px-3 py-2 2k:px-4 2k:py-2.5 3k:px-5 3k:py-3 4k:px-6 4k:py-4 hover:bg-zinc-700 transition-colors text-sm 2k:text-base 3k:text-lg 4k:text-xl">
          <Image
            src={colorCrewIcon}
            alt="Crew"
            width={20}
            height={20}
            className="2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-8 4k:h-8"
          />
          <span>Crew</span>
          <ChevronDown className="w-3 h-3 2k:w-4 2k:h-4 3k:w-5 3k:h-5 4k:w-6 4k:h-6" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="start" 
        className="bg-zinc-800 border border-zinc-700 text-white p-2"
      >
        {crews.map((crew) => (
          <DropdownMenuItem
            key={crew.crew_id}
            onClick={() => onCrewClick?.(crew)}
            className="cursor-pointer bg-zinc-950 hover:bg-zinc-700 focus:bg-zinc-700 text-white flex items-center gap-2 rounded-full px-3 py-2 2k:px-4 2k:py-2.5 3k:px-5 3k:py-3 4k:px-6 4k:py-4 mb-1 last:mb-0"
          >
            <div
              className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-8 4k:h-8 rounded-full flex-shrink-0"
              style={{ backgroundColor: crew.colour }}
            />
            <span className="text-sm 2k:text-base 3k:text-lg 4k:text-xl">{crew.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

