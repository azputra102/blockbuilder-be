// components/dashboard/EditBlockModal.tsx
"use client";

import { useState, useEffect } from "react";
import { X, Upload } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useBlocks } from "@/hooks/useBlock";
import { Block } from "@/types/block";
import { useAlertContext } from "@/components/providers/AlertProvider";

const formSchema = z.object({
  title: z.string().min(1, "Block title is required"),
  length: z.string().min(1, "Length is required"),
});

type FormValues = z.infer<typeof formSchema>;

interface EditBlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  block: Block | null;
}

export function EditBlockModal({ isOpen, onClose, block }: EditBlockModalProps) {
  const { updateBlock } = useBlocks();
  const { showSuccess, showError, showWarning, showInfo } = useAlertContext();
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      length: "",
    },
  });

  // Reset form when block changes or modal opens
  useEffect(() => {
    if (isOpen && block) {
      form.reset({
        title: block.title || "",
        length: block.length?.toString() || "",
      });
      setThumbnail(null);
      setPreviewUrl(null);
    }
  }, [isOpen, block, form]);

  // Create preview URL when thumbnail changes
  useEffect(() => {
    if (thumbnail) {
      const url = URL.createObjectURL(thumbnail);
      setPreviewUrl(url);
      
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setPreviewUrl(null);
    }
  }, [thumbnail]);

  async function onSubmit(values: FormValues) {
    if (!block) return;
    
    try {
      const lengthNumber = parseInt(values.length, 10);
      
      if (isNaN(lengthNumber)) {
        showError("Invalid length", "Please enter a valid number for length.");
        return;
      }

      const success = await updateBlock(block.block_id, {
        title: values.title,
        length: lengthNumber,
        imageFile: thumbnail,
      });
      
      if (success) {
        showSuccess("Block updated successfully!", `${new Date().toLocaleDateString('en-US', { 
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
      } else {
        showError("Failed to update block", "Please try again later.");
      }
    } catch (error) {
      console.error('Error updating block:', error);
      showError("Failed to update block", "Please try again later.");
    }
  }

  const handleThumbnailChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file size
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showWarning("File too large", "Please select an image smaller than 5MB.");
        return;
      }
      setThumbnail(file);
    }
  };

  const handleRemoveImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setThumbnail(null);
    setPreviewUrl(null);
    
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleClose = () => {
    onClose();
    form.reset();
    setThumbnail(null);
    setPreviewUrl(null);
  };

  if (!isOpen || !block) return null;

  const displayImageUrl = previewUrl || block.image;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        className="bg-black border-2 border-zinc-800 rounded-lg w-full max-w-md
                  2k:max-w-lg 2k:rounded-xl
                  3k:max-w-xl 3k:rounded-2xl
                  4k:max-w-2xl 4k:rounded-3xl"
      >
        <div
          className="flex items-center justify-between p-6 border-b border-gray-700
                    2k:p-8
                    3k:p-10
                    4k:p-12"
        >
          <h2
            className="text-white text-xl font-medium
                    2k:text-2xl
                    3k:text-3xl
                    4k:text-4xl"
          >
            Edit Block
          </h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="text-gray-400 hover:text-white w-8 h-8
                  2k:w-10 2k:h-10
                  3k:w-12 3k:h-12
                  4k:w-14 4k:h-14"
          >
            <X
              className="w-4 h-4
                      2k:w-5 2k:h-5
                      3k:w-6 3k:h-6
                      4k:w-7 4k:h-7"
            />
          </Button>
        </div>

        <div
          className="p-6 space-y-6
                    2k:p-8 2k:space-y-8
                    3k:p-10 3k:space-y-10
                    4k:p-12 4k:space-y-12"
        >
          {/* Image Upload with Preview Background */}
          <div>
            <label className="block cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                className="hidden"
              />
              <div
                className="relative w-full h-32 rounded-lg overflow-hidden border-2 border-dashed border-gray-600 hover:border-gray-500 transition-colors group
                          2k:h-40 2k:rounded-xl
                          3k:h-48 3k:rounded-2xl
                          4k:h-56 4k:rounded-3xl"
              >
                {/* Background Image */}
                {displayImageUrl && (
                  <div className="absolute inset-0">
                    <img
                      src={displayImageUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const fallbackSvg = `
                          <svg width="800" height="600" viewBox="0 0 800 600" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect width="800" height="600" fill="#4A5568"/>
                            <text x="400" y="300" fill="white" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="500" text-anchor="middle" dominant-baseline="middle">${block.title}</text>
                          </svg>
                        `;
                        e.currentTarget.src = `data:image/svg+xml;base64,${btoa(fallbackSvg)}`;
                      }}
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/60 transition-colors" />
                  </div>
                )}

                {!displayImageUrl && (
                  <div className="absolute inset-0 bg-zinc-800 group-hover:bg-zinc-750 transition-colors" />
                )}

                {/* Upload Content */}
                <div
                  className={`
                    relative z-10 w-full h-full flex flex-col items-center justify-center
                    ${displayImageUrl ? 'text-white' : 'text-gray-400'}
                  `}
                >
                  <Upload
                    className="w-8 h-8 mb-2 transition-transform group-hover:scale-110
                              2k:w-10 2k:h-10 2k:mb-3
                              3k:w-12 3k:h-12 3k:mb-4
                              4k:w-14 4k:h-14 4k:mb-5"
                  />
                  <span
                    className="text-sm font-medium text-center px-4
                              2k:text-base
                              3k:text-lg
                              4k:text-xl"
                  >
                    {thumbnail 
                      ? `New: ${thumbnail.name}` 
                      : displayImageUrl 
                        ? "Click to change thumbnail"
                        : "Click to upload thumbnail"
                    }
                  </span>
                  <span
                    className="text-xs mt-1 opacity-75 text-center
                              2k:text-sm 2k:mt-2
                              3k:text-base 3k:mt-3
                              4k:text-lg 4k:mt-4"
                  >
                    SVG, PNG, JPG or GIF (max. 800x400px)
                  </span>
                </div>

                {/* Remove Image Button */}
                {(displayImageUrl || thumbnail) && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-2 right-2 z-20 w-6 h-6 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-xs transition-colors
                              2k:w-8 2k:h-8 2k:top-3 2k:right-3
                              3k:w-10 3k:h-10 3k:top-4 3k:right-4
                              4k:w-12 4k:h-12 4k:top-5 4k:right-5"
                    title="Remove image"
                  >
                    <X className="w-3 h-3 2k:w-4 2k:h-4 3k:w-5 3k:h-5 4k:w-6 4k:h-6" />
                  </button>
                )}
              </div>
            </label>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6
                        2k:space-y-8
                        3k:space-y-10
                        4k:space-y-12"
            >
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <label
                      className="text-white text-sm block mb-2
                                2k:text-base 2k:mb-3
                                3k:text-lg 3k:mb-4
                                4k:text-xl 4k:mb-5"
                    >
                      Block title
                    </label>
                    <FormControl>
                      <Input
                        placeholder="Block title..."
                        className="bg-zinc-800 border-gray-600 text-white placeholder:text-gray-400 h-10
                              2k:text-lg 2k:h-12
                              3k:text-xl 3k:h-14
                              4k:text-2xl 4k:h-16"
                        {...field}
                      />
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

              <FormField
                control={form.control}
                name="length"
                render={({ field }) => (
                  <FormItem>
                    <label
                      className="text-white text-sm block mb-2
                                2k:text-base 2k:mb-3
                                3k:text-lg 3k:mb-4
                                4k:text-xl 4k:mb-5"
                    >
                      Length (m)
                    </label>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Length..."
                        className="bg-zinc-800 border-gray-600 text-white placeholder:text-gray-400 h-10
                              2k:text-lg 2k:h-12
                              3k:text-xl 3k:h-14
                              4k:text-2xl 4k:h-16"
                        {...field}
                      />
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

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1 bg-transparent border-zinc-600 text-white hover:bg-zinc-800 h-10
                        2k:text-lg 2k:h-12
                        3k:text-xl 3k:h-14
                        4k:text-2xl 4k:h-16"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-zinc-50 text-zinc-900 hover:bg-zinc-100 h-10
                        2k:text-lg 2k:h-12
                        3k:text-xl 3k:h-14
                        4k:text-2xl 4k:h-16"
                >
                  Update block
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}