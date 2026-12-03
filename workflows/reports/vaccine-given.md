# Workflow analysis: vaccine-given

- Workflow: **Child Vaccination Reminders** (id `aJVJ84yRRi0vD2AD`)
- Active in export: **no**
- Analyzed: 2026-12-03T11:54:27.750Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Vaccine Given` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/vaccine-given`
- Authentication: `none`
- Other triggers: Daily Check (n8n-nodes-base.scheduleTrigger)

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `parent_email` | email | yes | field-0 | - | - |
| `child_name` | text | yes | field-1 | - | - |
| `vaccine` | select | yes | field-2 | - | - |
| `date_given` | date | yes | field-3 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/vaccine-given.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Confirms with: "Recorded. The parent will be emailed."

## Issues and notes

- The export says the workflow is inactive. Production webhooks and forms only work while the workflow is active.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_VACCINE_GIVEN_FORM_URL=https://<your-n8n-host>/form/vaccine-given
N8N_VACCINE_GIVEN_AUTH_TYPE=none
```
