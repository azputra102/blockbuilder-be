import { FolderSearch } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Task } from "@/types/task";
import type { Crew } from "@/types/crew";

interface PositionedTask {
  x: number;
  y: number;
  task: Task;
}

interface TaskListProps {
  tasks: PositionedTask[];
  meterScale: number;
  crews?: Crew[];
  className?: string;
}

export function TaskList({ 
  tasks, 
  meterScale, 
  crews = [], 
  className = "" 
}: TaskListProps) {
  // Helper function to get crew name by ID
  const getCrewName = (crewCompleted: string | null) => {
    if (!crewCompleted) return '-';
    const crew = crews.find(c => c.name === crewCompleted);
    return crew ? crew.name : crewCompleted;
  };

  // Helper function to get completion status display
  const getCompletionStatus = (task: Task) => {
    if (task.is_complete && task.crew_completed) {
      return (
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <span className="text-green-400">Completed</span>
        </div>
      );
    }
    return (
      <div className="flex items-center space-x-2">
        <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
        <span className="text-yellow-400">Pending</span>
      </div>
    );
  };

  return (
    <Table className={`flex flex-col w-full h-full !min-h-0 ${className}`}>
      <TableHeader className="w-full bg-zinc-950 border-b border-zinc-800 rounded-t-md">
        <TableRow className="flex w-full border-b border-zinc-800">
          <TableHead className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium py-2 2k:py-3 3k:py-4 4k:py-5 mt-1">
            Task
          </TableHead>
          <TableHead className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium py-2 2k:py-3 3k:py-4 4k:py-5 mt-1">
            Status
          </TableHead>
          <TableHead className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium py-2 2k:py-3 3k:py-4 4k:py-5 mt-1">
            Crew
          </TableHead>
          <TableHead className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium py-2 2k:py-3 3k:py-4 4k:py-5 mt-1">
            Alarm
          </TableHead>
          <TableHead className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium py-2 2k:py-3 3k:py-4 4k:py-5 mt-1">
            Chainage
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody className="flex-1 overflow-y-auto w-full !min-h-0">
        {tasks.length > 0 ? (
          tasks.map((item, index) => (
            <TableRow
              key={item.task.task_id}
              className="flex w-full border-none hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              <TableCell className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl py-2 2k:py-3 3k:py-4 4k:py-5">
                {item.task.name || '-'}
              </TableCell>
              <TableCell className="flex-1 text-left text-sm 2k:text-base 3k:text-lg 4k:text-xl py-2 2k:py-3 3k:py-4 4k:py-5">
                {getCompletionStatus(item.task)}
              </TableCell>
              <TableCell className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl py-2 2k:py-3 3k:py-4 4k:py-5">
                {getCrewName(item.task.crew_completed_name)}
              </TableCell>
              <TableCell className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl py-2 2k:py-3 3k:py-4 4k:py-5">
                {item.task.alarm_distance}m
              </TableCell>
              <TableCell className="flex-1 text-left text-zinc-400 text-sm 2k:text-base 3k:text-lg 4k:text-xl py-2 2k:py-3 3k:py-4 4k:py-5">
                {Math.round(item.x / meterScale)}m
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow className="flex w-full h-full">
            <TableCell className="flex-1 p-0 h-full">
              <div className="flex flex-col items-center justify-center h-full min-h-[300px] 2k:min-h-[400px] 3k:min-h-[500px] 4k:min-h-[600px] text-zinc-400">
                <div className="border border-zinc-700 rounded-md p-4 2k:p-6 3k:p-8 4k:p-10 mb-2 2k:mb-3 3k:mb-4 4k:mb-5">
                  <FolderSearch className="w-6 h-6 2k:w-8 2k:h-8 3k:w-10 3k:h-10 4k:w-12 4k:h-12" />
                </div>
                <p className="text-sm 2k:text-base 3k:text-lg 4k:text-xl">No tasks yet</p>
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}