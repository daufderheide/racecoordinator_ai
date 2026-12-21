# Race Coordinator Analytics Architecture

This document describes how Google Analytics 4 (GA4) is integrated into Race Coordinator AI across both the Angular frontend (Client) and Java Javelin backend (Server). This also covers how events are tracked and how to view them on the Google Analytics dashboard.

# Why Tracking?
RaceCoordinator AI tracks page views, basic user interaction with the software, and some configuration data.  This data is only used to improve the software itself and help steer very limited support resources where they will make the biggest impact.  This data will never be sold, or used beyond the betterment of RaceCoordinator AI by it's developers.  Google Analytics handles privacy and the most specific data tracked is the country the data is coming from.

While this data is very important, we understand if you want to opt out of it.  Simply disable analytics from the toolbar in RaceCoordinator AI.

# Staleness
While every effort will be made to keep this document up to date, ultimately the source code is the source of truth.  If something is being tracked and you do not find it in this document please let us know and we'll update it as soon as possible.

## 1. What Tracking Is Being Done?

The application separates tracking into Server-Side (Measurement Protocol) and Client-Side (standard web `gtag.js`). Both systems share the same Measurement ID and User Client ID to ensure unified data sessions.

### Client-Side Tracking (Angular UI)
The client focuses on UI engagement and navigation, only sending data if the user has analytics enabled within the active application.

**Global Parameters:**
All client-side events automatically include the following configuration parameters:
- `client_version`: The version string of the Angular UI (e.g., "1.0.0" or "0.0.0_dev").
- `server_version`: The version string of the connected Java backend.

1. **`page_view`**: Fired automatically every time the Angular Router navigates to a new route. Tracks standard page visit flow.
2. **`help_started`**: Fired when a user initiates a Guided Help walkthrough (via the lightbulb icon). Includes the `guide_name` being triggered.
3. **`help_completed`**: Fired when a user flips through all available steps in the guide and completes it fully. Includes the `guide_name`.
4. **`help_ended_early`**: Fired if the user closes/exits a guided walkthrough prematurely before reaching the last step. Includes:
   - `guide_name`: The descriptive name of the guide.
   - `step_index`: The actual numeric index they dropped off at.
   - `step_title`: The human-readable string title of the slide they closed.
5. **`help_center_link_clicked`**: Fired when a user clicks on a link or menu option to open the external Help Center. Includes:
   - `article`: The slug of the article being opened (e.g., `raceday-setup`), or empty for the main Help Center.
   - `section`: The specific anchor or heading on the page they are navigating to, if applicable.
   - `url`: The full external URL that was opened in the new tab.
6. **`authority_level_set`**: Fired when a user connects and their role is determined, or when their role changes (e.g. they log in). Includes:
   - `authority_level`: The determined role of the user (e.g. `viewer`, `director`, `admin`).
   - `connection_type`: A string indicating if the connection originated from `localhost`, `local_network`, or `remote_address`.
7. **`assistant_opened`**: Fired when a user opens the AI Assistant drawer. *(No user question text or API keys are ever tracked.)*
   - `page`: Active page slug (e.g., `raceday-setup`, `race-editor`, `track-editor`).
   - `source`: Trigger source (`toolbar` or `menu`).
8. **`assistant_question_asked`**: Fired when an assistant query completes.
   - `page`: Active page slug.
   - `is_quick_prompt`: Boolean (`true` if selected from starter chips, `false` if typed).
   - `mode_used`: Provider mode that answered (`HYBRID`, `LOCAL`, `GEMINI`, `GROQ`, `OLLAMA`, or `ERROR`).
   - `used_fallback`: Boolean (`true` if remote provider fell back to local KB/presets).
   - `proposed_changes_count`: Numeric count of proposed configuration field patches.
   - `citation_count`: Numeric count of KB citations returned.
9. **`assistant_action_clicked`**: Fired when a user clicks an action inside an assistant response.
   - `page`: Active page slug.
   - `action`: Action type (`review_changes`, `show_in_ui`, `navigate`, `citation`, or `report_unhelpful_response`).
   - `target`: Target route, help step selector, change count, citation source name, or provider mode.
10. **`assistant_diff_review_completed`**: Fired when a user finishes or cancels Diff-Only Review Mode in Race Editor or Track Editor.
    - `page`: Editor page slug (`race-editor` or `track-editor`).
    - `outcome`: `applied`, `applied_none`, or `cancelled`.
    - `total_count`: Total proposed changes reviewed.
    - `accepted_count`: Number of accepted changes.
    - `rejected_count`: Number of rejected changes.
11. **`assistant_settings_updated`**: Fired when a user saves AI Assistant provider/KB settings.
    - `provider_mode`: Selected mode (`HYBRID`, `LOCAL_ONLY`, `GEMINI`, `GROQ`, or `OLLAMA`).
    - `auto_update_kb`: Boolean whether online KB updates are enabled.
    - `has_custom_model`: Boolean whether a custom model override is configured.
    - `has_api_key`: Boolean indicating whether a personal API key is stored *(the key itself is never sent)*.
12. **`assistant_response_rated`**: Fired when a user clicks thumbs up (`up`) or thumbs down (`down`) on an assistant response. *(No question text or API keys are ever sent.)*
    - `page`: Active page slug.
    - `rating`: `"up"` or `"down"`.
    - `mode_used`: Provider mode that produced the response.
    - `used_fallback`: Boolean indicating whether fallback was used.
    - `proposed_changes_count`: Number of proposed changes shown.
    - `citation_count`: Number of KB citations shown.
    - `help_steps_count`: Number of target help step IDs returned.
    - `has_navigate_to`: Boolean indicating whether a cross-page navigation target was included.

### Server-Side Tracking (Java Backend)
The backend uses Google's specialized Measurement Protocol. Because it uses direct backend HTTP calls instead of browser DOM scripts, this tracking is extremely resilient perfectly suited for application-level lifecycle tracking.

**Global Parameters:**
All server-side events automatically include the following parameters:
- `server_version`: The version string of the Java backend processing the event.

1. **`backend_race_started`**: Triggers explicitly when the core `Race` object is initialized. Parameters captured:
   - `number_of_lanes`
   - `driver_count`
   - `car_count` (numeric count of different slot cars in the race; 0 when the race runs without cars)
   - `is_demo` (true/false tracking)
   - `heat_rotation_type`
   - `heat_scoring_method`
   - `overall_scoring_method` (e.g., LAP_COUNT, TOTAL_TIME)
   - `fuel_system` (Analog, Digital, or None)
   - `hardware_interface` (String representing the primary hardware interface: "Arduino", "Trackmate", "Multiple", or "None")
   - `groups_enabled` (true/false tracking)
   - `has_season` (true/false tracking)
   - `is_event` (true/false tracking)
   - `has_step_ups` (true/false tracking)
   - `step_ups_enabled` (true/false tracking, alias for `has_step_ups`)
   - `step_up_count` (numeric count of step-up positions)
   - `has_points_scoring` (true/false tracking)
   - `points_scoring_enabled` (true/false tracking, alias for `has_points_scoring`)
   - `points_system_enabled` (true/false tracking, alias for `has_points_scoring`)
   - `has_crash_and_learn` (true/false tracking)
   - `crash_and_learn_enabled` (true/false tracking, alias for `has_crash_and_learn`)
   - `cnl_enabled` (true/false tracking, alias for `has_crash_and_learn`)
   - *The Crash and Learn details (maximum crashes, penalties and so on) are in `cnl_race_started`. GA4 drops parameters past 25 per event, and this event already sends 22.*
2. **`cnl_race_started`**: Triggers explicitly whenever a race is started with Crash and Learn (CnL) enabled. Parameters captured:
   - `cnl_enabled` (true/false tracking)
   - `crash_and_learn_enabled` (true/false tracking)
   - `max_crashes` (numeric count of maximum allowed crashes before DQ)
   - `auto_crash_time` (numeric lap time threshold in seconds for auto crash detection)
   - `pause_on_crash` (true/false tracking)
   - `allow_multiple_crashes_per_lap` (true/false tracking)
   - `reset_crashes_each_heat` (true/false tracking)
   - `reset_dq_each_heat` (true/false tracking)
   - `heat_crash_lap_penalty` (numeric lap deduction penalty per crash)
   - `heat_time_penalty` (numeric seconds penalty per crash)
   - `dq_heat_score_percentage` (numeric percentage of score retained on DQ)
   - `driver_count` (numeric)
   - `number_of_lanes` (numeric)
   - `is_demo` (true/false tracking)
3. **`car_race_started`**: Triggers together with `backend_race_started` whenever a race is started with at least one slot car. It is a separate event because GA4 takes at most 25 parameters per event. Races without cars are the `backend_race_started` events with `car_count` 0. Parameters captured:
   - `car_count` (numeric count of different slot cars in the race)
   - `entries_with_car` (numeric count of drivers or teams with a car; 0 with `cars_stay_in_lanes`, where the cars belong to the lanes)
   - `driver_count` (numeric count of drivers or teams in the race)
   - `cars_stay_in_lanes` (true/false tracking, the IROC option)
   - `car_per_driver_teams` (numeric count of teams with a car for each team driver)
   - `number_of_lanes` (numeric)
   - `is_demo` (true/false tracking)
4. **`analytics_toggled`**: Fired exactly when the user clicks the option to enable or disable analytics routing on their local install. 
   - `analytics_enabled`: A boolean capturing whether they are actively enabling or disabling. 
   - *Note: This particular event intentionally bypasses the disabled check to reliably inform system metrics of uninstalls/opt-outs.*
5. **`assistant_kb_refreshed`**: Fired when the server checks for an online Knowledge Base bundle update.
   - `locale`: Normalized language code checked (e.g., `en`, `de`).
   - `updated`: Boolean (`true` if a newer online KB bundle was downloaded and cached).
   - `kb_source`: Active KB source (`cached_online` or `packaged_fallback`).
   - `chunk_count`: Total number of indexed KB chunks in the active bundle.
   - `recipe_count`: Total number of configuration recipes in the active bundle.

---

## 2. How to Create and Send Analytics from Code

### Adding Client-Side Analytics (Angular)
In any Angular component or service, inject the core `AnalyticsService` and trigger the public `trackClick` API.

```typescript
import { AnalyticsService } from '../analytics.service';

constructor(private analyticsService: AnalyticsService) {}

triggerMyEvent() {
    this.analyticsService.trackClick('my_custom_event', {
        custom_param_1: 'value',
        my_metric: 10
    });
}
```

### Adding Server-Side Analytics (Java)
Inside `AnalyticsService.java`, create a new method similar to `trackRaceStart`. Instantiate a map of your new parameters, configure the event block with a name, and pass it immediately to `sendPayload()`.

```java
  public void trackMyBackendProcess(String status) {
    if (!enabled || !userEnabled) return;

    Map<String, Object> eventParams = new HashMap<>();
    eventParams.put("status", status);
    eventParams.put("engagement_time_msec", "1"); // Generally required for real-time aggregation!
    eventParams.put("session_id", String.valueOf(System.currentTimeMillis()));

    Map<String, Object> event = new HashMap<>();
    event.put("name", "my_backend_process");
    event.put("params", eventParams);

    Map<String, Object> payload = new HashMap<>();
    payload.put("client_id", getClientId()); // Persists the frontend's unique user
    payload.put("events", Collections.singletonList(event));

    sendPayload(payload);
  }
```

---

## 3. Viewing the Analytics in Google Analytics 4 (GA4)
You must have access to the GA4 account to view metrics and admin access to add new custom definitions and reports.

Whenever a completely "new" event name is deployed via either Client or Server, GA4 automatically collects it. However, to see **custom parameters** like `step_title` and `is_demo`, you must follow a one-time registration process in the Analytics Administrator panel.

### Step 1: Immediate Viewing (Realtime Reports)
1. In GA4, go to **Reports > Realtime**.
2. Scroll to the **"Event count by Event name"** card.
3. Click directly on any custom event name here (e.g. `help_ended_early` or `backend_race_started`) to view exactly what parameters have fired in the last 30 minutes!

### Step 2: Register Custom Dimensions (Required)
To retain custom strings and metrics into your timeline explorations, register them:
1. Navigate to **Admin** (gear icon on bottom left).
2. Under "Data display", click **Custom definitions**.
3. Select **Create custom dimensions** and map the internal variables to human-readable columns. 

*For example, to map the Guided Help parameters:*
- Dimension Name: `Guide Name`, Event parameter: `guide_name`
- Dimension Name: `Step Index`, Event parameter: `step_index`
- Dimension Name: `Step Title`, Event parameter: `step_title`

*For example, to map the external Help Center parameters:*
- Dimension Name: `Help Article`, Event parameter: `article`
- Dimension Name: `Help Section`, Event parameter: `section`
- Dimension Name: `Help URL`, Event parameter: `url`

*For example, to map the Authority Level parameters:*
- Dimension Name: `Authority Level`, Event parameter: `authority_level`
- Dimension Name: `Connection Type`, Event parameter: `connection_type`

*For example, to map the Application Version parameters:*
- Dimension Name: `Client Version`, Event parameter: `client_version`
- Dimension Name: `Server Version`, Event parameter: `server_version`

*For example, to map the Race Start parameters:*
- Dimension Name: `Groups Enabled`, Event parameter: `groups_enabled`
- Dimension Name: `Has Season`, Event parameter: `has_season`
- Dimension Name: `Is Event`, Event parameter: `is_event`
- Dimension Name: `Has Step-Ups`, Event parameter: `has_step_ups`
- Dimension Name: `Step-Ups Enabled`, Event parameter: `step_ups_enabled`
- Dimension Name: `Step-Up Count`, Event parameter: `step_up_count`
- Dimension Name: `Has Points Scoring`, Event parameter: `has_points_scoring`
- Dimension Name: `Points Scoring Enabled`, Event parameter: `points_scoring_enabled`
- Dimension Name: `Points System Enabled`, Event parameter: `points_system_enabled`
- Dimension Name: `Hardware Interface`, Event parameter: `hardware_interface`
- Dimension Name: `Fuel System`, Event parameter: `fuel_system`
- Dimension Name: `Heat Rotation Type`, Event parameter: `heat_rotation_type`
- Dimension Name: `Heat Scoring Method`, Event parameter: `heat_scoring_method`
- Dimension Name: `Overall Scoring Method`, Event parameter: `overall_scoring_method`
- Dimension Name: `Is Demo`, Event parameter: `is_demo`
- Dimension Name: `Driver Count`, Event parameter: `driver_count`
- Dimension Name: `Number of Lanes`, Event parameter: `number_of_lanes`
- Dimension Name: `Car Count`, Event parameter: `car_count`

*For example, to map the slot car parameters of `car_race_started`:*
- Dimension Name: `Entries With Car`, Event parameter: `entries_with_car`
- Dimension Name: `Cars Stay In Lanes`, Event parameter: `cars_stay_in_lanes`
- Dimension Name: `Car Per Driver Teams`, Event parameter: `car_per_driver_teams`

*For example, to map the Crash and Learn parameters:*
- Dimension Name: `CnL Enabled`, Event parameter: `cnl_enabled`
- Dimension Name: `Crash and Learn Enabled`, Event parameter: `crash_and_learn_enabled`
- Dimension Name: `Has Crash and Learn`, Event parameter: `has_crash_and_learn`
- Dimension Name: `CnL Max Crashes`, Event parameter: `max_crashes` (on `cnl_race_started`)
- Dimension Name: `CnL Auto Crash Time`, Event parameter: `auto_crash_time` (on `cnl_race_started`)
- Dimension Name: `CnL Pause on Crash`, Event parameter: `pause_on_crash` (on `cnl_race_started`)
- Dimension Name: `CnL Allow Multiple Crashes Per Lap`, Event parameter: `allow_multiple_crashes_per_lap` (on `cnl_race_started`)
- Dimension Name: `CnL Reset Crashes Each Heat`, Event parameter: `reset_crashes_each_heat` (on `cnl_race_started`)
- Dimension Name: `CnL Reset DQ Each Heat`, Event parameter: `reset_dq_each_heat` (on `cnl_race_started`)
- Dimension Name: `CnL Heat Crash Lap Penalty`, Event parameter: `heat_crash_lap_penalty` (on `cnl_race_started`)
- Dimension Name: `CnL Heat Time Penalty`, Event parameter: `heat_time_penalty` (on `cnl_race_started`)
- Dimension Name: `CnL DQ Heat Score Percentage`, Event parameter: `dq_heat_score_percentage` (on `cnl_race_started`)

### Step 3: Explore and Trend
Once Dimensions are registered (they take ~24 hours to populate moving forward):
1. Navigate to the **Explore** tab from the main left toolbar.
2. Build a **Blank Free-form exploration**.
3. Import your new Custom Dimensions into the far-left Dimensions panel (like `Guide Name`, `Groups Enabled`, `Has Season`, `Is Event`, `Has Step-Ups`).
4. Drop `Event name` and your new dimension into the **Rows** setup. Add `Event Count` into the **Values** panel. Feel free to use the Filter panel to isolate specifically to events like `backend_race_started` or `help_ended_early`.

### Step 4: Viewing in Standard Reports
If you don't want to build a custom Exploration, you can view your registered custom dimensions directly in the standard GA4 reports:

1. Navigate to **Reports > Engagement > Events**.
2. In the data table, look for the **plus sign (+)** next to the "Event name" column header.
3. Search for your **Custom Dimension** (e.g., "Groups Enabled", "Has Season", "Is Event", "Has Step-Ups") and select it.
4. It will now appear as a **secondary dimension** in the table!

**Pro Tip:** You can also click on a specific event name (like `backend_race_started` or `help_started`) within the Events report to see a detailed dashboard for that specific event, which includes cards for any registered custom parameters associated with it.

### Step 5: Viewing Page Views
To see which specific sections of the software users are visiting:

1. Navigate to **Reports > Engagement > Pages and screens**.
2. This report shows counts for each individual URL/Route (e.g., `/home`, `/track-editor`) visited by users.
3. You can change the primary dimension to **Page title and screen class** to see names instead of URLs, provided they are configured in the code.
4. Total "Page views" for the entire application can be found here under the **Views** column.

---

## 4. Connecting and Visualizing in Looker Studio

Google Looker Studio (formerly Data Studio) allows you to build custom dashboards, graphs, and aggregations using GA4 data.

### Step 1: Connect GA4 to Looker Studio
1. Navigate to [Looker Studio](https://lookerstudio.google.com).
2. Click **Create > Report** (or **Data source**).
3. Select the **Google Analytics** connector from the Google Connectors list.
4. Choose your GA4 **Account** and **Property**.
5. Click **Add** (or **Connect** in top right).
6. Confirm adding the data source to the report.

### Step 2: Refresh Fields to Load Custom Dimensions
Whenever you register new custom dimensions in GA4 (such as `groups_enabled`, `has_season`, `is_event`, `has_step_ups`, `has_points_scoring`), you must refresh the Looker Studio data source field list:
1. In Looker Studio, open the menu: **Resource > Manage added data sources**.
2. Click **Edit** next to your GA4 data source.
3. In the lower-left corner of the fields list, click **Refresh fields**.
4. Looker Studio will scan GA4 and display newly discovered dimensions (e.g., `Groups Enabled`, `Has Season`, `Is Event`, `Has Step-Ups`, `Step-Up Count`, `Has Points Scoring`, `Points Scoring Enabled`).
5. Click **Apply** and then **Done** (top right).

*Note: GA4 custom dimensions can take up to 24-48 hours after registration to begin returning historical data in Looker Studio, though realtime counts in GA4 start sooner.*

### Step 3: Building Charts for Race Start Analytics

#### 1. Filter by `backend_race_started` Event
To focus your charts on race data:
1. Select a chart or table on your report canvas.
2. In the right-hand **Setup** panel, scroll down to **Filter** and click **Add a filter**.
3. Create a new filter named `Only Backend Race Started`:
   - Include `Event name` = `backend_race_started`.
4. Apply this filter to your race charts or at the page level (**Page > Current page settings > Filter**).

#### 2. Groups Usage Breakdown (Donut / Pie Chart or Bar Chart)
- **Chart Type**: Pie chart or Donut chart.
- **Dimension**: `Groups Enabled` (or custom formula: `IF(Groups Enabled = "true", "Groups Used", "No Groups")`).
- **Metric**: `Event count`.
- Shows the proportion of races run with group rotations enabled vs disabled.

#### 3. Season Participation (Scorecard or Bar Chart)
- **Chart Type**: Scorecard or Bar chart.
- **Dimension**: `Has Season`.
- **Metric**: `Event count`.
- Shows how many races were run attached to a season.

#### 4. Event Mode vs Standalone Races (Pie Chart)
- **Chart Type**: Pie chart.
- **Dimension**: `Is Event`.
- **Metric**: `Event count`.
- Shows the split between multi-race events and standalone individual races.

#### 5. Step-Ups Usage Breakdown (Donut / Pie Chart or Bar Chart)
- **Chart Type**: Pie chart or Donut chart.
- **Dimension**: `Has Step-Ups` (or custom formula: `IF(Has Step-Ups = "true", "Step-Ups Used", "No Step-Ups")`).
- **Metric**: `Event count`.
- Shows the proportion of races run with step-up ladders configured vs standard rotations.

#### 6. Points Scoring Usage Breakdown (Donut / Pie Chart or Bar Chart)
- **Chart Type**: Pie chart or Donut chart.
- **Dimension**: `Has Points Scoring` (or custom formula: `IF(Has Points Scoring = "true", "Points Scoring Used", "Standard Scoring")`).
- **Metric**: `Event count`.
- Shows the proportion of races run with the points scoring system configured vs standard scoring methods.

#### 7. Races With and Without Slot Cars (Donut / Pie Chart or Bar Chart)
- **Chart Type**: Pie chart or Donut chart, filtered to `backend_race_started`.
- **Dimension**: custom formula `IF(Car Count = "0", "No Cars", "With Cars")`. Use `Car Count` itself as the dimension of a bar chart to see how many cars races use.
- **Metric**: `Event count`.
- Shows how many races are run with slot cars. For details such as IROC, filter to `car_race_started` and use `Cars Stay In Lanes`.

#### 8. Combined Race Overview Table
- **Chart Type**: Table.
- **Dimensions**: `Date`, `Hardware Interface`, `Fuel System`, `Groups Enabled`, `Has Season`, `Is Event`, `Has Step-Ups`, `Step-Up Count`, `Has Points Scoring`, `Points Scoring Enabled`.
- **Metric**: `Event count`, `Total users`.
- Gives a comprehensive operational breakdown of how users configure their race days.
