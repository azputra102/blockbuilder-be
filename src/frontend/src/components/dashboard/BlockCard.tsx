/* eslint-disable @next/next/no-img-element */
// components/dashboard/BlockCard.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { MoreHorizontal, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Badge } from "@/components/ui/badge";

import { Block } from "@/types/block";
import { useBlocks } from "@/hooks/useBlock";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { useDefaultImage } from "@/hooks/useDefaultImage";

interface BlockCardProps {
  block: Block;
  viewMode: "grid" | "list";
  onEditBlock: (block: Block) => void;
}

export function BlockCard({ block, viewMode, onEditBlock }: BlockCardProps) {
  const { deleteBlock } = useBlocks();
  const router = useRouter();
  const { showSuccess, showError, showWarning, showInfo } = useAlertContext();
  const { getImageSrc, shouldUseDefault } = useDefaultImage(block.title, block.image);

  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const formattedUpdatedDate = block.updated_at ? new Date(block.updated_at).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }) : null;
  const blockDetails = [
    { label: "Status", value: block.status ?? "Not set" },
    { label: "Length", value: block.length ?? null },
    { label: "Chainage", value: block.chainage ?? null },
    { label: "Last updated", value: formattedUpdatedDate },
  ].filter((item) => item.value !== null && item.value !== undefined && item.value !== "");

  const handleEdit = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setIsActionsOpen(false);
    onEditBlock(block);
  };

  const handleDeleteClick = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setIsActionsOpen(false);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    const success = await deleteBlock(block.block_id);
    if (success) {
      showSuccess("Block deleted successfully!", `${new Date().toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })} at ${new Date().toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        })}`);
    }
    setIsDeleteModalOpen(false);
  };

  const handleCardClick = () => {
    router.push(`/block?id=${block.block_id}`);
  };

 const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const fallbackSvg = `
    <svg width="800" height="600" viewBox="0 0 800 600" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="600" fill="#000000"/>
      <text x="400" y="300" fill="white" font-family="Inter, system-ui, sans-serif" font-size="48" font-weight="500" text-anchor="middle" dominant-baseline="middle">${block.title}</text>
    </svg>
  `;
  
  e.currentTarget.src = `data:image/svg+xml;base64,${btoa(fallbackSvg)}`;
};

  return (
    <>
      <div
        className="bg-zinc-800 rounded-lg transition-all duration-300 ease-out cursor-pointer group
                    hover:-translate-y-2 hover:shadow-lg hover:shadow-white/20
                    2k:rounded-xl 2k:hover:-translate-y-3 2k:hover:shadow-xl
                    3k:rounded-2xl 3k:hover:-translate-y-4 3k:hover:shadow-2xl
                    4k:rounded-3xl 4k:hover:-translate-y-6 4k:hover:shadow-2xl"
                    onClick={handleCardClick}
      >
        {/* Image with padding */}
        <div
          className="p-4 pb-0
                      2k:p-6 2k:pb-0
                      3k:p-6 3k:pb-0
                      4k:p-6 4k:pb-0"
        >
          <div
            className="relative h-52 rounded-lg overflow-hidden
                        2k:h-64 2k:rounded-xl
                        3k:h-80 3k:rounded-2xl
                        4k:h-[30rem] 4k:rounded-3xl"
          >
            <img
              src={getImageSrc()}
              alt={block.title}
              className="w-full h-full object-cover transition-transform duration-300 ease-out
                        group-hover:scale-105"
              onError={handleImageError}
              onClick={handleCardClick}
            />
          </div>
        </div>

        {/* Content */}
        <div
          className="p-4
                      2k:p-6
                      3k:p-6
                      4k:p-6"
        >
          <div
            className="flex items-start justify-between mb-3
                        2k:mb-4
                        3k:mb-5
                        4k:mb-6"
          >
            <div className="flex-1">
              <div
                className="flex items-center space-x-2 mb-1
                            2k:space-x-3 2k:mb-2
                            3k:space-x-4 3k:mb-3
                            4k:space-x-5 4k:mb-4"
              >
                <h3
                  className="text-white font-medium
                            2k:text-xl
                            3k:text-2xl
                            4k:text-3xl"
                >
                  {block.title}
                </h3>
                <Badge
                  variant="status"
                  className="text-[#0F172A] bg-white rounded-full
                            2k:text-xs 2k:px-3
                            3k:text-sm 3k:px-4
                            4k:text-base 4k:px-5"
                >
                  {block.status}
                </Badge>
              </div>
              <p
                className="text-zinc-400 text-sm
                          2k:text-base
                          3k:text-lg
                          4k:text-2xl"
              >
                {formattedUpdatedDate ?? '-'}
              </p>
            </div>

            <DropdownMenu open={isActionsOpen} onOpenChange={setIsActionsOpen}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 text-white hover:text-white
                          2k:w-10 2k:h-10
                          3k:w-12 3k:h-12
                          4k:w-14 4k:h-14"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal
                    className="w-4 h-4
                              2k:w-7 2k:h-7
                              3k:w-8 3k:h-8
                              4k:w-10 4k:h-10"
                  />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="bg-zinc-800 border-zinc-700
                          2k:text-lg
                          3k:text-2xl
                          4k:text-3xl"
              >
                <div
                  className="px-3 py-2 text-sm font-medium text-zinc-50 border-b border-zinc-700
                              2k:px-4 2k:py-3 2k:text-base
                              3k:px-5 3k:py-4 3k:text-lg
                              4k:px-6 4k:py-5 4k:text-2xl"
                >
                  Actions
                </div>
                <DropdownMenuItem
                  onClick={handleEdit}
                  className="text-zinc-200 cursor-pointer hover:bg-zinc-700 hover:!text-zinc-50
                            2k:py-3
                            3k:py-4
                            4k:py-5"
                >
                  <Edit
                    className="w-4 h-4 mr-2
                                2k:w-5 2k:h-5 2k:mr-3
                                3k:w-6 3k:h-6 3k:mr-4
                                4k:w-7 4k:h-7 4k:mr-5"
                  />
                  Edit block
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-zinc-700" />
                <DropdownMenuItem
                  onClick={handleDeleteClick}
                  className="text-red-400 cursor-pointer hover:bg-zinc-700 hover:!text-red-300
                          2k:py-3
                          3k:py-4
                          4k:py-5"
                >
                  <Trash2
                    className="w-4 h-4 mr-2
                                  2k:w-5 2k:h-5 2k:mr-3
                                  3k:w-6 3k:h-6 3k:mr-4
                                  4k:w-7 4k:h-7 4k:mr-5"
                  />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-700 text-white max-w-md
                                2k:max-w-lg
                                3k:max-w-xl
                                4k:max-w-2xl">
          <DialogHeader className="relative">
            <DialogTitle className="text-lg font-semibold text-white
                                  2k:text-xl
                                  3k:text-2xl
                                  4k:text-3xl">
              Delete Block
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4
                          2k:space-y-6
                          3k:space-y-8
                          4k:space-y-10">
            <p className="text-zinc-50 text-sm
                          2k:text-base
                          3k:text-lg
                          4k:text-2xl">
              This action cannot be undone. You sure want to delete this block?
            </p>
            
            <div className="space-y-2
                            2k:space-y-3
                            3k:space-y-4
                            4k:space-y-5">
              <p className="text-zinc-50 text-sm text-center
                            2k:text-base
                            3k:text-lg
                            4k:text-2xl">This block contains:</p>
              <div className="space-y-2
                              2k:space-y-3
                              3k:space-y-4
                              4k:space-y-5">
                {blockDetails.length > 0 ? (
                  blockDetails.map((item) => (
                    <div key={item.label} className="flex items-center justify-between text-zinc-50 border-[1px] border-zinc-800 p-4 rounded-md
                                              2k:p-6 2k:rounded-lg
                                              3k:p-6 3k:rounded-xl
                                              4k:p-6 4k:rounded-2xl">
                      <span className="text-sm
                                      2k:text-base
                                      3k:text-lg
                                      4k:text-2xl">{item.label}</span>
                      <span className="text-sm text-zinc-300
                                      2k:text-base
                                      3k:text-lg
                                      4k:text-2xl">{String(item.value)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-zinc-400 text-sm text-center
                                2k:text-base
                                3k:text-lg
                                4k:text-2xl">
                    No additional block information available.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4
                          2k:space-x-3 2k:pt-6
                          3k:space-x-4 3k:pt-8
                          4k:space-x-5 4k:pt-10">
            <Button
              variant="ghost"
              onClick={() => setIsDeleteModalOpen(false)}
              className="text-zinc-50 hover:text-white hover:bg-zinc-800
                        2k:px-4 2k:py-2 2k:text-base
                        3k:px-5 3k:py-3 3k:text-lg
                        4k:px-6 4k:py-4 4k:text-2xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white
                        2k:px-4 2k:py-2 2k:text-base
                        3k:px-5 3k:py-3 3k:text-lg
                        4k:px-6 4k:py-4 4k:text-2xl"
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}