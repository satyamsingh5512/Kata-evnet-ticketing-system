# AI chat history

These are my AI sessions for this kata, saved by the tool I used, **Kiro** (an agentic coding
assistant that runs in the terminal, on Claude).

## Files

Each `.jsonl` file is one session, exactly as Kiro stores it: one JSON object per line, in order,
covering every user message, model reply and tool call. They are not summarised or rewritten.

| File | What it covers |
| --- | --- |
| `01-backend-build-carousel-and-assistant.jsonl` | Spec and plan, the backend build slice by slice, the frontend, the featured carousel and the Gemini booking assistant. |
| `02-discovery-landing-and-pages.jsonl` | The BookMyShow-style discovery landing page, event photos, motion, the assistant widget, making every page real, and the submission steps. |

Format note: these are `.jsonl` (JSON lines) because that is how Kiro saves a session. To read one,
open it in an editor that wraps long lines, or run `jq -r '.' file.jsonl`.

## Redactions

The only changes are the ones the assessment allows: credentials, personal information and local
file paths. Everything else is byte-for-byte as saved.

- Google Gemini API keys (`AIza…`) → `[REDACTED_API_KEY]`
- The local admin password → `[REDACTED_PASSWORD]`
- My home directory `/home/<me>` → `/home/USER`

Every line was parsed as JSON before and after redaction to confirm the files are still valid and
complete.

## Regenerating before final submission

If I use Kiro again on this project, the latest messages land in the live session file. To refresh
these exports, re-copy the session's `messages.jsonl` from Kiro's session folder and re-run the same
three redactions above.
