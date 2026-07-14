import { CreateTaskTemplatePayload, UpdateTaskTemplatePayload } from "@/types/taskTemplate";
import { TaskTemplates } from "@functionallogix/blockbuilder-sdk";
import { getSDKOptions, extractResponseData } from "@/lib/sdk-helpers";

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

const transformTaskTemplate = (apiTemplate: any): TaskTemplate => {
  if (!apiTemplate || typeof apiTemplate !== 'object') {
    throw new Error('Invalid task template data');
  }
  
  const templateId = apiTemplate.task_template_id || apiTemplate.id;
  
  return {
    task_template_id: String(templateId || ''),
    name: apiTemplate.name || '',
    detail: apiTemplate.detail || '',
    warning_distance: apiTemplate.warning_distance_metres ?? apiTemplate.warning_distance ?? 0,
    alarm_distance: apiTemplate.alarm_distance_metres ?? apiTemplate.alarm_distance ?? 0,
    workgroup: apiTemplate.workgroup || '',
    image: apiTemplate.image_path ?? apiTemplate.image ?? '',
    created_at: apiTemplate.created_at,
    updated_at: apiTemplate.updated_at,
  };
};

export const getTaskTemplates = async (): Promise<TaskTemplate[]> => {
  const response = await TaskTemplates.getAllTaskTemplates(getSDKOptions());
  const templates = extractResponseData<TaskTemplate[]>(response, 200) || [];
  
  if (!Array.isArray(templates)) {
    return [];
  }
  
  return templates.map(transformTaskTemplate);
};

export const getTaskTemplateById = async (id: string): Promise<TaskTemplate> => {
  const response = await TaskTemplates.getTaskTemplateById({
    ...getSDKOptions(),
    path: { taskTemplateId: id },
  });
  
  const responseData = extractResponseData<any>(response, 200);
  // Backend returns {task_template: {...}}, so we need to extract from wrapper
  const template = responseData?.task_template || responseData;
  if (!template) {
    throw new Error('No task template data in response');
  }
  return transformTaskTemplate(template);
}

export const createTaskTemplate = async (
  payload: CreateTaskTemplatePayload
): Promise<void> => {
  const body: any = {
    name: payload.name,
    detail: payload.detail,
    workgroup: payload.workgroup,
    warning_distance_metres: payload.warning_distance_metres,
    alarm_distance_metres: payload.alarm_distance_metres,
  };
  
  await TaskTemplates.createTaskTemplate({
    ...getSDKOptions(),
    body: body as any, 
  });
  
}

export const updateTaskTemplateById = async (
  taskTemplateId: string,
  payload: UpdateTaskTemplatePayload
): Promise<TaskTemplate> => {
  const existing = await getTaskTemplateById(taskTemplateId);
  
  const body: any = {
    name: payload.name !== undefined ? payload.name : existing.name,
    detail: payload.detail !== undefined ? payload.detail : existing.detail,
    warning_distance_metres: payload.warning_distance_metres !== undefined 
      ? payload.warning_distance_metres 
      : existing.warning_distance,
    alarm_distance_metres: payload.alarm_distance_metres !== undefined 
      ? payload.alarm_distance_metres 
      : existing.alarm_distance,
    workgroup: existing.workgroup, 
  };
  
  await TaskTemplates.updateTaskTemplateById({
    ...getSDKOptions(),
    path: { taskTemplateId },
    body: body as any, 
  });
  
  return getTaskTemplateById(taskTemplateId);
}

export const deleteTaskTemplateById = async (taskTemplateId: string): Promise<void> => {
  await TaskTemplates.deleteTaskTemplate({
    ...getSDKOptions(),
    path: { taskTemplateId },
  });
}