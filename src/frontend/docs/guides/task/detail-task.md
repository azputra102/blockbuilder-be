# View Task Details - Block Builder

This guide will show you how to view details of a task in a block within the Block Builder application.

## Overview

Viewing task details allows you to see all information about a specific task, including its name, description, position, warning and alarm distances, and any other relevant data.

## Prerequisites

- You must be logged in to Block Builder
- You have a block open
- The task you want to view exists

## Steps to View Task Details

### 1. Open the Block

Access the block containing the task:

1. **Log in to Block Builder** (see [Login Guide](../authentication/login.md))
2. **Navigate to the Dashboard**
3. **Click on the block** containing the task you want to view
4. **The block detail view will open**

### 2. Select the Task

Choose the task to view:

![Select Task](../../images/bb-detail-task/detail-task-step-1.png)

1. **Locate the task marker** in the block view
2. **Click on the task marker** to select it
3. **The task detail popup will appear** automatically

### 3. View Task Information

Review the task details:

![Task Details](../../images/bb-detail-task/detail-task-step-2.png)

The detail popup will show:
- **Task Name**: The name of the task
- **Task Details**: The detailed description
- **Position**: X, Y coordinates of the task location
- **Warning Distance**: Distance in meters for warning trigger
- **Alarm Distance**: Distance in meters for alarm trigger
- **Creation Date/Time**: When the task was created (if available)

### 4. Available Actions

From the detail popup, you can:
- **Edit the task** - Click "Edit" to modify task information (see [Update Task Guide](./update-task.md))
- **Delete the task** - Click "Delete" to remove the task (see [Delete Task Guide](./delete-task.md))
- **Close the popup** - Click outside the popup or press ESC to close

## Understanding Task Details

### Position Information

- **X Coordinate**: Horizontal position in the block
- **Y Coordinate**: Vertical position in the block
- **Position reference**: Based on the block coordinate system

### Distance Settings

- **Warning Distance**: Distance that triggers a warning when approached
- **Alarm Distance**: Distance that triggers an alarm when approached
- **Measurement**: Both distances are in meters
- **Relationship**: Alarm distance is typically less than warning distance

## Troubleshooting

### Detail Popup Not Appearing

If the detail popup doesn't appear:
- **Ensure you clicked the task marker** directly
- **Check if the task is visible** in the block view
- **Try clicking again** or refreshing the page
- **Verify you have view permissions** for tasks

### Cannot Select Task

If you cannot select a task:
- **Verify the task exists** and is visible in the block view
- **Check if tasks are clickable** in the current view mode
- **Try zooming in** for better accuracy when clicking
- **Ensure you're not in edit mode** for another element

## After Viewing Details

After viewing task details, you can:
- **Edit the task** if changes are needed
- **Delete the task** if it's no longer needed
- **Navigate to other tasks** to view their details
- **Create new tasks** nearby
- **Close the popup** and continue working on the block

