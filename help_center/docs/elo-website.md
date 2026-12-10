# Rankings Website

The **Driver Rankings website** shows the ELO rankings of every club that shares them, with charts, records and race results: [daufderheide.github.io/racecoordinator_elo_data](https://daufderheide.github.io/racecoordinator_elo_data/). Every club gets its own page, and **All drivers** lists the drivers of all clubs together.

## Getting Your Club on the Website {: #join }

Your club appears on the website once it shares its rankings with **Club Sync**:

1. Open **ELO Explorer** and click the sync icon in the toolbar.
2. Switch on **Enable Club ELO Synchronization** and **Enable Cloud Hub**.
3. Enter your **Club Name** and, if you like, a **Location**. Leave **Cloud Hub URL** and **Access Key** empty.
4. Click **Save Sync Settings**. The app registers your club with the official hub and shows your club's **Access Key**. Click **Open website** to see your club's page.

To add another PC of the same club, enter that **Access Key** on it (with **Cloud Hub URL** empty). After that, every PC sends its races after each race, at startup and with **Sync Now**. The website updates a few minutes later.

See [Club ELO Sync](elo-explorer.md#community-rankings) for all settings, including the USB file for a PC without internet.

## What's on the Website {: #whats-on-it }

- **Clubs**: a card per club with its number of drivers and races, and its fastest lap.
- **A club's page**: the leaderboard with each driver's rating, form and trend, charts of how the ratings moved, the biggest movers, race days, track records per lane, the most raced cars, the steadiest drivers, laps, laps led and reaction times, and the latest race results.
- **A driver's page**: their rating over time, their races, best laps and the cars they raced.
- **A race's page**: the results, and a lap chart when the club shares lap times. The lap chart leaves out the standing start and crashed laps, so it shows the real pace.
- **All drivers**: the drivers of every club in one list.

The ratings are **exactly the ones ELO Explorer shows** on your PC: the website never works them out again.

## What Your Club Shares {: #what-is-shared }

- **Drivers by nickname**, with their rating, races, wins, podiums and rating history. Only real races count; demo races are never sent.
- **Race data** for each race: how it was run, the track and its lanes, each driver's laps, best and average laps, consistency, laps led, points, false starts and reaction time, and the car they raced (name, brand, class, scale and motor; no pictures or notes).
- **Lap times** only when you tick **Also share every lap time on the club's website** in Club Sync. It's off by default.

## The Same Driver on More Than One PC {: #same-driver }

Each PC gives its own drivers their own **Club Sync ID**, so the same person entered on two PCs starts as two drivers. Club Sync never joins them by name. When the names match, Club Sync asks "Same person?"; you can also link them yourself by pasting the other PC's ID in the [Driver Editor](driver-editor.md#club-sync-id). Once linked, the website shows them as one driver.

## Taking a Club Off the Website {: #remove }

The official hub is run by the Race Coordinator AI team. To take your club off the website, switch off **Enable Cloud Hub** and ask on the [Race Coordinator AI GitHub page](https://github.com/daufderheide/racecoordinator_ai/issues).

## Your Own Hub {: #own-hub }

A club or group of clubs can also run its own hub, free of charge, with a **GitHub** repository and a **Cloudflare Worker**. One person sets it up once; the track PCs only need the hub's address and a key.

1. **Data repository**: create a GitHub repository and copy the contents of the `cloud/elo-sync-hub/github-repo-template/` folder into it. Make it **public** and set **Settings → Pages → Source** to **GitHub Actions** if you want your own rankings website.
2. **Access token**: create a fine-grained GitHub token with **Contents: Read and write** on that repository only.
3. **Worker**: in the Cloudflare dashboard, create a Worker, paste in `cloud/elo-sync-hub/worker/index.js` and deploy it. Add the variables `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_TOKEN` (secret) and `CLUB_KEYS_JSON` (secret: the clubs and their access keys).
4. **Track PCs**: in Club Sync, enter the Worker's address as **Cloud Hub URL** and your club's key from `CLUB_KEYS_JSON` as **Access Key**.

The full steps are in the [hub's README on GitHub](https://github.com/daufderheide/racecoordinator_ai/tree/develop/cloud/elo-sync-hub#readme).
