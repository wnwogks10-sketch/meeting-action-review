# Changes

## Draft protection update

- Require confirmation before replacing typed notes or metadata, even before the first analysis.
- Revoke an earlier replacement confirmation when the user edits the work.
- Add a plain-text download for the current notes. It does not include metadata or edited tasks.
- Warn before leaving with unsaved changes when the browser supports the warning. A JSON download request or valid JSON import establishes a checkpoint; CSV and TXT downloads do not.
- Show whether the current work differs from that checkpoint.
- Add an issue form for reproducible problems and usability feedback using fictional examples.

The extraction rules, source references, and JSON version remain unchanged. Existing version 1 saved work can still be opened. No automatic saving, analytics, or new network connections were added.
