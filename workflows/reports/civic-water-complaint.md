# Workflow analysis: civic-water-complaint

- Workflow: **Water Supply and Leakage Complaint Management** (id `dDWDRwJmACPU3r2E`)
- Active in export: yes
- Analyzed: 2026-12-10T07:18:36.261Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Complaint Form` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/water-complaint`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `complaint_type` | select | yes | field-0 | - | - |
| `citizen_name` | text | yes | field-1 | - | - |
| `phone` | text | yes | field-2 | - | - |
| `email` | email | yes | field-3 | - | - |
| `area` | text | yes | field-4 | - | - |
| `location` | text | yes | field-5 | - | - |
| `leak_severity` | select | no | field-6 | - | - |
| `hours_without_water` | number | no | field-7 | - | - |
| `details` | textarea | no | field-8 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/civic-water-complaint.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Show Invalid Form Page, Show Complaint Received Page.

## Issues and notes

- Several HTTP triggers exist (Complaint Form, Resolve Link). Using "Complaint Form". Pick another with --webhook-node.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_CIVIC_WATER_COMPLAINT_FORM_URL=https://<your-n8n-host>/form/water-complaint
N8N_CIVIC_WATER_COMPLAINT_AUTH_TYPE=none
```
