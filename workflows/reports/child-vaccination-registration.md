# Workflow analysis: child-vaccination-registration

- Workflow: **Child Vaccination Reminders** (id `aJVJ84yRRi0vD2AD`)
- Active in export: **no**
- Analyzed: 2026-12-03T11:54:27.746Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Child Registration` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/child-vaccination-registration`
- Authentication: `none`
- Other triggers: Daily Check (n8n-nodes-base.scheduleTrigger)

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `parent_name` | text | yes | field-0 | - | - |
| `parent_email` | email | yes | field-1 | - | - |
| `parent_phone` | text | yes | field-2 | - | - |
| `child_name` | text | yes | field-3 | - | - |
| `date_of_birth` | date | yes | field-4 | - | - |
| `consent` | multiselect | yes | field-5 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/child-vaccination-registration.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Confirms with: "Thank you. Your child is registered and the vaccine calendar has been emailed to you."

## Issues and notes

- The export says the workflow is inactive. Production webhooks and forms only work while the workflow is active.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_CHILD_VACCINATION_REGISTRATION_FORM_URL=https://<your-n8n-host>/form/child-vaccination-registration
N8N_CHILD_VACCINATION_REGISTRATION_AUTH_TYPE=none
```
