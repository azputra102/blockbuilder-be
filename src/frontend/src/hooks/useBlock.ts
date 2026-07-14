// hooks/useBlocks.ts
"use client";

import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getListBlock,
  createBlock,
  getBlockById,
  updateBlockById,
  deleteBlockById,
} from "@/services/blockService";
import { Block } from "@/types/block";

interface UseBlocksReturn {
  blocks: Block[] | null;
  isLoading: boolean;
  error: string | null;
  fetchBlocks: () => void;
  addBlock: (payload: {
    title: string;
    total_length_metres: number;
    image?: string; // Image URL string
  }) => Promise<Block | null>;
  getBlock: (id: string) => Promise<Block | null>;
  updateBlock: (
    id: string,
    payload: {
      title?: string;
      length?: number;
      chainage?: number;
      status?: string;
      image?: string;
      imageFile?: File | null;
    }
  ) => Promise<Block | null>;
  deleteBlock: (id: string) => Promise<boolean>;
}

export function useBlocks(): UseBlocksReturn {
  const queryClient = useQueryClient();

  // Fetch blocks with caching
  const {
    data: blocks,
    isLoading,
    error,
    refetch: fetchBlocks
  } = useQuery({
    queryKey: ['blocks'],
    queryFn: getListBlock,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  // Get single block function
  const getBlock = useCallback(async (id: string): Promise<Block | null> => {
    try {
      const cachedBlocks = queryClient.getQueryData(['blocks']) as Block[] | undefined;
      const cachedBlock = cachedBlocks?.find(block => block.block_id === id);
      
      if (cachedBlock) {
        return cachedBlock;
      }

      const block = await getBlockById(id);
      
      if (cachedBlocks) {
        queryClient.setQueryData(['blocks'], [...cachedBlocks, block]);
      }
      
      return block;
    } catch (error) {
      console.error('Failed to get block:', error);
      return null;
    }
  }, [queryClient]);

  // Create block mutation
  const addBlockMutation = useMutation({
    mutationFn: (payload: { title: string; total_length_metres: number; image?: string; }) => 
      createBlock(payload),
    onSuccess: (newBlock) => {
      queryClient.setQueryData(['blocks'], (old: any) => 
        old ? [...old, newBlock] : [newBlock]
      );
    },
  });

  // Update block mutation
  const updateBlockMutation = useMutation({
    mutationFn: ({ id, payload }: { 
      id: string; 
      payload: {
        title?: string;
        length?: number;
        chainage?: number;
        status?: string;
        image?: string;
        imageFile?: File | null;
      }
    }) => updateBlockById(id, payload),
    onSuccess: (updatedBlock) => {
      queryClient.setQueryData(['blocks'], (old: any) =>
        old ? old.map((b: Block) => (b.block_id === updatedBlock.block_id ? updatedBlock : b)) : [updatedBlock]
      );
    },
  });

  // Delete block mutation
  const deleteBlockMutation = useMutation({
    mutationFn: deleteBlockById,
    onSuccess: (_, deletedId) => {
      queryClient.setQueryData(['blocks'], (old: any) =>
        old ? old.filter((b: Block) => b.block_id !== deletedId) : null
      );
    },
  });

  return {
    blocks: blocks || null,
    isLoading,
    error: error?.message || null,
    fetchBlocks,
    getBlock,
    addBlock: async (payload) => {
      try {
        return await addBlockMutation.mutateAsync(payload);
      } catch (error) {
        return null;
      }
    },
    updateBlock: async (id, payload) => {
      try {
        return await updateBlockMutation.mutateAsync({ id, payload });
      } catch (error) {
        return null;
      }
    },
    deleteBlock: async (id) => {
      try {
        await deleteBlockMutation.mutateAsync(id);
        return true;
      } catch (error) {
        return false;
      }
    },
  };
}