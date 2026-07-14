// components/dashboard/Dashboard.tsx
"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import { Settings, Plus } from "lucide-react";

import { useBlocks } from "@/hooks/useBlock";
import { Block, BlocksArray } from "@/types/block";

import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/Header";
import { BlockCard } from "@/components/dashboard/BlockCard";
import { CreateBlockModal } from "@/components/dashboard/CreateBlockModal";
import { EditBlockModal } from "@/components/dashboard/EditBlockModal";

import { Loader2 } from "lucide-react"

import { useRouter } from "next/navigation"

export function Dashboard() {
  const { blocks, isLoading, error } = useBlocks();
  const router = useRouter()

  const renderCount = useRef(0);
  renderCount.current++;

  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode] = useState<"grid" | "list">("grid");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<Block | null>(null);

  const filteredBlocks = useMemo(() => {
    if (!blocks) return [];
    if (!searchQuery.trim()) return blocks;

    return blocks.filter((block: Block) =>
      block.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [blocks, searchQuery]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleCreateBlock = useCallback(() => {
    setIsCreateModalOpen(true);
  }, []);

  const handleEditBlock = useCallback((block: Block) => {
    setSelectedBlock(block);
    setIsEditModalOpen(true);
  }, []);

  const handleCloseEditModal = useCallback(() => {
    setIsEditModalOpen(false);
    setSelectedBlock(null);
  }, []);

  const getHeaderVariant = useCallback((): "empty" | "list" => {
    return filteredBlocks.length === 0 ? "empty" : "list";
  }, [filteredBlocks.length]);

  const navigationItems = useMemo(() => [
    {
      label: "Block list",
      isActive: true,
      onClick: () => console.log("Block list clicked"),
    },
    {
      label: "Crews & Task Template",
      icon: (
        <Settings
          className="w-4 h-4 
                    2k:w-5 2k:h-5
                    3k:w-6 3k:h-6
                    4k:w-7 4k:h-7"
        />
      ),
      isActive: false,
      onClick: () => router.push('/crews'),
    },
  ], []);

  const primaryAction = useMemo(() => ({
    label: "Create new block",
    icon: (
      <Plus
        className="w-4 h-4 
                  2k:w-5 2k:h-5
                  3k:w-6 3k:h-6
                  4k:w-7 4k:h-7"
      />
    ),
    onClick: handleCreateBlock,
  }), [handleCreateBlock]);

  return (
    <div className="min-h-screen bg-zinc-950">
      <Header
        variant={getHeaderVariant()}
        navigationItems={navigationItems}
        showSearch={true}
        searchPlaceholder="Search..."
        searchValue={searchQuery}
        onSearchChange={handleSearch}
        primaryAction={filteredBlocks.length > 0 ? primaryAction : undefined}
      />

      {/* Main Content */}
      <main
        className="p-6 
                  2k:p-8
                  3k:p-10
                  4k:p-12"
      >
        {isLoading ? (
          <div className="flex items-center justify-center p-4">
            <div className="backdrop-blur-sm rounded-2xl p-8 max-w-md w-full">
              <div className="flex flex-col items-center space-y-6">
                <div className="relative">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                  </div>
                  <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full blur opacity-30 animate-pulse"></div>
                </div>
                <div className="flex items-center space-x-3">
                  <p className="text-white text-lg font-medium">Loading Blocks...</p>
                </div>
              </div>
            </div>
          </div>
        ) : error ? (
          <p className="text-red-500 text-center">{error}</p>
        ) : filteredBlocks.length === 0 ? (
          <EmptyState onCreateBlock={handleCreateBlock} />
        ) : (
          <BlockGrid 
            blocks={filteredBlocks} 
            viewMode={viewMode} 
            onEditBlock={handleEditBlock}
          />
        )}
      </main>

      {/* Modals */}
      <CreateBlockModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      <EditBlockModal
        isOpen={isEditModalOpen}
        onClose={handleCloseEditModal}
        block={selectedBlock}
      />
    </div>
  );
}

// Empty State Component
function EmptyState({ onCreateBlock }: { onCreateBlock: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center py-20 
                  2k:py-24
                  3k:py-28
                  4k:py-32"
    >
      <div
        className="w-16 h-16 bg-zinc-700 rounded-lg flex items-center justify-center mb-6
                    2k:w-20 2k:h-20 2k:mb-8
                    3k:w-24 3k:h-24 3k:mb-10
                    4k:w-28 4k:h-28 4k:mb-12"
      >
        <div
          className="w-8 h-8 bg-zinc-600 rounded
                      2k:w-10 2k:h-10
                      3k:w-12 3k:h-12
                      4k:w-14 4k:h-14"
        />
      </div>

      <h3
        className="text-white text-xl mb-2
                  2k:text-2xl 2k:mb-3
                  3k:text-3xl 3k:mb-4
                  4k:text-4xl 4k:mb-5"
      >
        No blocks yet
      </h3>

      <p
        className="text-zinc-400 text-center mb-6
                  2k:text-lg 2k:mb-8
                  3k:text-xl 3k:mb-10
                  4k:text-2xl 4k:mb-12"
      >
        Create your first block to get started
      </p>

      <Button
        onClick={onCreateBlock}
        className="bg-white text-black hover:bg-zinc-200 h-9
                2k:h-11 2k:text-lg
                3k:h-13 3k:text-xl
                4k:h-15 4k:text-2xl"
      >
        <Plus
          className="w-4 h-4 mr-2
                      2k:w-5 2k:h-5 2k:mr-3
                      3k:w-6 3k:h-6 3k:mr-4
                      4k:w-7 4k:h-7 4k:mr-5"
        />
        Create New Block
      </Button>
    </div>
  );
}

// Block Grid Component
function BlockGrid({
  blocks,
  viewMode,
  onEditBlock,
}: {
  blocks: BlocksArray;
  viewMode: "grid" | "list";
  onEditBlock: (block: Block) => void;
}) {
  if (viewMode === "list") {
    return (
      <div
        className="space-y-4 
                    2k:space-y-6
                    3k:space-y-8
                    4k:space-y-10"
      >
        {blocks.map((block, index) => (
          <BlockCard 
            key={block.block_id || `block-${index}`} 
            block={block} 
            viewMode="list" 
            onEditBlock={onEditBlock}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6
                  2k:grid-cols-4 2k:gap-8
                  3k:grid-cols-4 3k:gap-10
                  4k:grid-cols-4 4k:gap-12"
    >
      {blocks.map((block, index) => (
        <BlockCard 
          key={block.block_id || `block-${index}`} 
          block={block} 
          viewMode="grid" 
          onEditBlock={onEditBlock}
        />
      ))}
    </div>
  );
}