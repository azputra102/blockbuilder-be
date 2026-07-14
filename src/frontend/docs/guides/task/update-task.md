# Update Task - Block Builder

This guide will show you how to update an existing task in a block within the Block Builder application.

## Overview

Updating a task allows you to modify its name, details, warning distance, alarm distance, or position. This is useful when correcting information or adjusting task parameters.

## Prerequisites

- You must be logged in to Block Builder
- You have a block open
- The task you want to update exists
- You have appropriate permissions to edit tasks

## Steps to Update a Task

### 1. Open the Block

Access the block containing the task:

1. **Log in to Block Builder** (see [Login Guide](../authentication/login.md))
2. **Navigate to the Dashboard**
3. **Click on the block** containing the task you want to update
4. **The block detail view will open**

### 2. Select the Task

Choose the task to update:

![Select Task](../../images/bb-update-task/update-task-step-1.png)

1. **Locate the task marker** you want to update in the block view
2. **Click on the task marker** to select it
3. **The task detail popup will appear**

### 3. Open Edit Mode

Access the edit functionality:

![Edit Button](../../images/bb-update-task/update-task-step-2.png)

1. **Click the "Edit" button** in the task detail popup
2. **The Edit Task dialog will open** with current task information

### 4. Update Task Information

Modify the task details:

![Update Form](../../images/bb-update-task/update-task-step-3.png)

1. **Update the Task Name** (if needed)
   - Modify the existing name or enter a new one
   - Example: "Safety Checkpoint (Updated)"

2. **Update Task Details** (if needed)
   - Modify the description or add more information
   - Ensure details are clear and comprehensive

3. **Update Warning Distance** (if needed)
   - Change the warning distance in meters
   - Ensure it's greater than the alarm distance
   - Example: Change from 50 to 60 meters

4. **Update Alarm Distance** (if needed)
   - Change the alarm distance in meters
   - Ensure it's less than the warning distance
   - Example: Change from 20 to 25 meters

5. **Update Position** (if needed)
   - Some systems allow repositioning via drag and drop
   - Or update X, Y coordinates directly
   - Verify the new position is correct

6. **Review your changes** before saving

### 5. Save Changes

Complete the update:

![Save Changes](../../images/bb-update-task/update-task-step-4.png)

1. **Click the "Save" or "Update" button** to save your changes
2. **Wait for confirmation** - the system will update the task
3. **Success notification** will appear
4. **The dialog will close automatically**
5. **The task will reflect** the updated information

### 6. Verify Updates

Confirm changes are applied:

![Updated Task](../../images/bb-update-task/update-task-step-5.png)

1. **Check the task marker** - it should show updated information
2. **View task details again** to verify all changes
3. **Confirm position changes** if position was updated
4. **Verify distance settings** are correct

### 7. Task Updated Successfully

Review the updated task:

![Task Updated](../../images/bb-update-task/update-task-step-6.png)

1. **Task information** reflects all updates
2. **Changes are visible** in the block view
3. **Updated settings** are active

### 8. Final Confirmation

Complete the update process:

![Final Confirmation](../../images/bb-update-task/update-task-step-7.png)

1. **All changes are saved** and applied
2. **Task functions** with new settings
3. **Update is complete** and verified

## Important Notes

### Distance Validation

- **Warning Distance > Alarm Distance**: Warning must be greater than alarm
- **Both distances** should be positive numbers
- **Units are in meters** - ensure correct values

### Position Updates

- **Position changes** may move the task marker
- **Ensure new position** is appropriate and within block boundaries
- **Verify coordinates** are correct before saving

## Troubleshooting

### Cannot Update Task

If you cannot update a task:
- **Verify your permissions** - you may not have edit access
- **Check if the task is locked** or protected
- **Ensure you clicked the correct task** - try selecting it again
- **Check for validation errors** in the form

### Changes Not Saved

If your changes aren't saved:
- **Check for validation errors** - ensure warning > alarm distance
- **Verify all required fields** are filled correctly
- **Check your connection** to the server
- **Try refreshing the page** and updating again

### Validation Errors

If you see validation messages:
- **Review distance values** - ensure warning > alarm
- **Check that all required fields** are filled
- **Verify numeric values** are valid numbers
- **Correct any errors** before saving

## After Updating a Task

Once a task is updated:
- **Changes are immediately reflected** in the block view
- **The task marker shows** updated information
- **Warning and alarm distances** are updated for monitoring
- **The task functions** with the new settings
- **You can verify changes** by viewing task details again

