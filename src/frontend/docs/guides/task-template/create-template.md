# Create Task Template - Block Builder

This guide will show you how to create a new task template in the Block Builder application.

## Overview

Task templates allow you to create reusable task configurations with predefined names, details, warning distances, and alarm distances. Templates speed up task creation by providing standard configurations.

## Prerequisites

- You must be logged in to Block Builder
- You have appropriate permissions to manage task templates
- You know the template configuration you want to create

## Steps to Create a Task Template

### 1. Navigate to Task Templates

Access the task template management:

![Templates Page](../../images/bb-create-template/create-template-step-1.png)

1. **Log in to Block Builder** (see [Login Guide](../authentication/login.md))
2. **Navigate to the Dashboard**
3. **Click "Crews & Task Template"** from the navigation menu
4. **Navigate to the Task Templates section** or tab
5. **You will see the task templates list**

### 2. Open Create Template Modal

Initiate template creation:

![Create Modal](../../images/bb-create-template/create-template-step-2.png)

1. **Click the "Create" or "Add Template" button**
2. **The Create Task Template modal will open**

### 3. Fill in Template Information

Enter the template details:

![Fill Template Details](../../images/bb-create-template/create-template-step-3.png)

1. **Enter the Template Name**
   - Type a descriptive name for the template
   - Example: "Safety Checkpoint", "Inspection Point", "Standard Work Zone"

2. **Enter Template Details**
   - Provide a detailed description for tasks created from this template
   - Include any standard instructions or information
   - Example: "Standard safety checkpoint requiring structural integrity check"

3. **Set Warning Distance**
   - Enter the warning distance in meters
   - This will be used for all tasks created from this template
   - Example: 50 (meters)

4. **Set Alarm Distance**
   - Enter the alarm distance in meters
   - Should be less than warning distance
   - This will be used for all tasks created from this template
   - Example: 20 (meters)

5. **Review your entries** before submitting

### 4. Create the Template

Submit the form:

![Template Created](../../images/bb-create-template/create-template-step-4.png)

1. **Click the "Create" or "Save" button** to create the template
2. **Wait for confirmation** - the system will save your template
3. **Success notification** will appear
4. **The modal will close automatically** upon success
5. **Your new template will appear** in the templates list

### 5. Verify Template Creation

Confirm the template is created:

![Template List](../../images/bb-create-template/create-template-step-5.png)

1. **Check the templates list** - the new template should appear
2. **Verify the template name** is correct
3. **Confirm the template** is available for use when creating tasks

## Template Details

### Required Fields

- **Name**: A descriptive name for the template
- **Details**: Standard description for tasks using this template
- **Warning Distance**: Standard warning distance in meters
- **Alarm Distance**: Standard alarm distance in meters

### Distance Guidelines

- **Warning Distance**: Typically larger, alerts when approaching
- **Alarm Distance**: Typically smaller, alerts when very close
- **Alarm Distance < Warning Distance**: Alarm should be closer than warning
- **Both should be positive numbers** in meters

## After Creating a Template

Once a template is created:
- **The template appears** in the templates list
- **You can use it** when creating tasks from templates (see [Create Task from Template Guide](../task/create-task-from-template.md))
- **Tasks created from the template** will inherit all template settings
- **You can edit or delete** the template later if needed

## Benefits of Templates

### Efficiency

- **Quick task creation** - no need to re-enter standard information
- **Consistent configuration** - ensures all similar tasks have same settings
- **Time savings** - especially when creating many similar tasks

### Standardization

- **Uniform task types** across blocks
- **Consistent warning/alarm distances** for similar tasks
- **Standardized naming** and descriptions
- **Quality assurance** through pre-validated configurations

## Next Steps

After creating your template, you may want to:
- [Create Tasks from Template](../task/create-task-from-template.md) using your new template
- [Update Template Information](./update-template.md) if changes are needed
- Create additional templates for different task types
- [Delete Templates](./delete-template.md) if they're no longer needed

