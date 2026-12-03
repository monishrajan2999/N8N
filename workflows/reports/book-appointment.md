# Workflow analysis: book-appointment

- Workflow: **Appointment Slot Booking** (id `PpBhIyQQvF092gTz`)
- Active in export: **no**
- Analyzed: 2026-12-03T11:54:27.733Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Book Appointment` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/book-appointment`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `full_name` | text | yes | field-0 | - | - |
| `phone` | text | yes | field-1 | - | - |
| `email` | email | no | field-2 | - | - |
| `patient_id` | text | no | field-3 | - | - |
| `department` | select | yes | field-4 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/book-appointment.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Choose Slot Page, No Slots Page, Slot Taken Page, Booking Confirmed Page, Booking Failed Page.

## Issues and notes

- The export says the workflow is inactive. Production webhooks and forms only work while the workflow is active.
- This form has 2 pages. The hub shows the later pages as steps, with the choices n8n builds for them.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_BOOK_APPOINTMENT_FORM_URL=https://<your-n8n-host>/form/book-appointment
N8N_BOOK_APPOINTMENT_AUTH_TYPE=none
```
