# Workflow analysis: blood-donor-registration

- Workflow: **Blood Donor Matching** (id `P36xhC2JMsNqmgLm`)
- Active in export: yes
- Analyzed: 2026-12-03T11:54:27.739Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Donor Registration` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/blood-donor-registration`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `full_name` | text | yes | field-0 | - | - |
| `phone` | text | yes | field-1 | - | - |
| `email` | email | yes | field-2 | - | - |
| `blood_group` | select | yes | field-3 | - | - |
| `city` | text | yes | field-4 | - | - |
| `last_donation_date` | date | no | field-5 | - | - |
| `consent` | multiselect | yes | field-6 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/blood-donor-registration.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Confirms with: "Thank you for registering as a blood donor. We will email you when your blood group is needed."

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_BLOOD_DONOR_REGISTRATION_FORM_URL=https://<your-n8n-host>/form/blood-donor-registration
N8N_BLOOD_DONOR_REGISTRATION_AUTH_TYPE=none
```
