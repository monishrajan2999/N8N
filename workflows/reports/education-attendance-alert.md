# Workflow analysis: education-attendance-alert

- Workflow: **Education Dept - Attendance and Performance Alert** (id `kSqcoX4KMWMpoKKX`)
- Active in export: yes
- Analyzed: 2026-12-03T12:18:43.596Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Attendance Upload Page` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/education-attendance-alert`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `Access Code` | text | yes | field-0 | - | - |
| `Report Period` | text | yes | field-1 | - | - |
| `Teacher Email` | email | yes | field-2 | - | - |
| `Student Data` | file | yes | field-3 | - | - |
| `Minimum Attendance Percentage` | number | no | field-4 | - | - |
| `Minimum Average Marks Percentage` | number | no | field-5 | - | - |
| `Send Mode` | select | yes | field-6 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/education-attendance-alert.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Access Denied, Done, Alerts Cancelled.

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_EDUCATION_ATTENDANCE_ALERT_FORM_URL=https://<your-n8n-host>/form/education-attendance-alert
N8N_EDUCATION_ATTENDANCE_ALERT_AUTH_TYPE=none
```
