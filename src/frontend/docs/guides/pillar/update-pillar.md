# Update Pillar - Block Builder

This guide will show you how to update an existing pillar in a block within the Block Builder application.

## Overview

Updating a pillar allows you to modify its position or gateroad assignment. This is useful when you need to correct placement or adjust pillar locations.

## Prerequisites

- You must be logged in to Block Builder
- You have a block open
- The pillar you want to update exists and is not locked
- You have appropriate permissions to edit pillars

## Steps to Update a Pillar

### 1. Open the Block

Access the block containing the pillar:

1. **Log in to Block Builder** (see [Login Guide](../authentication/login.md))
2. **Navigate to the Dashboard**
3. **Click on the block** containing the pillar you want to update
4. **The block detail view will open**

### 2. Select the Pillar

Choose the pillar to update:

![Select Pillar](../../images/bb-update-pillar/update-pillar-step-1.png)

1. **Locate the pillar** you want to update in the block view
2. **Click on the pillar** to select it
3. **An edit dialog or popup will appear** with the current pillar information

### 3. Update Pillar Information

Modify the pillar details:

![Update Pillar Form](../../images/bb-update-pillar/update-pillar-step-2.png)

1. **Update the Position** (if needed)
   - Modify the position value in meters
   - Or click a new position on the block view
   - Ensure the new position is within the block boundaries

2. **Update the Gateroad** (if needed)
   - Select a different gateroad from the dropdown
   - Choose the correct gateroad for the new position

3. **Review your changes** before saving

### 4. Save Changes

Complete the update:

![Save Changes](../../images/bb-update-pillar/update-pillar-step-3.png)

1. **Click the "Save" or "Update" button** to save your changes
2. **Wait for confirmation** - the system will update the pillar
3. **Success notification** will appear
4. **The dialog will close automatically**

### 5. Pillar Updated

Verify the pillar is updated:

![Pillar Updated](../../images/bb-update-pillar/update-pillar-step-4.png)

5. **The pillar will move** to the new position in the block view
6. **Changes are visible** immediately in the block view
7. **Pillar position** reflects the update

## Important Notes

### Locked Pillars

- **Locked pillars cannot be updated** until they are unlocked
- **Check if the pillar is locked** before attempting to update
- **Unlock the pillar first** if you need to make changes (see [Lock Pillar Guide](./lock-pillar.md))

### Position Changes

- **Changing position** moves the pillar along the block length
- **Ensure the new position** is appropriate and doesn't conflict with other elements
- **Verify the position** is within the block boundaries

### Gateroad Changes

- **Changing gateroad** moves the pillar to a different level/section
- **Ensure the new gateroad** is correct for the pillar's purpose
- **Check for conflicts** with other pillars or elements

## Troubleshooting

### Cannot Update Pillar

If you cannot update a pillar:
- **Check if the pillar is locked** - unlock it first if needed
- **Verify your permissions** - you may not have edit access
- **Ensure you clicked the correct pillar** - try selecting it again
- **Check for validation errors** in the form

### Changes Not Saved

If your changes aren't saved:
- **Check for validation errors** in the form
- **Verify the new position** is valid and within block boundaries
- **Ensure the gateroad** selection is valid
- **Check your connection** to the server

## After Updating a Pillar

Once a pillar is updated:
- **Changes are immediately reflected** in the block view
- **The pillar appears at the new position** on the selected gateroad
- **The pillar information is updated** throughout the system
- **You can verify the changes** by viewing pillar details

