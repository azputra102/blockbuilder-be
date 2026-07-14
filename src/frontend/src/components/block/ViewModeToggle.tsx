"use client";

import React from 'react';

export type ViewMode = 'normal' | 'overview';

interface ViewModeToggleProps {
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
}

export function ViewModeToggle({ mode, onModeChange }: ViewModeToggleProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onModeChange('normal')}
        className={`px-4 py-2 2k:px-5 2k:py-2.5 3k:px-6 3k:py-3 4k:px-8 4k:py-4 rounded-md text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium transition-all duration-200 ${
          mode === 'normal'
            ? 'bg-zinc-700 text-white border border-zinc-600'
            : 'bg-transparent text-zinc-400 hover:text-zinc-300'
        }`}
      >
        Normal View
      </button>
      
      <button
        onClick={() => onModeChange('overview')}
        className={`px-4 py-2 2k:px-5 2k:py-2.5 3k:px-6 3k:py-3 4k:px-8 4k:py-4 rounded-md text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium transition-all duration-200 ${
          mode === 'overview'
            ? 'bg-zinc-700 text-white border border-zinc-600'
            : 'bg-transparent text-zinc-400 hover:text-zinc-300'
        }`}
      >
        Overview
      </button>
    </div>
  );
}

