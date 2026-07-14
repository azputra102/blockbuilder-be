"use client";

import { z } from "zod";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { Form, FormField, FormMessage } from "../ui/form";
import { useAlertContext } from "../providers/AlertProvider";
import { SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Crew } from "@/types/crew";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useUpdateCrew } from "@/hooks/useCrews";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
})

type FormValues = z.infer<typeof formSchema>;

const CREW_COLORS = [
  "#652D92",
  "#A01E66", 
  "#22C55E",
  "#32ADF0",
  "#EAB308",
  "#1D4ED8",
  "#EA580C"
];

export function ModalEditCrew(
  { data, isShow, setIsShow }:
  {
    data: Crew | null,
    isShow: boolean,
    setIsShow: (val: boolean) => void
  }
) {
  const { showSuccess, showError } = useAlertContext();
  const [selectedColor, setSelectedColor] = useState(CREW_COLORS[0]);
  const updateCrewMutation = useUpdateCrew();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
    }
  })

  useEffect(() => {
    if (data && isShow) {
      form.reset({
        name: data.name || "",
      });
      setSelectedColor(data.colour || CREW_COLORS[0]);
    }
  }, [data, isShow, form])

  const handleClose = () => {
    if (updateCrewMutation.isPending) return;
    setIsShow(false);
    form.reset();
    setSelectedColor(CREW_COLORS[0]);
  }

  const handleSaveButton: SubmitHandler<FormValues> = async (values: FormValues) => {
    if (!data) return;
    
    try {
      await updateCrewMutation.mutateAsync({
        crewId: data.crew_id,
        payload: {
          name: values.name,
          colour: selectedColor,
        }
      });
      
      showSuccess("Crew is updated!", `${new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })} at ${new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      })}`);
      
      handleClose();  
    } catch(error) {
      console.error("Error updating crew:", error);
      showError("Failed to update crew", "Please try again later.");
    }
  }
  
  return (
    <Dialog
      open={isShow}
      onOpenChange={handleClose}
    >
      <DialogContent
        className="w-[24rem] px-2 py-4 bg-black border border-zinc-800 text-white"
        backdropClassName="backdrop-blur-[2px]"
        isShowClose={false}
      >
        <DialogTitle hidden />
        <div className="px-3 pt-2 flex justify-between items-start">
          <h2 className="text-white text-lg font-semibold">Edit crew</h2>
          <button onClick={handleClose} className="text-zinc-400 hover:text-zinc-200 transition">
            <X size={20} />
          </button>
        </div>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSaveButton)}
            className={`
              flex flex-col flex-grow
              space-y-4 p-3
              2k:space-y-5 2k:p-4
              3k:space-y-6 3k:p-5
              4k:space-y-7 4k:p-6
            `}
          >
            {/* Color Selection */}
            <div className="flex flex-col space-y-2">
              <label className="text-zinc-300 font-medium text-sm 2k:text-base 3k:text-lg 4k:text-xl">
                Select Colour:
              </label>
              <div className="flex gap-2 flex-wrap">
                {CREW_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`
                      w-8 h-8 rounded-full border-2 transition-all
                      ${selectedColor === color ? 'border-white scale-110' : 'border-zinc-600'}
                    `}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Crew Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <div className="flex flex-col space-y-1">
                  <div className="flex flex-col">
                    <label
                      className={`
                        text-zinc-300 font-medium w-32 mb-1
                        text-sm 2k:text-base 3k:text-lg 4k:text-xl
                      `}
                    >
                      Crew name:
                    </label>
                    <Input
                      type="text"
                      placeholder="type a name..."
                      {...field}
                      className={`
                        bg-zinc-900 text-white border-zinc-800 rounded-xs
                        focus:border-white focus:ring-1 focus:ring-white
                        text-sm 2k:text-base 3k:text-lg 4k:text-xl
                        h-10 2k:h-12 3k:h-14 4k:h-16
                        placeholder:text-zinc-400
                        flex-1 py-2
                      `}
                    />
                  </div>
                  <FormMessage className="text-red-400 text-xs 2k:text-sm 3k:text-base 4k:text-lg" />
                </div>
              )}
            />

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
              disabled={!form.formState.isValid || updateCrewMutation.isPending}
            >
              {updateCrewMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="animate-spin h-5 w-5 text-black" />
                  Save changes
                </span>
              ) : (
                "Save changes"
              )}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}