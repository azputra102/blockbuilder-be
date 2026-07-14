// src/types/task.ts

export type Task = {
  task_id: string;
  block_id: string;
  name: string;
  detail: string;
  warning_distance: number;
  alarm_distance: number;
  position_x: number;
  position_y: number;
  is_complete: boolean;
  crew_completed: string | null;
  crew_completed_name: string;
  crew_completed_colour: string;
  image: string;
  created_at: string;
  updated_at: string;
};

export type CreateTaskPayload = {
  name: string;
  detail: string;
  warning_distance: number;
  alarm_distance: number;
  position_x: number;
  position_y: number;
};

export type UpdateTaskPayload = {
  name: string;
  detail: string;
  warning_distance: number;
  alarm_distance: number;
};

export interface PositionedTask {
  x: number;
  y: number;
  task: Task;
}

export interface TaskTemplate {
  task_template_id: string;
  name: string;
  detail: string;
  warning_distance: number;
  alarm_distance: number;
  workgroup: string;
  image: string;
  created_at: string;
  updated_at: string;
}