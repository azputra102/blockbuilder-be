// components/crew/CrewTable.tsx
import { Crew } from "@/types/crew";
import { MoreHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Separator } from "../ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";

export function CrewTable(
  { dataList = [], onEdit, onDelete }:
  {
    dataList: Crew[] | undefined,
    onEdit: (crew: Crew) => void,
    onDelete: (crew: Crew) => void
  }
) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-zinc-800">
      <Table className="bg-zinc-950">
        <TableHeader className="text-left text-zinc-400 text-sm">
          <TableRow className="border-b-zinc-800">
            <TableHead className="px-4 py-3">Crew Name</TableHead>
            <TableHead className="px-4 py-3">Colour</TableHead>
            <TableHead className="px-4 py-3">Active Tasks</TableHead>
            <TableHead className="px-4 py-3 text-right"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dataList?.map((crew) => (
            <TableRow
              key={crew.crew_id}
              className="hover:bg-zinc-800/50 transition-colors border-b-zinc-800"
            >
              <TableCell className="px-4 py-3">
                <div className="font-medium text-zinc-100">{crew.name}</div>
              </TableCell>
              <TableCell className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-6 h-6 rounded-full border border-zinc-600" 
                    style={{ backgroundColor: crew.colour }}
                  />
                  <span className="text-zinc-300 text-sm">{crew.colour}</span>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3 text-zinc-300 text-sm">
                ?
              </TableCell>
              <TableCell className="px-4 py-3 text-right">
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="text-zinc-400 hover:text-zinc-200 p-2 rounded-md hover:bg-zinc-800 transition">
                      <MoreHorizontal size={18} />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    className="bg-zinc-600 text-white w-40 p-0 rounded-md border border-zinc-500"
                  >
                    <div className="px-3 py-2 text-sm font-semibold">
                      Actions
                    </div>
                    <button
                      onClick={() => onEdit?.(crew)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-zinc-800 transition"
                    >
                      Edit
                    </button>
                    <Separator className="bg-zinc-500" />
                    <button
                      onClick={() => onDelete?.(crew)}
                      className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-zinc-800 transition rounded-b-md"
                    >
                      Delete
                    </button>
                  </PopoverContent>
                </Popover>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}