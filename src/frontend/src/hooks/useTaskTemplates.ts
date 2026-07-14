// hooks/useTaskTemplates.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { getTaskTemplates, TaskTemplate } from "@/services/taskTemplateService";

interface UseTaskTemplatesReturn {
  taskTemplates: TaskTemplate[] | undefined;
  isLoading: boolean;
  error: Error | null;
}

export function useTaskTemplates(): UseTaskTemplatesReturn {
  const {
    data: taskTemplates,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["task-templates"],
    queryFn: getTaskTemplates,
    staleTime: 30 * 60 * 1000, // 30 minutes (templates don't change often)
    gcTime: 60 * 60 * 1000, // 1 hour
  });

  return {
    taskTemplates,
    isLoading,
    error: error as Error | null,
  };
}