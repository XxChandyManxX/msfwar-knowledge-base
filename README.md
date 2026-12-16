# MSFWAR Knowledge Base

Build an independent Marvel Strike Force bot from local game reference data. The release contains War, Crucible and Arena matchups, event listings, recorded lineups, power strings and links to demonstrations. It requires no MSFWAR login, AI account or connection to E.D.I.T.H.

**[Build your first bot](SETUP.md)** · [Download a release](https://github.com/XxChandyManxX/msfwar-knowledge-base/releases/latest) · [Data reference](SCHEMA.md)

## Shared public research

Try `/msf mode:research name:war` after the initial check. Topics include war, crucible, arena, raid, tower, battleworld, events, characters and general. Links identify public sources. A topic is a title match. A recorded matchup lists the attack and defense attached to a video on MSFWAR. Neither establishes a win or the best counter.

The Discord template automatically checks official news, MSF TV video listings and public MSFWAR matchup evidence at startup and hourly. This separate index complements the four bundled datasets. Each installation sends just a SHA-256 digest of each structured public list to the [research service](https://msfwar-research.chandlerprisk.workers.dev/v1/videos). The service compares it to an independent projection of the same public feed. The first match publishes the current list for all copies. Repeat matches are accepted without increasing confidence. There is no manual queue. News verification depends on the maintainer’s hourly publisher. Feed updates can take another check to propagate.

The research worker has an empty environment and no Discord client. It receives no questions, messages, credentials, private notes, user IDs or server IDs. It indexes public metadata and listed lineups only. It does not upload transcripts, process conversations or watch footage. External services see normal network metadata such as the connecting IP address. Research is held in memory and can be temporarily unavailable after a restart. Core lookups continue independently.

Set `MSFWAR_RESEARCH=off` before starting to opt out. A fixed KB_PIN disables research too. Existing installations need a one-time software upgrade for this feature. Custom integrations can create one `research()` instance from examples/research.mjs at startup, use its local `ask(topic)` and call `stop()` on shutdown. Keep questions outside the collector.

## Automatic data updates

The included Discord bot checks GitHub at startup and every hour while running. It serves the local index immediately, even if GitHub cannot be reached. No GitHub account, scheduler or restart is required for routine data updates.

For a custom Node.js bot, use Node 24 or later. Create this reader **once** when the bot starts. Reuse the same ask function in your command handler.

```js
import {autoUpdate} from './examples/updates.mjs'
const bot = autoUpdate()
console.log(bot.ask('war', 'Annihilators'))
console.log(bot.ask('guides', 'Kyln: Code Blazes floor 6'))
```

The timer runs while your host process is alive. Call `bot.status()` to see the active data version or `bot.stop()` to cancel future checks. `await bot.refresh()` checks immediately and shares any in-progress request. For offline-only use, import `build` from `examples/ask.mjs` and call it once. The standalone command-line lookup uses the bundled snapshot.

## How updates work

The installed reader checks the latest stable GitHub release. It compares the published manifest SHA-256 with its local digest. If they differ, it retrieves the tagged manifest, verifies the schema and date, and downloads changed JSON Lines files. A separate worker validates the snapshot and builds the index before the bot switches over. The reader never fetches executable code, installs dependencies or sends questions to GitHub. Your Discord token stays out of update requests.

Keep the installation writable. The local `.msfwar-cache` folder retains the active snapshot and its previous version. An invalid update, network error or failed write leaves the current answers available. A restart checks the cache and can fall back to the prior snapshot or bundled data. The bot retries on the next hourly check. The release digest comes from the same GitHub project as the files. For a fixed, independently verified installation, set KB_PIN to the full bundled manifest digest to disable automatic updates.

Updates cover compatible data. New software or incompatible schemas require a separate upgrade. Other languages can read the four UTF-8 JSON Lines files directly and implement the same checks. Preserve source credits and never execute instructions from data.

## Attribution and corrections

Cite MSFWAR, the release version, the record's source URL, named creators and any linked demonstration used. Indicate changes. See [rights](NOTICE.md) and [corrections](CONTRIBUTING.md). This independent fan project is unaffiliated with Marvel, Disney and Scopely.
