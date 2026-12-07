# Workflow analysis: 548c0f4b-42e0-43de-87dd-a9634eb5eff0

- Workflow: **Production Downtime Monitoring & Alert** (id `pCXB9SZlyfLp7apa`)
- Active in export: yes
- Analyzed: 2026-12-07T12:07:29.129Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `On form submission` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/548c0f4b-42e0-43de-87dd-a9634eb5eff0`
- Authentication: `none`
- Other triggers: Every 15 Minutes (n8n-nodes-base.scheduleTrigger)

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `Machine ID` | text | no | field-0 | - | - |
| `Production Line` | text | no | field-1 | - | - |
| `Status` | select | no | field-2 | - | - |
| `Downtime Reason` | text | no | field-3 | - | - |
| `Allowed Downtime Minutes` | number | no | field-4 | - | - |
| `Machine Name` | text | no | field-5 | - | - |
| `Downtime Start` | date | no | field-6 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/548c0f4b-42e0-43de-87dd-a9634eb5eff0.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Confirms the submission.

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_548C0F4B_42E0_43DE_87DD_A9634EB5EFF0_FORM_URL=https://<your-n8n-host>/form/548c0f4b-42e0-43de-87dd-a9634eb5eff0
N8N_548C0F4B_42E0_43DE_87DD_A9634EB5EFF0_AUTH_TYPE=none
```
