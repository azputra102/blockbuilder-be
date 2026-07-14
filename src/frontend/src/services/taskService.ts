import { Task, CreateTaskPayload, UpdateTaskPayload } from "@/types/task";
import { Tasks } from "@functionallogix/blockbuilder-sdk";
import { getSDKOptions, extractResponseData } from "@/lib/sdk-helpers";

const transformTask = (apiTask: any): Task => {
  if (!apiTask || typeof apiTask !== 'object') {
    throw new Error('Invalid task data');
  }
  
  const taskId = apiTask.task_id || apiTask.id;
  
  return {
    task_id: String(taskId || ''),
    created_at: apiTask.created_at,
    updated_at: apiTask.updated_at,
    name: apiTask.name || '',
    detail: apiTask.detail || '',
    warning_distance: apiTask.warning_distance_metres ?? apiTask.warning_distance ?? 0,
    alarm_distance: apiTask.alarm_distance_metres ?? apiTask.alarm_distance ?? 0,
    is_complete: apiTask.is_complete ?? false,
    position_x: apiTask.position_x_metres ?? apiTask.position_x ?? 0,
    position_y: apiTask.position_y_metres ?? apiTask.position_y ?? 0,
    image: apiTask.image_path ?? apiTask.image ?? '',
    crew_completed: apiTask.crew_id || apiTask.crew_completed || null,
    crew_completed_name: apiTask.crew_completed_name || '',
    crew_completed_colour: apiTask.crew_completed_colour || '',
    block_id: apiTask.block_id || '',
  };
};

export const getTasksByBlockId = async (block_id: string): Promise<Task[]> => {
  const response = await Tasks.getAllTasksInBlock({
    ...getSDKOptions(),
    path: { blockId: block_id },
  });
  
  const tasks = extractResponseData<Task[]>(response, 200) || [];
  
  if (!Array.isArray(tasks)) {
    return [];
  }
  
  return tasks.map(transformTask);
};

export const getTaskById = async (
  block_id: string,
  task_id: string
): Promise<Task> => {
  const tasks = await getTasksByBlockId(block_id);
  const task = tasks.find(t => t.task_id === task_id);
  if (!task) {
    throw new Error('Task not found');
  }
  return task;
};

export const createTask = async (
  block_id: string,
  payload: CreateTaskPayload
): Promise<Task> => {
  const response = await Tasks.createTask({
    ...getSDKOptions(),
    path: { blockId: block_id },
    body: {
      name: payload.name,
      detail: payload.detail,
      warning_distance_metres: payload.warning_distance,
      alarm_distance_metres: payload.alarm_distance,
      position_x_metres: payload.position_x,
      position_y_metres: payload.position_y,
    } as any, 
  });
  
  const responseData = extractResponseData<any>(response, 201);
  const task = responseData;
  if (!task) {
    throw new Error('No task data in response');
  }
  return transformTask(task);
};

export const updateTaskById = async (
  task_id: string,
  block_id: string,
  payload: UpdateTaskPayload & {
    position_x?: number;
    position_y?: number;
    image?: string;
    crew_id?: string;
    is_complete?: boolean;
  }
): Promise<Task> => {
  const taskData: any = {};
  
  if (payload.name !== undefined) taskData.name = payload.name;
  if (payload.detail !== undefined) taskData.detail = payload.detail;
  if (payload.warning_distance !== undefined) taskData.warning_distance_metres = payload.warning_distance;
  if (payload.alarm_distance !== undefined) taskData.alarm_distance_metres = payload.alarm_distance;
  if (payload.position_x !== undefined) taskData.position_x_metres = payload.position_x;
  if (payload.position_y !== undefined) taskData.position_y_metres = payload.position_y;
  if (payload.crew_id !== undefined) taskData.crew_completed = payload.crew_id;
  if (payload.is_complete !== undefined) taskData.is_complete = payload.is_complete;
  
  await Tasks.updateTaskInBlock({
    ...getSDKOptions(),
    path: { blockId: block_id, taskId: task_id },
    body: taskData as any, 
  });
  
  return getTaskById(block_id, task_id);
};

export const deleteTaskById = async (
  block_id: string,
  task_id: string
): Promise<void> => {
  await Tasks.deleteTaskInBlock({
    ...getSDKOptions(),
    path: { blockId: block_id, taskId: task_id },
  });
};

export const markTaskAsCompleted = async (
  block_id: string,
  task_id: string,
  crew_completed: string,
  is_complete: boolean = true
): Promise<Task> => {
  await Tasks.updateTaskInBlock({
    ...getSDKOptions(),
    path: { blockId: block_id, taskId: task_id },
    body: {
      is_complete,
      crew_completed: crew_completed,
    } as any, 
  });
  
  return getTaskById(block_id, task_id);
};

export const updateTaskPosition = async (
  block_id: string,
  task_id: string,
  position_x: number,
  position_y: number
): Promise<Task> => {
  await Tasks.updateTaskInBlock({
    ...getSDKOptions(),
    path: { blockId: block_id, taskId: task_id },
    body: {
      position_x_metres: Math.round(position_x),
      position_y_metres: Math.round(position_y),
    } as any, 
  });
  
  return getTaskById(block_id, task_id);
};