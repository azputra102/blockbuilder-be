# Update Task Template - Block Builder

This guide will show you how to update an existing task template in the Block Builder application.

## Overview

Updating a task template allows you to modify its name, details, warning distance, or alarm distance. Note that changes to a template will typically not affect tasks already created from that template, but will apply to new tasks created from the updated template.

## Prerequisites

- You must be logged in to Block Builder
- The task template you want to update exists
- You have appropriate permissions to manage task templates

## Steps to Update a Task Template

### 1. Navigate to Task Templates

Access the task template management:

1. **Log in to Block Builder** (see [Login Guide](../authentication/login.md))
2. **Navigate to the Dashboard**
3. **Click "Crews & Task Template"** from the navigation menu
4. **Navigate to the Task Templates section**
5. **Locate the template** you want to update

### 2. Open Edit Template Option

Access the edit functionality:

1. **Find the template** you want to update in the templates list
2. **Click the edit icon** (pencil/edit icon) on the template card or row
3. **The Edit Task Template modal will open** with current template information

### 3. Update Template Information

Modify the template details:

![Templates Page](../../images/bb-update-template/update-template-step-1.png)

1. **Update the Template Name** (if needed)
   - Modify the existing name or enter a new one
   - Example: "Safety Checkpoint (Updated)"

2. **Update Template Details** (if needed)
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

5. **Review your changes** before saving

### 4. Save Changes

Complete the update:

![Save Changes](../../images/bb-update-template/update-template-step-2.png)

1. **Click the "Save" or "Update" button** to save your changes
2. **Wait for confirmation** - the system will update the template

![Update Complete](../../images/bb-update-template/update-template-step-3.png)

3. **Success notification** will appear
4. **The modal will close automatically**

![Template Updated](../../images/bb-update-template/update-template-step-4.png)

5. **The updated template** will reflect the changes in the templates list

### 5. Verify Update

Confirm the template is updated:

![Verify Update](../../images/bb-update-template/update-template-step-5.png)

1. **Check the templates list** - the template should show updated information
2. **Verify all changes** are reflected correctly
3. **Confirm the template** is ready for use

## Important Notes

### Impact on Existing Tasks

- **Existing tasks created from the template** typically retain their original settings
- **Changes apply to new tasks** created from the updated template
- **Verify the impact** on future task creation before updating

### Distance Validation

- **Warning Distance > Alarm Distance**: Warning must be greater than alarm
- **Both distances** should be positive numbers
- **Units are in meters** - ensure correct values

## Troubleshooting

### Cannot Update Template

If you cannot update a template:
- **Verify your permissions** - you may not have edit access
- **Check if the template is locked** or protected
- **Ensure you selected the correct template** - try selecting it again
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

## After Updating a Template

Once a template is updated:
- **Changes are immediately reflected** in the templates list
- **New tasks created from the template** will use the updated settings
- **Existing tasks** typically remain unchanged
- **The template information** is updated throughout the system

