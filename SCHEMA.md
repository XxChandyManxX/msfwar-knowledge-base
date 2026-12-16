# Schema 1

manifest.json contains a version, UTC capture time and file counts and SHA-256 hashes. Read data/{war,crucible,arena,guides}.jsonl as UTF-8, one JSON object per line. The verifier checks exact fields, types, safe URLs, IDs and references. The version suffix is the first 16 hex characters of the SHA-256 of compact JSON for the ordered files object. Use the full manifest hash for a pin.

Every row has an opaque deterministic id, kind, title and source. IDs follow mode and title for defenses, URL for event listings and event, mode, unit, lineup or creator and occurrence for guides. Edits to identity fields may create new IDs. Rebuild the index from each snapshot.

* **counter** groups ordered attacks against a defense in mode. Team names are source labels, sometimes abbreviated. Punch is a source string or null. Globals is a timing condition or null. conditionsOmitted flags excluded notes or unparsed hints. Videos belong to that specific entry only. Always check the site for full requirements, roster variants and current moderation. A matchup is not proof of a win.
* **event** supplies status (auto, active or permanent), recurring, start, end and updatedAt. Dates are Unix milliseconds. Missing dates are null. An expired end means historical data. Status alone cannot establish current availability.
* **guide** gives unit, number, mode and updatedAt. Slots are ordered arrays of alternatives. Empty slots mean unknown. Some entries only reference a walkthrough. Power is a raw string or null. Never infer units, exact totals or an observed clear from shorthand. Power basis identifies an explicit calculation or remains unspecified. ISO pairs contain character and class. Suggested classifications are distinct from demonstrated or unspecified. The event edit date is not a verification date.
* **videos** holds public YouTube links and seconds, the numeric start time when supplied. Source comments and timestamps can be significant. Creator is a credit when explicitly available. Links do not grant media rights.

Only a subset of the site and bot is included. Private submissions, member data, commentary, unsupported conditions, unverified social post references, live moderation, artwork, game text, transcripts, secrets, prompts, models and deployment infrastructure are excluded. Use the site to check current strategy.
