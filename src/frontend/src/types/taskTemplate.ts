export type TaskTemplate = {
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

export type CreateTaskTemplatePayload = {
  name: string;
  detail: string;
  warning_distance_metres: number;
  alarm_distance_metres: number;
  workgroup: string;
}

export type UpdateTaskTemplatePayload = {
  name?: string;
  detail?: string;
  warning_distance_metres?: number;
  alarm_distance_metres?: number;
}
