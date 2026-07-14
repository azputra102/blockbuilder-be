# Create Task - Block Builder

This guide will show you how to create a new task in a block within the Block Builder application.

## Overview

Tasks represent work items or checkpoints within a block. Tasks have a position (x, y coordinates), warning and alarm distances, and can be associated with specific locations in the block for tracking and monitoring purposes.

## Prerequisites

- You must be logged in to Block Builder
- You have a block open
- You know the task name, details, and position

## Steps to Create a Task

### 1. Open a Block

Access the block where you want to create a task:

![Block View](../../images/bb-create-task/create-task-step-1.png)

1. **Log in to Block Builder** (see [Login Guide](../authentication/login.md))
2. **Navigate to the Dashboard**
3. **Click on a block** to open it
4. **The block detail view will open**

### 2. Click to Create Task

Initiate task creation:

![Click Position](../../images/bb-create-task/create-task-step-2.png)

1. **Click on the block view** at the location where you want to place the task
2. **A task creation popup will appear** at the clicked position
3. **Choose "Create New Task"** from the options (if a template selection appears)

### 3. Fill in Task Information

Enter the task details:

![Fill Task Details](../../images/bb-create-task/create-task-step-3.png)

1. **Enter the Task Name**
   - Type a descriptive name for the task
   - Example: "Safety Checkpoint", "Inspection Point", "Work Zone"

2. **Enter Task Details**
   - Provide a detailed description of the task
   - Include any relevant information or instructions
   - Example: "Check structural integrity and mark any issues"

3. **Set Warning Distance**
   - Enter the warning distance in meters
   - This distance triggers a warning when approaching the task
   - Example: 50 (meters)

4. **Set Alarm Distance**
   - Enter the alarm distance in meters
   - This distance triggers an alarm when approaching the task
   - Should be less than warning distance
   - Example: 20 (meters)

5. **Verify the Position**
   - The position (X, Y coordinates) is automatically set based on where you clicked
   - Confirm the position is correct

6. **Review all entries** before submitting

### 4. Create the Task

Submit the form:

![Task Created](../../images/bb-create-task/create-task-step-4.png)

1. **Click the "Create" button** to create the task
2. **Wait for confirmation** - the system will save your task
3. **Success notification** will appear with creation timestamp
4. **The popup will close automatically**
5. **The task marker will appear** at the selected position in the block view

### 5. Verify Task Creation

Confirm the task is visible:

![Task Visible](../../images/bb-create-task/create-task-step-5.png)

1. **Check the block view** - the task should be visible as a marker
2. **Verify the task position** matches your intended location
3. **Confirm the task appears** in any task lists or panels

## Task Details

### Required Fields

- **Name**: A descriptive name for the task
- **Detail**: Detailed description of the task
- **Warning Distance**: Distance in meters for warning trigger
- **Alarm Distance**: Distance in meters for alarm trigger
- **Position**: X, Y coordinates (automatically set from click)

### Distance Guidelines

- **Warning Distance**: Typically larger, alerts when approaching
- **Alarm Distance**: Typically smaller, alerts when very close
- **Alarm Distance < Warning Distance**: Alarm should be closer than warning

## After Creating a Task

Once a task is created:
- **The task appears** in the block view at the specified position
- **You can click the task** to view details (see [Detail Task Guide](./detail-task.md))
- **You can update or delete** the task later if needed
- **The task will trigger warnings/alarms** based on the set distances

## Next Steps

After creating your task, you may want to:
- [View Task Details](./detail-task.md) to verify information
- [Update Task Information](./update-task.md) if changes are needed
- [Create Task from Template](./create-task-from-template.md) for faster creation
- Create additional tasks at other locations

