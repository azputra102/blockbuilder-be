// components/block/TaskDrawer.tsx

"use client";

import { useEffect } from "react";

interface TaskDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  offset: number | undefined;
  hasData?: boolean;
}

export function TaskDrawer({
  isOpen,
  onClose,
  children,
  offset = 0,
  hasData = false,
}: TaskDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    const handleClickOutside = (e: MouseEvent) => {
      const drawer = document.getElementById("drawer-right");
      if (drawer && !drawer.contains(e.target as Node)) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  const getDrawerWidth = () => {
    if (hasData) {
      return "w-full sm:w-[600px] 2k:w-[900px] 3k:w-[1200px] 4k:w-[1500px]";
    } else {
      return "w-full sm:w-[400px] 2k:w-[600px] 3k:w-[800px] 4k:w-[1000px]";
    }
  };

  return (
    <aside
      id="drawer-right"
      className={` z-[9999]
        fixed right-0 top-0 z-50 shadow-lg border-l border-zinc-800 bg-zinc-950
        transform transition-all duration-300 ease-in-out
        flex flex-col
        p-4 2k:p-6 3k:p-10 4k:p-16
        ${getDrawerWidth()}
        max-h-screen
        ${isOpen ? "translate-x-0" : "translate-x-full"}
      `}
      style={{
        top: offset,
        height: `calc(100vh - ${offset}px)`,
      }}
      role="dialog"
      aria-modal="true"
    >
      <header className="flex justify-between items-center pb-4 2k:pb-6 3k:pb-8 4k:pb-10 border-b border-zinc-800">
        <h2 className="text-lg sm:text-xl 2k:text-2xl 3k:text-3xl 4k:text-4xl font-semibold text-white">
          Task List
        </h2>
        <button
          onClick={onClose}
          aria-label="Close drawer"
          className="text-gray-400 hover:text-white transition-colors text-xl 2k:text-2xl 3k:text-3xl 4k:text-4xl"
        >
          &#x2715;
        </button>
      </header>

      <div className="flex flex-col w-full h-[calc(100%-64px)] 2k:h-[calc(100%-88px)] 3k:h-[calc(100%-112px)] 4k:h-[calc(100%-136px)] overflow-hidden rounded border border-zinc-800">
        {children}
      </div>
    </aside>
  );
}