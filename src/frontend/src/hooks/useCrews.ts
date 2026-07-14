import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCrews, createCrew, updateCrew, deleteCrew, getCrewById } from "@/services/crewService";
import { CreateCrewPayload, UpdateCrewPayload } from "@/types/crew";

export const useCrews = () => {
  return useQuery({
    queryKey: ["crews"],
    queryFn: () => getCrews(),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useCrewById = (id: string) => {
  return useQuery({
    queryKey: ["crew", id],
    queryFn: () => getCrewById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useCreateCrew = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: CreateCrewPayload) => createCrew(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crews"] });
    },
  });
};

export const useUpdateCrew = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ crewId, payload }: { crewId: string; payload: UpdateCrewPayload }) =>
      updateCrew(crewId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crews"] });
    },
  });
};

export const useDeleteCrew = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (crewId: string) => deleteCrew(crewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crews"] });
    },
  });
};