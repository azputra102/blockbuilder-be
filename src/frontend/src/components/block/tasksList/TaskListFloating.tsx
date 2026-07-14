"use client";

import { List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskDrawer } from "@/components/block/tasksList/TaskDrawer";
import { TaskList } from "@/components/block/tasksList/TaskList";
import { useState } from "react";
import { Task, PositionedTask } from "@/types/task";
import type { Crew } from "@/types/crew";

interface TaskListFloatingProps {
  tasks: PositionedTask[];
  meterScale: number;
  crews?: Crew[];
  headerOffset?: number;
}

export function TaskListFloating({ 
  tasks, 
  meterScale, 
  crews = [],
  headerOffset 
}: TaskListFloatingProps) {
  const [openDrawer, setOpenDrawer] = useState<boolean>(false);

  return (
    <>
      <Button
          onClick={() => setOpenDrawer(true)}
          className={`bg-white text-black hover:bg-zinc-200 rounded-md flex items-center justify-center gap-2 px-3 py-2 2k:px-4 2k:py-2.5 3k:px-5 3k:py-3 4k:px-6 4k:py-4 text-sm 2k:text-base 3k:text-lg 4k:text-xl`}
        >
          <List className="w-4 h-4 2k:w-5 2k:h-5 3k:w-6 3k:h-6 4k:w-8 4k:h-8" />
          <span>Task list</span>
        </Button>

      <TaskDrawer
        isOpen={openDrawer}
        onClose={() => setOpenDrawer(false)}
        offset={headerOffset}
        hasData={tasks.length > 0}
      >
        <TaskList 
          tasks={tasks} 
          meterScale={meterScale}
          crews={crews}
        />
      </TaskDrawer>
    </>
  );
}