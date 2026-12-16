# Build your own MSFWAR bot

Start with a local lookup. Then connect it to your Discord server if you want others to use it. You host the bot and supply its credentials. No AI subscription is required.

The Discord example enables [public research sharing](README.md#shared-public-research) by default. It sends a digest of structured public sources only. Set MSFWAR_RESEARCH=off before starting to disable this. No conversation content enters the collector.

## 1. Download and test

Install [Node.js 24 or later](https://nodejs.org/). Download **Source code (zip)** from the [latest release](https://github.com/XxChandyManxX/msfwar-knowledge-base/releases/latest), extract it into a writable folder and open a terminal inside the folder containing manifest.json.

```sh
node verify.mjs
node examples/ask.mjs war Annihilators
```

Compare the long checksum printed by the first command with the release notes. Stop if they differ. The second command should list Absolute Aforce and other options with a source link. Try `node examples/ask.mjs guides "Kyln: Code Blazes floor 6"`.

## 2. Add Discord

1. In the [Discord Developer Portal](https://discord.com/developers/applications), create a new application. Get its bot token on the Bot tab. Keep it private.
2. Under Installation, select Guild Install with the bot and applications.commands scopes. Allow View Channels and Send Messages in your test channel. Use the install link to add your bot to a server you manage. Leave Administrator and privileged intents off.
3. Enable Developer Mode in Discord under Advanced. Right-click your server and choose Copy Server ID.
4. Set **GUILD_ID** and **DISCORD_TOKEN** as private environment variables in your host or terminal. Never put the token in code, chat or a public repository. Run these commands from the same folder.

```sh
npm ci --ignore-scripts
node examples/discord.mjs
```

When the terminal says Ready, type **/msf** in Discord. Select **war** for mode and enter **Annihilators** for name. The reply is visible only to you. The bot stays online while the process runs. Stop with Ctrl+C.

## 3. Updates are automatic

The included Discord bot checks GitHub at startup and every hour. It verifies new data in the background, then starts using it without a restart. No extra setup is required. If a check fails, it keeps the working copy and retries next hour. Keep the local .msfwar-cache folder so the latest verified data survives restarts.

Look for the MSFWAR data message in your terminal. “updated” means new data is active, “unchanged” means you already have the release and “unavailable” means the bot is still using local data. Keep KB_PIN unset for automatic updates.

If you installed an older copy without examples/research.mjs, follow steps 1 and 2 once in a fresh folder. Reuse your Discord application and settings. Stop the old process before starting the new one. Only data updates automatically. The bot does not replace its own code.


## 4. Look up public research

Check for “MSFWAR research” entries. “verified” means the service accepted a public list. “read only” means the bot downloaded a shared copy. “unavailable” keeps any prior in-memory results until the next check. Try `/msf mode:research name:war`. Check the original recording for the actual outcome.
