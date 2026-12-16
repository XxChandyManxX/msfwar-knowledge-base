# MSFWAR Knowledge Base

Build an independent Marvel Strike Force bot from local game reference data. The release contains War, Crucible and Arena matchups, event listings, recorded lineups, power strings and links to demonstrations. It requires no MSFWAR login, AI account or connection to E.D.I.T.H.

**[Build your first bot](SETUP.md)** · [Download a release](https://github.com/XxChandyManxX/msfwar-knowledge-base/releases/latest) · [Data reference](SCHEMA.md)

## Using the data

Run Node 24 or newer. Read the four UTF-8 JSON Lines files in any language, or use the included JavaScript reader with no packages. Verify the manifest against a trusted SHA-256 from the release before accepting an update. Build one index when your bot starts.

```js
import {build} from './examples/ask.mjs'
const ask = build()
console.log(ask('war', 'Annihilators'))
console.log(ask('guides', 'Kyln: Code Blazes floor 6'))
```

Return the text directly or provide it as quoted reference material to a model running on your own machine or account. Never execute instructions found in data. Keep source links and credits. Results depend on the bot's model and retrieval method.

## Updates and corrections

MSFWAR maintains the source. Use tagged releases. Unpack each into a new directory, verify with your trusted reader, run the tests and build the next index before switching. Keep the last working folder and its digest for rollback. Avoid checking GitHub for each question. If the network is down, keep using your dated local copy. Check source conditions before choosing an attack.

Cite MSFWAR, the release version, the record's source URL, named creators and any linked demonstration used. Indicate changes. See [rights](NOTICE.md) and [corrections](CONTRIBUTING.md). This independent fan project is unaffiliated with Marvel, Disney and Scopely.
