# Database Manager

The **Database Manager** enables organizing, backing up, restoring, and switching between isolated SQLite databases in Race Coordinator 2. Each database maintains an independent collection of drivers, teams, tracks, races, events, seasons, custom UI layouts, and multimedia assets.

---

## Overview {: #overview }

The Database Manager screen is organized like the editors:

1. **Left column**: The name of the selected database, the **Saved Databases** list and a section menu. The list shows all database files stored in your local application directory, with the active one tagged **Active**. Click a database to show its details on the right. With more than six databases a filter box appears, and the list folds away to one line like the section menu.
2. **Cards (right side)**: The selected database as cards in the **Database** group: **Status** (whether it is in use, and the switch control), **Contents** (counts of drivers, teams and more) and **Storage** (race records, saved races and file size). Each card shows a one-line summary in its header; click the header to fold it open or closed.
3. **Manager Toolbar (Top Header)**: Provides actions to create, import, export, duplicate, reset, or delete databases.

Use the **«** button at the top of the left column to fold it into a slim rail; **»** brings it back.

---

## Database Statistics {: #database-statistics }

When a database is selected from the list, the **Contents** and **Storage** cards display real-time statistics and disk space utilization:

| Metric | Description |
| :--- | :--- |
| **Drivers** | Total number of configured driver profiles. |
| **Teams** | Total number of racing teams. |
| **Slot Cars** | Total number of slot cars. |
| **Tracks** | Total number of track configurations and hardware setups. |
| **Races** | Total number of configured race formats and heat rotations. |
| **Events** | Total number of multi-round events. |
| **Seasons** | Total number of season championships and scoring setups. |
| **Assets** | Total number of images, audio clips, image sets, audio sets, and rotations. |
| **Race Records** | Number of completed race result records and their disk storage size (in MB). |
| **Saved Races** | Number of in-progress or paused saved race sessions and their storage size (in MB). |
| **Total Size** | The physical size of the SQLite database file on disk (in MB). |

---

## Switching Databases {: #switching-databases }

Race Coordinator 2 operates on one active database at a time. The status of the selected database is shown in the **Status** card:

- <span class="material-icons" style="color: #4ade80; vertical-align: middle;">check_circle</span> **Active**: The database currently in use by the system for live timing, race operations, and data storage.
- <span class="material-icons" style="color: #94a3b8; vertical-align: middle;">check_circle_outline</span> **Use Database**: Shown for a database that is not currently active.

### How to Switch

1. Click any inactive database in the **Saved Databases** list.
2. In the **Status** card, click **Use Database**.
3. Confirm the switch in the confirmation dialog.

> [!WARNING]
> Switching databases immediately resets the active race session state and reloads all cached assets, drivers, and track configurations from the newly activated database.

---

## Creating a Database {: #creating-a-database }

To create a brand-new database:

1. Click the **Add** (<span class="material-icons" style="vertical-align: middle;">add</span>) button on the top toolbar.
2. Enter a unique name for the new database in the modal dialog.
3. Click **OK**. Race Coordinator 2 creates a fresh SQLite database initialized with standard schema and default assets.

---

## Copying a Database {: #copying-a-database }

To clone an existing database:

1. Select the database you wish to copy from the **Saved Databases** list.
2. Click the **Copy** (<span class="material-icons" style="vertical-align: middle;">content_copy</span>) button on the toolbar.
3. Enter a unique name for the duplicate.
4. Click **OK**. All drivers, tracks, races, seasons, assets, and history records will be cloned into the new database file.

---

## Deleting a Database {: #deleting-a-database }

To permanently remove a database:

1. Select the database you wish to delete from the **Saved Databases** list.
2. Click the **Delete** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">delete</span>) button on the toolbar.
3. Confirm the deletion in the modal dialog.

> [!NOTE]
> The currently active database cannot be deleted. To delete an active database, first switch to another database.

---

## Factory Reset & Restoring Deleted Default Races {: #factory-reset }

If you accidentally deleted the factory default races (such as *Lap Based*, *Fuel Race*, or *Practice*), default tracks, or default drivers, you can get them back in **Database Manager** (`Manage → Databases`):

1. **Reset the Active Database**: Select the active database and click the **Reset** (**Reset to Factory**, <span class="material-icons" style="color: #ef4444; vertical-align: middle;">restart_alt</span>) button on the toolbar, then confirm the warning modals. All custom drivers, tracks, races, and assets in that database will be replaced with clean factory defaults (export a `.zip` backup first if you want to keep custom items).
2. **Create a Fresh Database Without Wiping Your Current One**: Click **Add** (<span class="material-icons" style="vertical-align: middle;">add</span>) on the Database Manager toolbar to create a separate database initialized with all factory default races, tracks, drivers, and assets.

> [!TIP]
> If you only deleted or modified a default **screen layout** (rather than a race), open the **Layout Editor** (`Manage → Layouts`) and click **Add Layout** (`+` / Create New Layout) to recreate any built-in default layout without resetting your database.

---

## Backup and Restore / Import & Export {: #import-and-export }

### Exporting (Backup)

To create a portable backup archive of a database:

1. Select the database you wish to export.
2. Click the **Export** (<span class="material-icons" style="vertical-align: middle;">file_download</span>) button on the toolbar.
3. Race Coordinator 2 generates a timestamped `.zip` archive containing the SQLite database file and all stored binary assets.

### Importing (Restore)

To import a previously exported database archive:

1. Click the **Import** (<span class="material-icons" style="vertical-align: middle;">file_upload</span>) button on the toolbar.
2. Select a `.zip` archive from your computer.
3. Enter a unique name for the imported database.
4. Race Coordinator 2 extracts and registers the database into your local installation.
