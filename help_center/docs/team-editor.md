# Team Editor

The **Team Editor** allows you to create, view, and customize team profiles, assign drivers, upload team logos, and manage team rosters.

## Overview

The Team Editor integrates team selection and editing into a unified interface:

- **Team Selector**: Located at the top header next to the page title, this dropdown lists all existing teams and allows you to quickly switch between teams.
- **Read-Only Mode**: By default, opening the editor displays team details and assigned driver rosters in read-only mode. Form fields, logo selection, and driver assignment actions are locked to prevent accidental modifications.
- **Edit Mode**: Clicking the **Edit** (pencil) icon on the toolbar unlocks the form inputs and driver assignment controls for editing. While in Edit Mode, the team selector dropdown is locked to prevent accidental navigation away from unsaved edits.
- **Continuous Auto-Save**: As you make changes (editing the team name, selecting a logo, or reordering/assigning drivers), your edits are automatically saved to the server in the background without dropping out of Edit Mode.
- **Exiting Edit Mode**: Clicking the **Done Editing** (checkmark) icon validates your changes, ensures all edits are persisted, and returns the editor to Read-Only Mode.
- **Discarding Changes**: If you attempt to leave the editor with unsaved or invalid changes, the unsaved changes dialog prompts you to confirm. Discarding changes reverts all edits back to the last-saved version and restores Read-Only Mode.

### Finding your way {: #section-menu }

The Team Editor works like the [Race Editor](race-editor.md): the team name, the saved teams and a section menu sit in the left column, and the settings are cards on the right, in the **Team** group: **Profile**, **Labels**, and **Members**.

Each card shows a one-line summary in its header; click the header to fold the card open or closed. Click a section in the menu to open it and scroll to it.

The **Saved Teams** list under the team name shows all your teams. Click a team to open it; if you have unsaved changes, you are asked first. With more than six teams a filter box appears, and the list folds away to one line like the section menu.

Use the **«** button at the top of the left column to fold it into a slim rail and give the cards the full width; **»** brings it back. Every editor with a section menu remembers this choice.

## Toolbar Actions

The top toolbar provides the following actions:

- **Back**: Returns to the previous view or Race Day Setup.
- **Add Team (+)**: Creates a new team template and enters Edit Mode.
- **Duplicate Team**: Duplicates the currently selected team into a new team with a unique name.
- **Edit / Done Editing**: Toggles between Read-Only Mode and Edit Mode (keyboard shortcut: Cmd/Ctrl+E). When exiting Edit Mode, changes are validated and persisted.
- **Delete Team**: Deletes the selected team after confirmation.
- **Undo / Redo**: Reverts or reapplies recent edits made during your editing session.
- **Help (?)**: Opens the interactive guided tour highlighting each section of the editor.

## Team Profile {: #team-profile }

The team name sits at the top of the left column; the **Profile** card holds the team image, and the **Labels** card holds the team labels:

- **Team Name**: The unique name of the team displayed on race standings, leaderboards, and race day boards.
- **Team Image / Avatar**: Choose a preset icon or upload a custom logo to represent the team.
- **Team Labels**: Assign color-coded labels (similar to GitHub issue labels) to organize teams into custom sets or categories (such as "GT3", "Pro", or "Amateur"). Teams can belong to any number of labels. In Edit Mode, click **Manage Labels** to create, edit, recolor, delete, or assign labels. On the Race Day Setup screen, you can filter available teams by label to quickly populate team race rosters.

## Team Members & Lineup {: #team-members }

The top of the **Members** card shows the drivers currently assigned to this team:

- **Roster Management**: In Edit Mode, you can drag and drop drivers using the handle (`☰`) to reorder the team lineup, or click the delete button (<span class="material-icons">delete</span>) to remove a driver from the roster.
- **Round-Robin Rotation**: When a team participates in a race, assigned drivers are automatically rotated through the team's heat assignments in round-robin order based on this roster sequence.
- **Mid-Heat Driver Swaps**: Depending on the race's team configuration, team drivers can also be swapped out mid-heat—either during a pit stop or at any point on the track.
- **Driver Labels**: Each driver displays their assigned driver labels as badges next to their name to help you verify driver qualifications and skill tiers.

## Available Drivers {: #available-drivers }

Below them, the **Members** card lists all registered drivers who are not currently assigned to this team:

- **Adding Drivers**: In Edit Mode, click on any driver card or the add button (<span class="material-icons">add</span>) to immediately add them to the team roster.
- **Multiple Team Membership**: A driver can be a member of more than one team in your database.
- **Race Entry Conflict Prevention**: Although a driver may belong to multiple teams, no single driver can participate in the same race more than once—either as a member of two different competing teams or by racing both individually and on a team.
