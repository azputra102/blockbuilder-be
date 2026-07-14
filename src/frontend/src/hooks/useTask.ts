"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getTasksByBlockId,
  getTaskById,
  createTask,
  updateTaskById,
  deleteTaskById,
  markTaskAsCompleted,
  updateTaskPosition
} from "@/services/taskService";
import { getCrews } from "@/services/crewService";
import { Task, CreateTaskPayload, UpdateTaskPayload } from "@/types/task";
import type { Crew } from "@/types/crew";

interface UseTasksReturn {
  // Query states
  tasks: Task[] | undefined;
  isLoadingTasks: boolean;
  taskError: Error | null;
  
  crews: Crew[] | undefined;
  isLoadingCrews: boolean;
  crewError: Error | null;

  // Mutation functions
  addTask: (
    block_id: string,
    payload: CreateTaskPayload
  ) => Promise<Task | null>;
  updateTask: (
    task_id: string,
    block_id: string,
    payload: UpdateTaskPayload
  ) => Promise<Task | null>;
  deleteTask: (block_id: string, task_id: string) => Promise<void>;
  markComplete: (
    block_id: string,
    task_id: string,
    crew_completed: string,
    is_complete?: boolean,
  ) => Promise<Task | null>;
  
  // Task detail query function
  getTaskDetail: (block_id: string, task_id: string) => Promise<Task | null>;

  updateTaskPosition: (
    block_id: string,
    task_id: string,
    position_x: number,
    position_y: number
  ) => Promise<Task | null>;

  // Loading states for mutations
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isMarking: boolean;
  isUpdatingPosition: boolean;
}

export function useTasks(blockId?: string): UseTasksReturn {
  const queryClient = useQueryClient();

  // Query for tasks list
  const {
    data: tasks,
    isLoading: isLoadingTasks,
    error: taskError,
  } = useQuery({
    queryKey: ["tasks", blockId],
    queryFn: () => getTasksByBlockId(blockId!),
    enabled: !!blockId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  // Query for crews list
  const {
    data: crews,
    isLoading: isLoadingCrews,
    error: crewError,
  } = useQuery({
    queryKey: ["crews"],
    queryFn: getCrews,
    staleTime: 30 * 60 * 1000, // 30 minutes (crews don't change often)
    gcTime: 60 * 60 * 1000, // 1 hour
  });

  // Create task mutation
  const createTaskMutation = useMutation({
    mutationFn: ({
      block_id,
      payload,
    }: {
      block_id: string;
      payload: CreateTaskPayload;
    }) => createTask(block_id, payload),
    onSuccess: (newTask, { block_id }) => {
      // Return promise untuk mencegah double invalidation
      return queryClient.invalidateQueries({ queryKey: ["tasks", block_id] });
    },
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: ({
      task_id,
      block_id,
      payload,
    }: {
      task_id: string;
      block_id: string;
      payload: UpdateTaskPayload;
    }) => updateTaskById(task_id, block_id, payload),
    onSuccess: (updatedTask, { block_id }) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", block_id] });
    },
    onError: (error) => {
      console.error("Failed to update task:", error);
    },
  });

  // Delete task mutation
  const deleteTaskMutation = useMutation({
    mutationFn: ({ block_id, task_id }: { block_id: string; task_id: string }) =>
      deleteTaskById(block_id, task_id),
    onSuccess: (_, { block_id, task_id }) => {
      // Remove task from cache
      queryClient.setQueryData(["tasks", block_id], (old: Task[]) =>
        old ? old.filter((task) => task.task_id !== task_id) : []
      );
      
      // Remove individual task cache
      queryClient.removeQueries({ queryKey: ["task", block_id, task_id] });
    },
    onError: (error) => {
      console.error("Failed to delete task:", error);
    },
  });

  // Mark as completed mutation
  const markCompleteMutation = useMutation({
    mutationFn: ({
      block_id,
      task_id,
      crew_completed,
      is_complete = true
    }: {
      block_id: string;
      task_id: string;
      crew_completed: string;
      is_complete?: boolean;
    }) => markTaskAsCompleted(block_id, task_id, crew_completed, is_complete),
    onSuccess: (updatedTask, { block_id }) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", block_id] });
    },
    onError: (error) => {
      console.error("Failed to mark task as complete:", error);
    },
  });

  const updatePositionMutation = useMutation({
    mutationFn: ({
      block_id,
      task_id,
      position_x,
      position_y,
    }: {
      block_id: string;
      task_id: string;
      position_x: number;
      position_y: number;
    }) => updateTaskPosition(block_id, task_id, position_x, position_y),
    onSuccess: (updatedTask, { block_id }) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", block_id] });
    },
    onError: (error) => {
      console.error("Failed to update task position:", error);
    },
  });

  // Function to get task detail (can be used for lazy loading)
  const getTaskDetail = async (
    block_id: string,
    task_id: string
  ): Promise<Task | null> => {
    try {
      const task = await queryClient.fetchQuery({
        queryKey: ["task", block_id, task_id],
        queryFn: () => getTaskById(block_id, task_id),
        staleTime: 5 * 60 * 1000,
      });
      return task;
    } catch (error) {
      console.error("Failed to fetch task detail:", error);
      return null;
    }
  };

  return {
    // Query states
    tasks,
    isLoadingTasks,
    taskError: taskError as Error | null,
    
    crews,
    isLoadingCrews,
    crewError: crewError as Error | null,

    // Mutation functions
    addTask: async (block_id, payload) => {
      try {
        return await createTaskMutation.mutateAsync({ block_id, payload });
      } catch (error) {
        return null;
      }
    },
    updateTask: async (task_id, block_id, payload) => {
      try {
        return await updateTaskMutation.mutateAsync({
          task_id,
          block_id,
          payload,
        });
      } catch (error) {
        return null;
      }
    },
    deleteTask: async (block_id, task_id) => {
      await deleteTaskMutation.mutateAsync({ block_id, task_id });
    },
    markComplete: async (block_id, task_id, crew_completed, is_complete = true) => {
      try {
        return await markCompleteMutation.mutateAsync({
          block_id,
          task_id,
          crew_completed,
          is_complete
        });
      } catch (error) {
        return null;
      }
    },
    
    updateTaskPosition: async (block_id, task_id, position_x, position_y) => {
      try {
        return await updatePositionMutation.mutateAsync({
          block_id,
          task_id,
          position_x,
          position_y,
        });
      } catch (error) {
        return null;
      }
    },

    getTaskDetail,

    // Loading states
    isCreating: createTaskMutation.isPending,
    isUpdating: updateTaskMutation.isPending,
    isDeleting: deleteTaskMutation.isPending,
    isMarking: markCompleteMutation.isPending,
    isUpdatingPosition: updatePositionMutation.isPending
  };
}