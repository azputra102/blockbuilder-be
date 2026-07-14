'use client';

import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChainagesArray, CreateChainagePayload } from "@/types/chainage";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCrews } from "@/services/crewService";
import { createChainage } from "@/services/chainageService";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormMessage } from "../ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const formSchema = z.object({
  crewId: z.string().min(1, "Crew is required"),
});

type FormValues = z.infer<typeof formSchema>;

export function ChainageCreatePopup(
  { data, dataList = [], panelLength, onClose }:
  {
    data: {x: number, y: number, meter: number},
    dataList: ChainagesArray | undefined,
    panelLength: number,
    onClose: (val?: string) => void
  }
) {
  const searchParams = useSearchParams();
  const wrapper = useRef<HTMLDivElement>(null);
  const { showSuccess, showError, showWarning, showInfo } = useAlertContext();

  const queryClient = useQueryClient();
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
    onClose("create");
    form.reset();
  };
  
  const handleSubmit = async (values: FormValues) => {
    try {
      const blockId = searchParams.get('id');
      
      // Find chainage with lowest starting_position (the last chainage)
      const lastChainage = dataList.length > 0 
        ? dataList.reduce((prev, curr) => 
            curr.starting_position < prev.starting_position ? curr : prev
          )
        : null;
      
      const lastPosition = lastChainage?.starting_position ?? panelLength;
      const lastWidth = lastChainage?.["length"] ?? 0;
      const startPosition = dataList.length ? lastPosition - lastWidth  : panelLength;
      const payload: CreateChainagePayload = {
        block_id: String(blockId),
        crew_completed: String(values.crewId),
        starting_position: Number(startPosition),
        length: startPosition - data.meter
      }
  
      const success = await createChainage(payload);
      if (success) {
        showSuccess("New Chainage is added!", `${new Date().toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })} at ${new Date().toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        })}`);
        
        queryClient.invalidateQueries({ queryKey: ["chainages", blockId] });
        handleClose();
      }
    } catch(e) {
      console.error("Error creating chainage:", e);
      showError("Failed to create chainage", "Please try again later.");
    }

  }

  return (
    <div
      data-chainage-popup
      className={`
        absolute bg-zinc-600 text-white rounded-xl shadow-lg
        min-w-[18rem] min-h-[10rem]
        w-72 h-fit
        2k:w-96 2k:min-w-[12rem]
        3k:w-[28rem] 3k:min-w-[28rem]
        4k:w-[36rem] 4k:min-w-[36rem]
        flex flex-col justify-between
      `}
      style={{
        left: `${data.x}px`,
        top: `${data.y}px`, // you can adjust this
        transform: "translateX(16px)",
        zIndex: 25,
      }}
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
          New Chainage {data.meter}m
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
                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                    <SelectTrigger className={`
                      bg-zinc-600 text-white w-full rounded-md border border-zinc-500 
                      focus:border-white focus:ring-1 focus:ring-white !cursor-pointer
                      text-sm 2k:text-base 3k:text-lg 4k:text-xl
                      h-10 2k:h-12 3k:h-14 4k:h-16
                    `}>
                      <SelectValue placeholder="Select Crew" />
                    </SelectTrigger>

                    <SelectContent className={`
                      bg-zinc-600 text-white border border-zinc-500
                      text-sm 2k:text-base 3k:text-lg 4k:text-xl
                    `}>
                      {
                        crews && crews.length > 0 ? (
                          crews.map((el, i) => (
                            <SelectItem 
                              key={el.crew_id}
                              value={String(el.crew_id)}
                              className="!cursor-pointer hover:bg-zinc-500 focus:bg-zinc-500"
                            >
                              {el.name}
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
          {/* Save Button */}
          <Button
            type="submit"
            className={`
              w-full bg-white text-black hover:bg-gray-200 font-semibold
              rounded-md transition-colors duration-200 !cursor-pointer
              text-sm 2k:text-base 3k:text-lg 4k:text-xl
              py-2 2k:py-3 3k:py-4 4k:py-5
              h-10 2k:h-12 3k:h-14 4k:h-16
              mt-2 2k:mt-3 3k:mt-4 4k:mt-5
            `}
            disabled={!form.watch("crewId")}
          >
            ✓ Save Task
          </Button>
        </form>
      </Form>
    </div>
  );
}