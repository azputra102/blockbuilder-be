"use client";

import React from 'react';
import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import chainageStandardIcon from "@/assets/chainage-standard.svg";
import chainageCrewIcon from "@/assets/chainage-crew.svg";

export type ChainageMode = 'standard' | 'by-crew';

interface ChainageModeToggleProps {
  mode: ChainageMode;
  onModeChange: (mode: ChainageMode) => void;
}

export function ChainageModeToggle({ mode, onModeChange }: ChainageModeToggleProps) {
  const modeLabels = {
    standard: 'Chainage Standard',
    'by-crew': 'Chainage By Crew'
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="bg-zinc-800 border border-zinc-700 text-white rounded-md flex items-center gap-2 px-3 py-2 2k:px-4 2k:py-2.5 3k:px-5 3k:py-3 4k:px-6 4k:py-4 hover:bg-zinc-700 transition-colors text-sm 2k:text-base 3k:text-lg 4k:text-xl whitespace-nowrap">
          <Image
            src={mode === 'standard' ? chainageStandardIcon : chainageCrewIcon}
            alt={modeLabels[mode]}
            width={20}
            height={20}
            className="2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-8 4k:h-8"
          />
          <span className="whitespace-nowrap">{modeLabels[mode]}</span>
          <ChevronDown className="w-3 h-3 2k:w-4 2k:h-4 3k:w-5 3k:h-5 4k:w-6 4k:h-6 flex-shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="start" 
        className="bg-zinc-800 border border-zinc-700 text-white w-48 2k:w-56 3k:w-64 4k:w-72"
      >
        <DropdownMenuItem
          onClick={() => onModeChange('standard')}
          className="cursor-pointer hover:bg-zinc-700 focus:bg-zinc-700 text-white flex items-center gap-2 whitespace-nowrap"
        >
          <Image
            src={chainageStandardIcon}
            alt="Chainage Standard"
            width={20}
            height={20}
            className="2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-8 4k:h-8 flex-shrink-0"
          />
          <span className="whitespace-nowrap text-sm 2k:text-base 3k:text-lg 4k:text-xl">Chainage Standard</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onModeChange('by-crew')}
          className="cursor-pointer hover:bg-zinc-700 focus:bg-zinc-700 text-white flex items-center gap-2 whitespace-nowrap"
        >
          <Image
            src={chainageCrewIcon}
            alt="Chainage By Crew"
            width={20}
            height={20}
            className="2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-8 4k:h-8 flex-shrink-0"
          />
          <span className="whitespace-nowrap text-sm 2k:text-base 3k:text-lg 4k:text-xl">Chainage By Crew</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
