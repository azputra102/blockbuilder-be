# Task Warning Need Completed - Block Builder

This guide will show you how to handle task warnings when chainages approach task warning distance thresholds in the Block Builder application.

## Overview

Task warnings appear when a chainage is approaching a task within the warning distance. This alerts you that the task needs to be completed soon before the chainage reaches it. Warnings help ensure tasks are completed on time to avoid delays.

## Prerequisites

- You must be logged in to Block Builder
- You have a block open
- Tasks exist in the block with warning distances set
- Chainages are progressing toward tasks

## Steps to Handle Task Warning

### 1. Warning Appears

The warning popup appears automatically:

![Warning Popup](../../images/bb-task-warning-need-completed/task-warning-need-completed-step-1.png)

1. **When a chainage approaches** within the warning distance of a task
2. **A warning popup appears** on the screen
3. **The popup displays** task information and warning message
4. **The warning indicates** how close the chainage is to the task

### 2. Review Warning Details

Review the warning information:

![Warning Details](../../images/bb-task-warning-need-completed/task-warning-need-completed-step-2.png)

The warning shows:
- **Task Name**: Name of the task that needs completion
- **Warning Distance**: Distance threshold that triggered the warning
- **Current Distance**: How far the chainage is from the task
- **Urgency Message**: Alert that the task must be completed immediately

### 3. Complete the Task

Take action to complete the task:

1. **Click on the task** to open its detail popup
2. **Review task requirements** and details
3. **Complete the task** using the appropriate action
4. **Mark the task as completed** when finished

## Understanding Warnings

### Warning Distance

- **Predefined threshold** set when creating the task
- **Larger than alarm distance** (warning triggers before alarm)
- **Measured in meters** from the task location
- **Example**: If warning distance is 50m, warning appears when chainage is 50m or less from task

### Warning Indicators

Visual indicators include:
- **Orange/yellow popup** to distinguish from alarms (red)
- **Warning icon** (triangle/alert symbol)
- **Urgent message** about task completion requirement
- **Distance information** showing proximity

## Important Notes

### Timing

- **Warnings appear early** to give time to complete tasks
- **Multiple warnings** may appear for different tasks
- **Warnings persist** until task is completed or chainage passes

### Action Required

- **Complete the task** before chainage reaches it
- **Review task details** to understand requirements
- **Coordinate with team** if task requires multiple people

## Troubleshooting

### Warning Not Appearing

If warnings don't appear:
- **Check warning distance** is set correctly for tasks
- **Verify chainage is moving** toward tasks
- **Ensure task is not already completed**
- **Check system notifications** are enabled

### Warning Persists

If warning won't go away:
- **Complete the task** to dismiss the warning
- **Verify task completion** was saved successfully
- **Refresh the page** if warning appears stuck

## After Handling Warning

Once you handle the warning:
- **Complete the task** as soon as possible
- **Warning disappears** when task is completed
- **Alarm will not trigger** if task is completed before chainage reaches alarm distance
- **Work continues smoothly** without delays

