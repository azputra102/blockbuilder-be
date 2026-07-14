"use client";

import { useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPillarsByBlockId,
  createPillar,
  getPillarById,
  updatePillarById,
  deletePillarById,
} from "@/services/pillarService";
import { Pillar, CreatePillarPayload, UpdatePillarPayload } from "@/types/pillar";

interface UsePillarsReturn {
  pillars: Pillar[] | null;
  maingatePillars: Pillar[] | null;
  tailgatePillars: Pillar[] | null;
  isLoading: boolean;
  error: string | null;
  fetchPillars: () => void;
  addPillar: (payload: CreatePillarPayload) => Promise<Pillar | null>;
  getPillar: (pillarId: string) => Promise<Pillar | null>;
  updatePillar: (
    pillarId: string,
    payload: UpdatePillarPayload
  ) => Promise<Pillar | null>;
  deletePillar: (pillarId: string) => Promise<boolean>;
}

export function usePillars(blockId: string): UsePillarsReturn {
  const queryClient = useQueryClient();

  // Fetch pillars with caching
  const {
    data: pillars,
    isLoading,
    error,
    refetch: fetchPillars
  } = useQuery({
    queryKey: ['pillars', blockId],
    queryFn: () => getPillarsByBlockId(blockId),
    enabled: !!blockId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  // Memisahkan data berdasarkan gateroad dan mengurutkan berdasarkan cut_through
  const { maingatePillars, tailgatePillars } = useMemo(() => {
    if (!pillars) {
      return { maingatePillars: null, tailgatePillars: null };
    }

    const maingateData = pillars
      .filter(pillar => pillar.gateroad === 'Maingate')
      .sort((a, b) => a.cut_through - b.cut_through);

    const tailgateData = pillars
      .filter(pillar => pillar.gateroad === 'Tailgate')
      .sort((a, b) => a.cut_through - b.cut_through);

    return { 
      maingatePillars: maingateData.length > 0 ? maingateData : null,
      tailgatePillars: tailgateData.length > 0 ? tailgateData : null
    };
  }, [pillars]);

  // Function to get next cut_through number for a specific gateroad
  const getNextCutThrough = useCallback((gateroad: "Maingate" | "Tailgate"): number => {
    if (!pillars) return 1;
    
    const sameLevelPillars = pillars.filter(pillar => pillar.gateroad === gateroad);
    
    if (sameLevelPillars.length === 0) return 1;
    
    const maxCutThrough = Math.max(...sameLevelPillars.map(pillar => pillar.cut_through));
    return maxCutThrough + 1;
  }, [pillars]);

  // Get single pillar function
  const getPillar = useCallback(async (pillarId: string): Promise<Pillar | null> => {
    try {
      const cachedPillars = queryClient.getQueryData(['pillars', blockId]) as Pillar[] | undefined;
      const cachedPillar = cachedPillars?.find(pillar => pillar.pillar_id === pillarId);
      
      if (cachedPillar) {
        return cachedPillar;
      }

      const pillar = await getPillarById(blockId, pillarId);
      
      if (cachedPillars) {
        queryClient.setQueryData(['pillars', blockId], [...cachedPillars, pillar]);
      }
      
      return pillar;
    } catch (error) {
      console.error('Failed to get pillar:', error);
      return null;
    }
  }, [queryClient, blockId]);

  // Create pillar mutation
  const addPillarMutation = useMutation({
    mutationFn: (payload: CreatePillarPayload) => {
      // Automatically assign cut_through based on existing pillars
      const cutThrough = getNextCutThrough(payload.gateroad);
      const payloadWithCutThrough = {
        ...payload,
        cut_through: cutThrough
      };
      
      return createPillar(blockId, payloadWithCutThrough);
    },
    onSuccess: (newPillar) => {
      queryClient.setQueryData(['pillars', blockId], (old: any) => 
        old ? [...old, newPillar] : [newPillar]
      );
    },
  });

  // Update pillar mutation
  const updatePillarMutation = useMutation({
    mutationFn: ({ pillarId, payload }: { 
      pillarId: string; 
      payload: UpdatePillarPayload;
    }) => updatePillarById(blockId, pillarId, payload),
    onSuccess: (updatedPillar) => {
      queryClient.setQueryData(['pillars', blockId], (old: any) =>
        old ? old.map((p: Pillar) => (p.pillar_id === updatedPillar.pillar_id ? updatedPillar : p)) : [updatedPillar]
      );
    },
  });

  // Delete pillar mutation
  const deletePillarMutation = useMutation({
    mutationFn: (pillarId: string) => deletePillarById(blockId, pillarId),
    onSuccess: (_, deletedId) => {
      queryClient.setQueryData(['pillars', blockId], (old: any) =>
        old ? old.filter((p: Pillar) => p.pillar_id !== deletedId) : null
      );
    },
  });

  return {
    pillars: pillars || null,
    maingatePillars,
    tailgatePillars,
    isLoading,
    error: error?.message || null,
    fetchPillars,
    getPillar,
    addPillar: async (payload) => {
      try {
        return await addPillarMutation.mutateAsync(payload);
      } catch (error) {
        return null;
      }
    },
    updatePillar: async (pillarId, payload) => {
      try {
        return await updatePillarMutation.mutateAsync({ pillarId, payload });
      } catch (error) {
        console.error('Failed to update pillar:', error);
        return null;
      }
    },
    deletePillar: async (pillarId) => {
      try {
        await deletePillarMutation.mutateAsync(pillarId);
        return true;
      } catch (error) {
        console.error('Failed to delete pillar:', error);
        return false;
      }
    },
  };
}