# Build your own MSFWAR bot

Start with a local lookup. Then connect it to your Discord server if you want others to use it. You host the bot and supply its credentials. No AI subscription is required.

## 1. Download and test

Install [Node.js 24 or later](https://nodejs.org/). Download **Source code (zip)** from the [latest release](https://github.com/XxChandyManxX/msfwar-knowledge-base/releases/latest), extract it and open a terminal inside the folder containing manifest.json.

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

## 3. Stay current

Download the next release into a new folder, verify it and test the local lookup. Reinstall the Discord package there and restart the bot using the same private environment settings. Keep the previous folder in case you need to switch back. Your own bot never needs access to E.D.I.T.H.
