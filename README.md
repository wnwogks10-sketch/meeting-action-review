# Meeting Action Review

Review meeting follow-ups locally: the task, owner, due date, and the source line that supports them. Extract explicit fields from labeled notes or Markdown tables, then review and edit them. Keep ordinary prose in a separate queue instead of guessing who committed to what.

![Meeting Action Review showing fictional notes](docs/preview.png)

## Run

Download the complete folder, extract it, and open `index.html` in a recent desktop Chrome or Edge. Keep all scripts and the `vendor` folder together. No installation, account, AI API, or server is needed. The interface is Korean.

Click **가상 예제로 체험** to try fictional notes. The initial example produces four tasks requiring review and two unstructured lines awaiting classification.

1. Paste notes, or open a UTF-8 `.txt` or `.md` file. A title and meeting date are optional.
2. Click **원문 정리하기**. Compare each extracted value with its source line.
3. Edit the task, owner, and due date. Check **내용 검토 확인** after reviewing the values.
4. For ordinary prose in **원문 검토**, either register it as a task or mark it as reference material. Add separate tasks manually when one line contains several actions.
5. Export selected tasks as CSV. Save the complete work as JSON and use **작업 JSON 이어 열기** to resume later.

There is no automatic saving. Use **원문 TXT 저장** to download the current notes even before analysis. TXT contains the notes only, without the title, meeting date, or edited tasks. Use JSON to preserve the complete analyzed work.

The app warns before replacing typed notes, including notes that have not been analyzed. An initial **원문 정리하기** processes those notes without a replacement confirmation. Edits revoke an earlier replacement confirmation.

Unsaved work registers a browser warning when leaving or refreshing. Saving JSON or opening a valid saved work sets a checkpoint; later edits activate the warning again. CSV and TXT exports do not set that checkpoint because they omit part of the work. A download request is not proof that the file reached disk, so check your downloaded file. Browsers may suppress exit warnings, particularly without prior user interaction or when a mobile app is closed. Save files regularly.

## Supported notes

Labeled lines, with optional bullets:

```text
업무: 안내문 초안 작성 | 담당: 민지 | 기한: 2026-12-08 | 상태: 미착수
Task: Write a draft | Owner: Mina | Due: 2026-12-08
```

Markdown tables, with columns in any order:

```markdown
| 업무 | 담당자 | 기한 | 상태 |
| --- | --- | --- | --- |
| 예제 데이터 점검 | 서윤 | 2026-12-09 | 완료 |
```

Recognized task labels are `업무`, `할 일`, `액션`, `task`, and `action`; owner labels are `담당`, `담당자`, `owner`, and `assignee`; due labels are `기한`, `마감`, `due`, and `deadline`. `상태` and `status` are optional. English labels are case-insensitive. Use `\|` for a literal pipe inside a value. Extra table columns remain visible in the retained source line but are not extracted as fields.

Malformed rows, duplicate field labels, unsupported labeled fields, and ordinary prose remain in the source-review queue. Blank lines and Markdown headings remain in the complete source but are not queued as tasks. The parser does not interpret dialogue, speaker intent, negation, agreement, examples, or proposals. It is a structured extraction and human review tool, not a free-form meeting summarizer. Review every candidate before using it.

## Review rules

Newly extracted, promoted, and manually added tasks start unreviewed. A task becomes reviewed only after the user checks it and the task, owner, and due-date requirements are satisfied. A change to task fields, status, due-date policy, or exclusion clears its review flag. Matching selected task/owner/due combinations remain flagged until the duplicate is resolved or excluded.

Missing owners and uncertainty markers such as `미정`, `확인 필요`, `TBD`, or `?` require attention. Owners are text: the app does not look up people, send assignments, or verify acceptance.

Due dates must be real `YYYY-MM-DD` dates. `내일`, `다음 주`, `12/10`, and multiple proposed dates are retained as entered and flagged, not converted. The meeting date is metadata only. If no deadline is intended, explicitly select **기한 없음으로 확인**; this clears the editable due field while preserving the source line.

Optional recognized statuses are `미착수`, `진행`, `완료`, `보류`, and `취소`. Missing status remains empty. Other status text, including a proposal label, stays visible for review. Reviewing a record with status `완료` or `취소` verifies the user's record review, not that the underlying work was completed or canceled in the real world.

Ordinary prose can be promoted to a task, but its owner and due date remain blank. Reference classifications can be undone. Excluded tasks stay in the saved work and can be shown again with **제외 업무 보기**. Nothing is silently deduplicated or discarded from the stored source.

Changing the source pauses exports and disables edits to the old task set. Restore the current source to keep its edits, or explicitly confirm replacement and analyze the new source. Loading a text file or saved work, trying the example, or starting over also requires replacement confirmation when typed notes, metadata, or existing work are present. Invalid imports preserve the current model.

## Export and resume

The CSV includes selected tasks, their review state and issues, source lines, origin, meeting metadata, and the count of unreviewed source lines. It includes tasks needing review rather than presenting them as confirmed. Excluded tasks and reference text are not separate CSV rows. Check the pending-source count before treating the list as complete.

The JSON contains the complete source, edited fields, original source excerpts, exclusions, review flags, and all source-review classifications. Imports validate version, field types, limits, source-line matches, and task links. They reject omitted originally extracted tasks and missing source-review entries. This detects inconsistent snapshots; it is not cryptographic proof that a source or review flag is authentic.

CSV output prefixes an apostrophe to formula-like values to reduce accidental spreadsheet execution. JSON preserves the literal strings. The UI renders user text as text, not HTML. Exports include source notes, so review them before sharing.

## Privacy and limits

All scripts run locally, with no network dependencies, analytics, external AI calls, or browser storage. The content security policy blocks connections. Notes are not uploaded. The app does not create calendar entries, message owners, or make external assignments.

Inputs are limited to 100,000 characters, 2,000 lines, and 200 tasks, including excluded tasks. UTF-8 text files are limited to 500 KB and saved JSON to 5 MB. Titles are limited to 200 characters, task text to 2,000, owners to 200, due text to 100, and status text to 50. Oversized or inconsistent data is rejected rather than partially imported. The source-review queue shows 20 lines per page.

This version does not transcribe audio, resolve relative dates, infer commitments, sync with project-management systems, or merge multiple saved works. Desktop browsers are the primary target. Examples are fictional; no external adoption or business outcome is claimed.

## Feedback

Use the repository's issue form to describe a problem or improvement. Include the browser, steps, expected result, and actual result. Use a short fictional example. Do not attach real meeting notes, client or employee details, credentials, or unredacted exports. The app itself does not send feedback or collect usage data.

## Development and license

No npm dependencies. Run the core tests with a recent Node.js:

```sh
node --test tests/core.test.js
```

Tests cover extraction boundaries, exact source references, uncertainty, real calendar dates, review invalidation, duplicates, manual classification, snapshot integrity, export content, and input limits. Developed with AI assistance.

MIT. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).
