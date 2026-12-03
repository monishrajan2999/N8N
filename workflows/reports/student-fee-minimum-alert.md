# Workflow analysis: student-fee-minimum-alert

- Workflow: **Education Dept - Student Fee Minimum Payment Alert** (id `d2667ZLKwKBD2ruc`)
- Active in export: yes
- Analyzed: 2026-12-03T12:18:43.455Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Fee Alert Page` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/student-fee-minimum-alert`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `Access Code` | text | yes | field-0 | - | - |
| `Term or Fee Name` | text | yes | field-1 | - | - |
| `Staff Email` | email | yes | field-2 | - | - |
| `Fee Data` | file | yes | field-3 | - | - |
| `Minimum Fee Percentage` | number | yes | field-4 | - | - |
| `Payment Deadline` | date | yes | field-5 | - | - |
| `Payment Instructions` | textarea | yes | field-6 | - | - |
| `Contact Details` | text | yes | field-7 | - | - |
| `Remind Students Already Reminded For This Term` | select | no | field-8 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/student-fee-minimum-alert.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `lastNode`
- Shows n8n form pages after submission: Access Denied Page, Invalid Form Values Page, Cancelled Page, Done.

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_STUDENT_FEE_MINIMUM_ALERT_FORM_URL=https://<your-n8n-host>/form/student-fee-minimum-alert
N8N_STUDENT_FEE_MINIMUM_ALERT_AUTH_TYPE=none
```
