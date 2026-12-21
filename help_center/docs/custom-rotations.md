# Custom Rotation Sets

## Overview {: #overview }

The **Custom Rotation Set Editor** allows you to design, edit, and organize bespoke heat rotation schemes for your track. While Race Coordinator AI provides standard algorithmic rotations—such as **Round Robin**, **European Round Robin**, **Single Heat**, and **Step Up** races—custom rotation sets give race directors complete, lane-by-lane manual control over driver scheduling, heat order, and lane assignments.

A **Custom Rotation Set Asset** represents a collection of individual rotation configurations specifically tailored to a track's physical lane count (such as 2, 4, 6, or 8 lanes). Within a single custom rotation set asset, you can define multiple rotation patterns optimized for different numbers of participants.

Custom rotation sets are ideal for:

- **Irregular Track Configurations:** Tracks with specific lane characteristics, handicap setups, or pit lane requirements.
- **Club Formats & House Rules:** Traditional club rotation schedules where specific driver pairings or lane sequences must be strictly maintained.
- **Fixed Staging & Stint Sequences:** Special exhibition races, derbies, or team formats where algorithmic round-robin sequences do not match the event's rules.

---

## How Custom Rotation Sets Work {: #how-custom-rotations-work }

### Maximum Driver Capacity per Rotation {: #maximum-driver-capacity }

A custom rotation set asset does not just define a single static schedule; it contains a **set of rotations**, where **each rotation specifies a rotation for a maximum number of drivers** (`numDrivers`).

Within each rotation:

- **Virtual Driver Seeds:** Drivers are identified by seed numbers: `Driver 1`, `Driver 2`, ... up to `Driver N` (where `N` is the rotation's maximum driver capacity).
- **Lane Assignments:** For each heat, each physical lane is assigned a specific virtual driver seed (e.g. Lane 1: Driver 1, Lane 2: Driver 2), or left empty/unassigned.
- **Participant Seeding:** When a race begins, registered drivers are assigned to seeds 1 through $M$ according to their race seeding order (or randomized qualifying order).

For example, a single "4-Lane Club Sprint" custom rotation set asset might contain:

- A **4-Driver Rotation:** A 4-heat schedule where 4 drivers each race once on each of the 4 lanes.
- A **5-Driver Rotation:** A 5-heat schedule where 5 drivers rotate through the 4 lanes, with one driver sitting out each heat.
- A **6-Driver Rotation:** A 6-heat schedule where 6 drivers rotate, ensuring balanced track time.
- An **8-Driver Rotation:** An 8-heat schedule accommodating larger turnouts.

---

### Rotation Selection Algorithm {: #rotation-selection-algorithm }

When a race configured with a custom rotation format begins (or when the race editor generates the live heat preview), Race Coordinator AI automatically determines which rotation from the custom rotation set to use.

The system counts the number of active, participating drivers (`driverCount`) and selects the optimal rotation using a strict **three-tier prioritization strategy**:

#### 1. Tier 1: Exact Match {: #selection-tier-1 }
The system first searches for a rotation whose configured maximum driver count (`numDrivers`) **exactly equals** the active driver count (`numDrivers == driverCount`).

- **Result:** The exact-match rotation is selected.
- **Lane Mapping:** Every participating driver maps 1:1 to their corresponding virtual seed (Driver 1 races as Seed 1, Driver 2 as Seed 2, etc.). There are no empty lanes unless the rotation itself was explicitly designed with unoccupied lanes.

#### 2. Tier 2: Closest Above (Smallest Rotation Greater Than Driver Count) {: #selection-tier-2 }
If no rotation matches the exact driver count, the system searches for all rotations in the set whose maximum driver capacity is **greater than** the active driver count (`numDrivers > driverCount`). Among these, it selects the rotation with the **smallest difference**:

$$\min(\text{numDrivers} - \text{driverCount})$$

- **Result:** The closest larger rotation is selected to ensure all participating drivers get to race.
- **Empty Lane Handling:** Because fewer drivers are present than the rotation was designed for, any lane slot assigned to a virtual driver seed that exceeds the active driver count (i.e. `Seed > driverCount`) is automatically filled with an **empty driver slot** (`Driver.EMPTY_DRIVER`). That lane will run unoccupied for that heat, while all participating drivers race in their scheduled positions.

#### 3. Tier 3: Closest Below (Largest Rotation Less Than Driver Count) {: #selection-tier-3 }
If the active driver count exceeds the maximum capacity of **every** rotation defined in the custom rotation set (for example, 9 drivers enter, but the largest rotation in the set only supports 8 drivers), the system falls back to the rotation with the **largest capacity less than the active driver count**:

$$\min(\text{driverCount} - \text{numDrivers})$$

- **Result:** The closest smaller rotation is selected.
- **Capacity Limitation:** Only drivers whose seed falls within the selected rotation's capacity (Drivers 1 through `numDrivers`) will be scheduled to race in those heats. Any drivers with seed indices beyond `numDrivers` will not receive heat assignments.

!!! tip "Design Tip: Cover Your Field Sizes"
    To guarantee that all drivers race without unscheduled participants or unexpected empty lanes, create a rotation for each expected field size (e.g. 4, 5, 6, 7, and 8 drivers) within the same custom rotation set asset.

---

### Selection Examples in Practice {: #selection-examples }

Assume you have a custom rotation set asset with three rotations defined: **4 Drivers**, **6 Drivers**, and **8 Drivers**. The table below illustrates which rotation Race Coordinator AI selects based on participant count:

| Registered Drivers | Available in Set | Selected Rotation | Selection Rule | Empty Lane & Field Behavior |
| :---: | :---: | :---: | :---: | :--- |
| **4 Drivers** | 4, 6, 8 | **4-Driver Rotation** | **Tier 1 (Exact Match)** | Perfect fit. All lanes filled; all 4 drivers race. |
| **5 Drivers** | 4, 6, 8 | **6-Driver Rotation** | **Tier 2 (Closest Above)** | Seed 6 slots run as empty lanes. Drivers 1–5 race. |
| **6 Drivers** | 4, 6, 8 | **6-Driver Rotation** | **Tier 1 (Exact Match)** | Perfect fit. All lanes filled; all 6 drivers race. |
| **7 Drivers** | 4, 6, 8 | **8-Driver Rotation** | **Tier 2 (Closest Above)** | Seed 8 slots run as empty lanes. Drivers 1–7 race. |
| **8 Drivers** | 4, 6, 8 | **8-Driver Rotation** | **Tier 1 (Exact Match)** | Perfect fit. All lanes filled; all 8 drivers race. |
| **9 Drivers** | 4, 6, 8 | **8-Driver Rotation** | **Tier 3 (Closest Below)** | Drivers 1–8 race. Driver 9 is unscheduled. |

---

## Creating a Custom Rotation Set {: #creating-custom-rotations }

To create a new custom rotation set asset:

1. Open the **Asset Manager** from the main menu or setup screen.
2. In the left column, click the **New Custom Rotation Set** button (or pick **Custom Rotation Sets** in the **Library** list and click an existing card to edit).
3. The **Rotation Editor** opens:
   - A new set starts empty, with a short guidance message and a **Learn more about custom rotation sets** link to this page.
   - Enter a unique **Set Name** at the top of the left column.
   - Pick your **Track** just below it. The track sets the number of lanes for every rotation in the set.
4. Click **+ Rotation** to add your first rotation (see [Adding Rotations to the Set](#adding-rotations)).

### Finding your way {: #section-menu }

The Rotation Editor has three columns:

- **Left:** the **Set Name**, the **Track**, the **Saved Rotation Sets** list and the **Drivers** palette of the open rotation.
- **Middle:** one tab per rotation, the bar of the open rotation and its **heat grid**.
- **Right:** live checks of the open rotation: **Lane balance**, **Rest between heats** and **Field sizes**.

The **Saved Rotation Sets** list shows all your rotation sets. Click a set to open it; if you have unsaved changes, you are asked first. With more than six sets a filter box appears, and the list can be folded to one line.

Use the **«** button at the top of the left column to fold it into a slim rail and give the grid more room; **»** brings it back.

---

## Designing Heats & Lanes {: #designing-heats }

### Adding Rotations to the Set {: #adding-rotations }

Each rotation has its own tab above the grid, named after its driver count (for example **6 drivers**). Click a tab to open that rotation.

1. Click **+ Rotation** after the last tab (or `+` in the title bar). The new rotation gets the lowest driver count, from the lane count up, that the set does not have yet, and one empty heat.
2. Set **Drivers** in the bar under the tabs. This is the rotation's maximum driver capacity, and the **Drivers** palette follows it.
3. Optionally enter a **Description** to identify the rotation (e.g. `EURO D18 G3-666 X>1`, `Sprint Format`, or `Exhibition`). A new rotation starts blank; an imported rotation gets the file name.
4. Click **Fill as round robin** to replace the heats with a round robin: one heat per driver, and each driver moves up one lane per heat. With at least as many drivers as lanes, every driver runs every lane once.

The bar also shows the number of heats and has the **+ Heat**, **Export**, **Lane Equality** and **Delete rotation** buttons.

### Adding and Reordering Heats {: #adding-heats }

The **heat grid** has one row per heat and one column per lane in the lane's colour. When any drivers sit out a heat, they are listed in a **Sits out** row directly beneath that heat's lanes and can be clicked to highlight or dragged onto any lane.

- **Add Heat:** click **+ Heat** in the rotation bar.
- **Heat label:** each row shows **Heat k**, its group (and its step, when the rotation uses steps) and `#n`, the original heat number. The `#n` stays with the heat when you move it; new heats show `#--`.
- **Reorder Heats:** drag a row by its handle (`drag_indicator`) on the right.
- **Delete Heat:** click the trashcan at the end of the row.

### Assigning Drivers to Lanes {: #assigning-drivers }

The **Drivers** palette in the left column has a chip for each driver of the open rotation (1 to N). The small **×k** on a chip is the number of heats that driver races. Below the chips, the **Step-Up** row holds the step-up chips (see [Step-Up Driver Pool](#step-up-driver-pool)).

- **Drag and drop:** drag a chip onto a lane.
- **Keyboard:** click a lane and type 1–9 to place that driver, or `s` then a number for a step-up driver. After a number the selection moves to the next lane. Delete or Backspace empties the lane, the arrow keys move the selection and Escape deselects. Numbers above the rotation's driver count are ignored.
- **Swapping:** typing or dropping a driver who is already in that heat swaps the two lanes. Drag a driver from one lane onto another to swap them, also between heats.
- **Clear Lane:** double-click a lane to empty it.
- **Highlighting:** click a chip (or a driver name in the checks on the right) to highlight that driver in every heat. Heats without the driver are dimmed, and heats with a highlighted driver show a coloured dot. You can highlight several drivers, each in its own colour; click a driver again to remove the highlight.

### Group Assignments {: #group-assignments }

Each heat row has a **Group** number box next to the drag handle:

- Assign heats to different group numbers (e.g. Group 1, Group 2) when staging multi-group races.
- Drivers in different groups race independently, and standings can be separated by group in the race configuration.
- When the rotation uses groups or steps, a filter bar above the grid lets you show one group or step at a time.

### Lane Equality Validation {: #lane-equality-validation }

Fairness is vital in slot car racing. Race Coordinator AI checks the lane distribution of every rotation while you edit:

- **Tab icon:** each rotation tab shows a green check when every driver runs each lane equally often, and an orange warning when not.
- **Lane balance:** the panel at the top right shows how many times each driver runs each lane. Green is an even share, orange is too few (often 0), red is too many (2 or more). Above the table it says whether every driver runs each lane equally, or how many drivers do not.
- **Equality Report:** click **Lane Equality** in the rotation bar to open the **Lane Equality Report**, which lists lane by lane which drivers run it more or less often than the others.

### Rest between heats {: #rest-between-heats }

The **Rest between heats** panel has a strip per driver with one block per heat; the filled blocks are the heats that driver races. Gaps show how long a driver waits, and hovering a strip shows the longest wait. Use it to spot drivers who race back to back or wait too long.

### Field sizes {: #field-sizes }

The **Field sizes** panel lists, for each number of drivers, which rotation of the set a race would use:

- **exact:** the set has a rotation for exactly that many drivers.
- **k empty:** the closest larger rotation is used, and its k extra driver slots run as empty lanes.
- **k sit out:** only smaller rotations exist, so the closest one is used and k drivers do not race.

This is the same rule as the [Rotation Selection Algorithm](#rotation-selection-algorithm). Rows that use the open rotation are highlighted.

### Sorting & Organizing Rotations {: #sorting-rotations }

- **Sort Rotations:** click the **Sort Rotations by Driver Count** button (`swap_vert`) in the title bar to put the rotation tabs in ascending order of driver count (e.g. 4 drivers, then 5, then 6).

---

## Step Up Races & Progression Ladders {: #step-up-races }

Race Coordinator AI fully supports **Step Up races** (also known as ladder, main-event progression, or bump-up races) within custom rotation sets. In a step up format, racing is organized into ascending tiers or rounds—such as **D-Main $\rightarrow$ C-Main $\rightarrow$ B-Main $\rightarrow$ A-Main**. Lower-seeded participants compete in earlier steps, and the top-finishing drivers advance ("step up") into subsequent rounds to face higher-seeded drivers waiting in higher tiers.

### Step-Up Driver Pool {: #step-up-driver-pool }

The **Drivers** palette has a **Step-Up** row under the driver chips:

- **Configuring Step-Up Count:** the number box on the **Step-Up** row sets how many step-up chips there are. It defaults to the highest step-up number present in the rotation set, or `2` if none are used, and can be set from 1 to 99.
- **Step-Up Chips:** step-up drivers show an upward arrow (`arrow_upward`) and a number (`Step-Up 1`, `Step-Up 2`, etc.).
- **Assigning to Lanes:** drag a step-up chip onto a lane in Step 2 or higher, or click the lane and type `s` then the number. During the race, these slots are filled by the drivers advancing from the step before.

### Step-Up Boundaries & Ladder Steps {: #step-up-boundaries }

Progression between tiers is governed by **Step-Up Boundaries**:

- **Ending a Step:** hover between two heats and click **+ end step here**. A purple row appears, such as *"Step 1 ends here · the top finishers step up into Step 2"*. The heat above it is the last heat of that step.
- **Removing a Boundary:** click **Remove** on the purple row.
- **Automatic Step Calculation:** every heat after a boundary in that group moves up to the next step (Step 1, then **Step 2**, **Step 3**, etc.). The step is shown in each heat's label (`Step N`), and the filter bar lets you show one step at a time.
- **Dynamic Advancement on Race Day:** When the designated boundary heat completes on race day, the race engine calculates cumulative standings for that step and instantly promotes the top finishers into the `Step-Up 1`, `Step-Up 2`, etc., lane assignments in the next step.

### Variable Step-Ups per Step {: #variable-step-ups }

While standard algorithmic step-up races enforce a uniform advancement count across all rounds (e.g., strictly 2 drivers advancing from every main), custom rotation sets allow **variable step-ups per step**:

- **Custom Advancement Schemes:** You can configure different numbers of advancing drivers for each tier. For example:
  - **Step 1 (D-Main):** Top 2 drivers advance to Step 2 (`Step-Up 1` and `Step-Up 2`).
  - **Step 2 (C-Main):** Top 3 drivers advance to Step 3 (`Step-Up 1`, `Step-Up 2`, and `Step-Up 3`).
  - **Step 3 (B-Main):** Only the top 1 driver advances to the A-Main final (`Step-Up 1`).
- The race engine inspects the step-up chips assigned in each step and advances the exact number of drivers required.

### Step-Up Rules & Validation {: #step-up-validation }

The Custom Rotation Editor enforces key rules to ensure valid step ladder execution:

- **No Step-Up Drivers in Step 1:** Step 1 is the opening tier where all participants must be registered drivers. Placing a step-up driver in Step 1 is invalid because there is no prior round to qualify from. The editor displays an inline warning icon (`warning`) with the message *"Step 1 cannot contain any step-up drivers"*, and the server validation will prevent saving invalid step 1 assignments.
- **Independent Groups:** When using multiple groups (e.g. Group 1 and Group 2), step progression ladders and boundary advancements are calculated independently within each group.
- **Execution Order Safeguards:** Step-up races depend on strict sequential completion of heats so advancing drivers can be resolved before the next step begins. Consequently, options such as **Heat Times Through** ($> 1$) and **Reverse Heats** are automatically disabled for step-up races to preserve ladder integrity.

---

## Importing & Exporting Rotations {: #importing-exporting }

You can share rotations between systems or archive rotation sets:

- **Export Full Asset:** Click the **Export** button in the top toolbar to download the entire custom rotation set asset (including all rotations and heats) as a `.json` file.
- **Export Single Rotation:** click **Export** in the rotation bar to export only the open rotation.
- **Import Rotations:** Click the **Import** button in the top toolbar to load `.json` rotation files or legacy Race Coordinator (`.txt` RC1 format) rotation files into your asset. The rotation's description automatically defaults to the imported file name.

---

## Using Custom Rotation Sets in Races {: #using-in-races }

Once your custom rotation set asset is saved:

1. Open the [Race Editor](race-editor.md).
2. Under the **Race Setup** section on the left panel, set **Heat Rotation Format** to **Custom Rotation Set**.
3. Select your custom rotation set asset from the **Custom Rotation Set** dropdown.
4. Adjust race settings as desired:
   - **Heat Times Through:** Repeats the entire custom rotation sequence $N$ times (disabled when step-ups are present).
   - **Reverse Heats:** Inverts the heat order so drivers race the schedule in reverse sequence (disabled when step-ups are present).
5. **Step Up Integration:** If your custom rotation set contains step-up boundaries and step-up drivers, Race Coordinator AI automatically manages driver promotion between steps throughout the race. In the **Live Heat Preview**, initial steps show assigned drivers while higher steps display placeholder step-up badges that populate dynamically during race day.
6. Use the **Driver Count Preview** slider and inspect the **Live Heat Preview** on the right panel to verify how the rotation selection algorithm schedules heats for varying field sizes before race day.
