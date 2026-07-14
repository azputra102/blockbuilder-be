"use client";

import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Form, FormField, FormMessage } from "../ui/form";
import { useAlertContext } from "../providers/AlertProvider";
import { useQueryClient } from "@tanstack/react-query";
import { SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateTaskTemplatePayload } from "@/types/taskTemplate";
import { createTaskTemplate } from "@/services/taskTemplateService";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Loader2, X } from "lucide-react";
import { useMemo, useState } from "react";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  detail: z.string().min(1, "Detail is required"),
  warning_distance_metres: z.string().min(1, "Warning distance is required"),
  alarm_distance_metres: z.string().min(1, "Alarm distance is required"),
  workgroup: z.string().min(1, "Workgroup is required"),
})

type FormValues = z.infer<typeof formSchema>;

export function ModalCreateTaskTemplate(
  { isShow, setIsShow }:
  { isShow: boolean, setIsShow: (val: boolean) => void }
) {
  const { showSuccess, showError, showWarning, showInfo } = useAlertContext();
  const [isProcessing, setIsProcessing] = useState(false);

  const queryClient = useQueryClient();
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      detail: "",
      warning_distance_metres: "",
      alarm_distance_metres: "",
      workgroup: "",
    }
  })

  const formInputs = useMemo(() => [
    { name: "name", label: "Name", placeholder: "Task name...", type: "text" },
    { name: "detail", label: "Detail", placeholder: "Task detail...", type: "text" },
    { name: "warning_distance_metres", label: "Warning distance (metres)", placeholder: "Warning distance in metres...", type: "number" },
    { name: "alarm_distance_metres", label: "Alarm distance (metres)", placeholder: "Alarm distance in metres...", type: "number" },
    { name: "workgroup", label: "Workgroup", placeholder: "Workgroup...", type: "text" },
  ], [])

  const handleClose = () => {
    if (isProcessing) return;
    setIsShow(false);
    form.reset();
  }

  const handleSaveButton: SubmitHandler<FormValues> = async (values: FormValues) => {
    try {
      if (isProcessing) return;
      setIsProcessing(true);
      
      const payload: CreateTaskTemplatePayload = {
        name: values.name,
        detail: values.detail,
        warning_distance_metres: Number(values.warning_distance_metres),
        alarm_distance_metres: Number(values.alarm_distance_metres),
        workgroup: values.workgroup,
      }
      
      await createTaskTemplate(payload);
      showSuccess("New template is added!", `${new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })} at ${new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      })}`);
      
      // Invalidate and refetch task templates list
      await queryClient.invalidateQueries({ queryKey: ["task-templates"] });
      queryClient.refetchQueries({ queryKey: ["task-templates"] });
      handleClose();
    } catch(error) {
      console.error("Error creating task template:", error);
      showError("Failed to create task template", "Please try again later.");
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <Dialog
      open={isShow}
      onOpenChange={handleClose}
    >
      <DialogContent
        className="w-[24rem] px-2 py-4 bg-black border border-black text-white"
        backdropClassName="backdrop-blur-[2px]"
        isShowClose={false}
      >
        <DialogTitle hidden />
        <div className="px-3 pt-2 flex justify-between items-start">
          <h2 className="text-white text-lg font-semibold">New task template</h2>
          <button onClick={handleClose} className="text-zinc-400 hover:text-zinc-200 transition">
            <X size={24} />
          </button>
        </div>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSaveButton)}
            className={`
              flex flex-col flex-grow
              space-y-3 p-3
              2k:space-y-4 2k:p-4
              3k:space-y-5 3k:p-5
              4k:space-y-6 4k:p-6
            `}
          >
            {formInputs.map((fieldProps) => (
              <FormField
                key={fieldProps.name}
                control={form.control}
                name={fieldProps.name as keyof z.infer<typeof formSchema>}
                render={({ field }) => (
                  <div className="flex flex-col space-y-1">
                    <div className="flex flex-col">
                      <label
                        className={`
                          text-zinc-50 font-medium w-32 mb-1
                          text-sm 2k:text-base 3k:text-lg 4k:text-xl
                        `}
                      >
                        {fieldProps.label}
                      </label>
                      <Input
                        type={fieldProps.type}
                        placeholder={fieldProps.placeholder}
                        {...field}
                        value={field.value || ""}
                        className={`
                          bg-zinc-900 text-white border-zinc-800 rounded
                          focus:border-zinc-800 focus:ring-1 focus:ring-zinc-800 focus:outline-none
                          placeholder:text-zinc-400
                          autofill:bg-zinc-900 autofill:text-white
                          flex-1 py-2
                          text-sm 2k:text-base 3k:text-lg 4k:text-xl
                          h-10 2k:h-12 3k:h-14 4k:h-16
                        `}
                      />
                    </div>
                    <FormMessage className="text-red-400 text-xs 2k:text-sm 3k:text-base 4k:text-lg" />
                  </div>
                )}
              />
            ))}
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
              disabled={!form.formState.isValid || isProcessing}
            >
              {isProcessing ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="animate-spin h-5 w-5 text-black" />
                  Save Template
                </span>
              ) : (
                "Save template"
              )}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}