# Workflow analysis: call-next

- Workflow: **Outpatient Queue Token** (id `JAtKBCjhDeo9W3yM`)
- Active in export: yes
- Analyzed: 2026-12-04T10:58:35.339Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Call Next Form` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/call-next`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `department` | select | yes | field-0 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/call-next.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Staff Result Page.

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_CALL_NEXT_FORM_URL=https://<your-n8n-host>/form/call-next
N8N_CALL_NEXT_AUTH_TYPE=none
```
