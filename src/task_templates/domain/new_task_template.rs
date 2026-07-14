use crate::task_templates::{
    TaskTemplateDetail, TaskTemplateDistance, TaskTemplateName, TaskTemplateWorkgroup,
};

pub struct NewTaskTemplate {
    pub name: TaskTemplateName,
    pub detail: TaskTemplateDetail,
    pub warning_distance_metres: TaskTemplateDistance,
    pub alarm_distance_metres: TaskTemplateDistance,
    pub workgroup: TaskTemplateWorkgroup,
}
