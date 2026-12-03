# Workflow analysis: blood-request

- Workflow: **Blood Donor Matching** (id `P36xhC2JMsNqmgLm`)
- Active in export: yes
- Analyzed: 2026-12-03T11:54:27.743Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Blood Request` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/blood-request`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `patient_name` | text | yes | field-0 | - | - |
| `blood_group` | select | yes | field-1 | - | - |
| `units` | number | yes | field-2 | - | - |
| `city` | text | yes | field-3 | - | - |
| `hospital` | text | yes | field-4 | - | - |
| `urgency` | select | yes | field-5 | - | - |
| `contact_name` | text | yes | field-6 | - | - |
| `contact_phone` | text | yes | field-7 | - | - |
| `requester_email` | email | yes | field-8 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/blood-request.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Confirms with: "Request received. Matching donors are being emailed now. You will get an email with the result."

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_BLOOD_REQUEST_FORM_URL=https://<your-n8n-host>/form/blood-request
N8N_BLOOD_REQUEST_AUTH_TYPE=none
```
