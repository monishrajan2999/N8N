# Workflow analysis: civic-complaint-registration

- Workflow: **Citizen Complaint Registration** (id `cIc5vzrCdkECA1im`)
- Active in export: **no**
- Analyzed: 2026-12-10T07:18:35.827Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Complaint Form` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/civic-citizen-complaint`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `citizen_name` | text | yes | field-0 | - | - |
| `citizen_email` | email | yes | field-1 | - | - |
| `category` | select | yes | field-2 | - | - |
| `location` | text | yes | field-3 | - | - |
| `description` | textarea | yes | field-4 | - | - |
| `severity` | select | yes | field-5 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/civic-complaint-registration.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Confirms with: "Thank you. Your complaint has been registered and a confirmation email is on its way."

## Issues and notes

- The export says the workflow is inactive. Production webhooks and forms only work while the workflow is active.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_CIVIC_COMPLAINT_REGISTRATION_FORM_URL=https://<your-n8n-host>/form/civic-citizen-complaint
N8N_CIVIC_COMPLAINT_REGISTRATION_AUTH_TYPE=none
```
