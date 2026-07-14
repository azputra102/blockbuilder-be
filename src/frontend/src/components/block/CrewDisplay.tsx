"use client";

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Crew } from '@/types/crew';

interface CrewDisplayProps {
  crews: Crew[];
  onCrewClick?: () => void;
}

export function CrewDisplay({ crews, onCrewClick }: CrewDisplayProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [scrollPosition, setScrollPosition] = useState(0);
  const itemsPerView = 6; // Number of crew items visible at once

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
    if (onCrewClick) {
      onCrewClick();
    }
  };

  const handleScrollLeft = () => {
    setScrollPosition(Math.max(0, scrollPosition - 1));
  };

  const handleScrollRight = () => {
    setScrollPosition(Math.min(crews.length - itemsPerView, scrollPosition + 1));
  };

  return (
    <>
      {isExpanded ? (
        // Expanded state - show horizontal scrollable crew list
        <div className="bg-zinc-700 rounded-xl p-1 flex items-center h-12 2k:h-14 3k:h-16 4k:h-20 space-x-2">
          {/* Crew list container */}
          <div className="flex items-center space-x-2 overflow-hidden">
            {crews.slice(scrollPosition, scrollPosition + itemsPerView).map((crew, index) => (
              <button
                key={crew.crew_id}
                className="bg-zinc-800 rounded-full px-3 h-10 2k:px-4 2k:h-12 3k:px-5 3k:h-14 4k:px-6 4k:h-16 flex items-center space-x-2 transition-colors whitespace-nowrap"
                title={crew.name}
              >
                <div
                  className="w-4 h-4 2k:w-4 2k:h-4 3k:w-5 3k:h-5 4k:w-6 4k:h-6 rounded-full flex-shrink-0"
                  style={{ backgroundColor: crew.colour }}
                />
                <span className="text-sm 2k:text-base 3k:text-lg 4k:text-xl text-white">
                  {crew.name}
                </span>
              </button>
            ))}
          </div>
          {/* Crew summary button */}
          <button
            onClick={handleToggle}
            className="bg-zinc-700 rounded-lg px-3 h-10 2k:px-4 2k:h-12 3k:px-5 3k:h-14 4k:px-6 4k:h-16 flex items-center space-x-2 transition-colors"
          >
            <ChevronRight className="size-4 2k:size-5 3k:size-6 4k:size-7" />
            <span className="text-sm 2k:text-base 3k:text-lg 4k:text-xl text-white">Crew</span>
            <div className="flex items-center -space-x-1">
              <div className="w-2 h-2 bg-purple-500 rounded-full border border-zinc-600"></div>
              <div className="w-2 h-2 bg-green-500 rounded-full border border-zinc-600"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full border border-zinc-600"></div>
            </div>
          </button>
        </div>
      ) : (
        // Collapsed state - show compact crew display
        <button
          onClick={handleToggle}
          className="bg-zinc-700 text-white rounded-xl flex items-center justify-center space-x-3 px-4 h-12 2k:px-5 2k:h-14 3k:px-6 3k:h-16 4k:px-8 4k:h-20 transition-colors"
        >
          <ChevronLeft className="size-4 2k:size-5 3k:size-6 4k:size-7" />
          <span className="text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium">
            Crew
          </span>
          
          {/* Crew color indicators - close together when collapsed */}
          <div className="flex items-center -space-x-1">
            {crews.slice(0, 5).map((crew, index) => (
              <div
                key={crew.crew_id}
                className="w-2 h-2 2k:w-3 2k:h-3 3k:w-4 3k:h-4 4k:w-5 4k:h-5 rounded-full border border-zinc-600"
                style={{ backgroundColor: crew.colour }}
                title={crew.name}
              />
            ))}
            {crews.length > 5 && (
              <div className="text-xs 2k:text-sm 3k:text-base 4k:text-lg text-zinc-400 ml-1">
                +{crews.length - 5}
              </div>
            )}
          </div>
        </button>
      )}
    </>
  );
}
