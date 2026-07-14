'use client';

import { Button } from "@/components/ui/button";
import { useRef, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { X, Plus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SegmentsArray, Segment } from "@/types/segment";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { useQuery } from "@tanstack/react-query";
import { getCrews } from "@/services/crewService";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const formSchema = z.object({
  crewId: z.string().min(1, "Crew is required"),
});

type FormValues = z.infer<typeof formSchema>;

interface AddChainageDialogProps {
  isOpen: boolean;
  segments: SegmentsArray | undefined;
  panelLength: number;
  onClose: () => void;
  onSegmentCreated?: (segment: Segment) => void;
  position?: { x: number; y: number } | null;
  startingPosition?: number | null;
  length?: number | null;
}

export function AddChainageDialog({
  isOpen,
  segments = [],
  panelLength,
  onClose,
  onSegmentCreated,
  position,
  startingPosition = null,
  length = null,
}: AddChainageDialogProps) {
  const searchParams = useSearchParams();
  const wrapper = useRef<HTMLDivElement>(null);
  const { showError } = useAlertContext();
  const [isSelectOpen, setIsSelectOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      crewId: ""
    },
  });

  const {
    data: crews,
    isLoading: isFetchingCrew,
    error: crewFetchError
  } = useQuery({
    queryKey: ['crews'],
    queryFn: () => getCrews(),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const handleClose = () => {
    // Don't close if dropdown is open
    if (isSelectOpen) return;
    onClose();
    form.reset();
  };

  // Handle click outside - but not when dropdown is open
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Check if click is on the backdrop itself (not on any child)
    if (e.target === e.currentTarget && !isSelectOpen) {
      handleClose();
    }
  };
  
  const handleSubmit = async (values: FormValues) => {
    try {
      const blockId = searchParams.get('id');
      if (!blockId) return;
      
      // Use provided startingPosition and length if available (from track click)
      // Otherwise, calculate from last segment (default behavior)
      let startPosition: number;
      let segmentLength: number;
      
      if (startingPosition !== null && length !== null) {
        // Use provided values from track click
        startPosition = startingPosition;
        segmentLength = length;
      } else {
        // Default behavior: add after last segment (chainage decreases to the right; use lowest starting_position)
        const lastSegment = segments.length > 0 
          ? segments.reduce((prev, curr) => 
              curr.starting_position < prev.starting_position ? curr : prev
            )
          : null;
        
        const lastPosition = lastSegment?.starting_position ?? panelLength;
        const lastWidth = lastSegment?.length ?? 0;
        // Place new segment immediately after the last one (no extra 1m gap)
        startPosition = segments.length ? Math.max(0, lastPosition - lastWidth) : panelLength;
        
        // Default length is 1 meter (1 bar = 1 meter)
        segmentLength = 1;
      }
      
      // Create a temporary pending segment; actual API call will happen on "Save Chainage"
      const pending: Segment = {
        chainage_id: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        block_id: String(blockId),
        crew_id: String(values.crewId),
        starting_position: Number(startPosition),
        length: segmentLength,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      if (onSegmentCreated) {
        onSegmentCreated(pending);
      }

      // Close dialog; success will be shown after Save
      handleClose();
    } catch(e: any) {
      console.error("Error creating chainage:", e);
      showError("Failed to create chainage", e?.message || "Please try again later.");
    }
  }

  if (!isOpen) {
    return null;
  }

  // Calculate position - if position prop is provided, use it; otherwise center
  const hasPosition = position !== null && position !== undefined;
  const dialogPosition = position || { 
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0, 
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0 
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50"
      onClick={handleBackdropClick}
    >
      <div
        data-segment-popup
        className={`
          fixed bg-zinc-600 text-white rounded-xl shadow-lg border border-zinc-700
          min-w-[18rem] min-h-[10rem]
          w-72 h-fit
          2k:w-96 2k:min-w-[12rem]
          3k:w-[28rem] 3k:min-w-[28rem]
          4k:w-[36rem] 4k:min-w-[36rem]
          flex flex-col justify-between
        `}
        style={{
          left: `${dialogPosition.x}px`,
          top: `${dialogPosition.y}px`,
          transform: hasPosition ? 'translateY(0)' : 'translate(-50%, -50%)',
          zIndex: 100,
        }}
        onClick={(e) => e.stopPropagation()}
        ref={wrapper}
      >
        <div className={`
          flex items-center justify-between
          p-3 border-b border-zinc-500
          2k:p-4
          3k:p-5
          4k:p-6
        `}>
          <h3 className={`
            text-white font-normal mb-0
            text-base
            2k:text-lg
            3k:text-xl
            4k:text-2xl
          `}>
            Add Chainage
          </h3>
          <button
            onClick={handleClose}
            className="text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5 2k:w-6 2k:h-6 3k:w-7 3k:h-7 4k:w-8 4k:h-8" />
          </button>
        </div>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className={`
              flex flex-col flex-grow
              space-y-3 p-3
              2k:space-y-4 2k:p-4
              3k:space-y-5 3k:p-5
              4k:space-y-6 4k:p-6
            `}
          >
            <FormField
              control={form.control}
              name="crewId"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value} 
                      defaultValue={field.value}
                      onOpenChange={(open) => setIsSelectOpen(open)}
                    >
                      <SelectTrigger className={`
                        bg-zinc-600 text-white w-full rounded-md border border-zinc-500 
                        focus:border-white focus:ring-1 focus:ring-white !cursor-pointer
                        text-sm 2k:text-base 3k:text-lg 4k:text-xl
                        h-10 2k:h-12 3k:h-14 4k:h-16
                      `}>
                        <SelectValue placeholder="Crew name..." />
                      </SelectTrigger>

                      <SelectContent 
                        className={`
                          bg-zinc-600 text-white border border-zinc-500
                          text-sm 2k:text-base 3k:text-lg 4k:text-xl
                        `}
                        onPointerDownOutside={(e) => {
                          // Prevent closing dialog when clicking outside dropdown
                          e.preventDefault();
                        }}
                      >
                        {
                          crews && crews.length > 0 ? (
                            crews.map((el, i) => (
                              <SelectItem 
                                key={el.crew_id}
                                value={String(el.crew_id)}
                                className="!cursor-pointer hover:bg-zinc-500 focus:bg-zinc-500"
                              >
                                <div className="flex items-center gap-2">
                                  <div 
                                    className="w-4 h-4 rounded-full"
                                    style={{ backgroundColor: el.colour }}
                                  />
                                  <span>{el.name}</span>
                                </div>
                              </SelectItem>
                            )
                          )) : (
                            <div className="p-2 text-center text-zinc-300 text-sm italic select-none">
                              No crews found
                            </div>
                          ) 
                        }
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage
                    className="text-red-400
                              2k:text-base
                              3k:text-lg
                              4k:text-xl"
                  />
                </FormItem>
              )}
            />
            {/* Action Buttons */}
            <div className="flex gap-2 mt-2 2k:mt-3 3k:mt-4 4k:mt-5">
              <Button
                type="button"
                onClick={handleClose}
                className={`
                  flex-1 bg-zinc-700 text-white hover:bg-zinc-600 font-semibold
                  rounded-md transition-colors duration-200 !cursor-pointer
                  text-sm 2k:text-base 3k:text-lg 4k:text-xl
                  py-2 2k:py-3 3k:py-4 4k:py-5
                  h-10 2k:h-12 3k:h-14 4k:h-16
                `}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className={`
                  flex-1 bg-white text-black hover:bg-gray-200 font-semibold
                  rounded-md transition-colors duration-200 !cursor-pointer
                  text-sm 2k:text-base 3k:text-lg 4k:text-xl
                  py-2 2k:py-3 3k:py-4 4k:py-5
                  h-10 2k:h-12 3k:h-14 4k:h-16
                  flex items-center justify-center gap-2
                `}
                disabled={!form.watch("crewId")}
              >
                <Plus className="w-4 h-4" />
                Add Chainage
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}

