# Privacy

ScamLens analyses text and URL structure in the browser on the device. Production analysis uses no remote lookups, trackers or accounts. The host and browser still handle ordinary requests needed to load the app assets.

The Scanner and Investigation pages keep the current input and assessment in memory. Selecting **Save to history** stores a redacted copy in browser local storage under `scamlens:v1`. Closing the page discards a transient analysis. Use History to remove saved entries, or clear site data in the browser to reset local state. Local storage can be read by software with access to the same browser profile or origin.

Redacted Casebook JSON imports are validated locally before being merged. Clipboard JSON, PNG summaries and JSON downloads share the same pattern-based masking. They mask common email and UPI local parts, some phone and account identifiers, some payment or identity numbers, labeled codes and tokens, and URL credentials and suffixes. Hostnames and context can still identify people or organizations. Unlabeled secrets, names, addresses, unfamiliar formats and arbitrary encodings can remain. Review a report before sharing it. Clipboard and download files follow the browser and operating system's retention and sharing behavior.

Valid legacy histories are masked during loading and replaced when browser storage allows it. Unreadable or unsupported data is preserved on disk and is reported in History. Clearing site data also removes that preserved data.
