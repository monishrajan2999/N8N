# Workflow analysis: civic-garbage-complaint

- Workflow: **Garbage Collection Complaint Management** (id `l8F59SKkH3FSvjgK`)
- Active in export: yes
- Analyzed: 2026-12-10T07:18:35.993Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Complaint Form` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/garbage-complaint`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `citizen_name` | text | yes | field-0 | - | - |
| `phone` | text | yes | field-1 | - | - |
| `email` | email | yes | field-2 | - | - |
| `area` | text | yes | field-3 | - | - |
| `landmark` | text | yes | field-4 | - | - |
| `problem` | select | yes | field-5 | - | - |
| `details` | textarea | no | field-6 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/civic-garbage-complaint.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Show Invalid Phone Page, Show Complaint Received Page.

## Issues and notes

- Several HTTP triggers exist (Complaint Form, Resolve Link). Using "Complaint Form". Pick another with --webhook-node.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_CIVIC_GARBAGE_COMPLAINT_FORM_URL=https://<your-n8n-host>/form/garbage-complaint
N8N_CIVIC_GARBAGE_COMPLAINT_AUTH_TYPE=none
```
