# Workflow analysis: education-exam-hall-ticket

- Workflow: **Exam Hall Ticket and Seating Manager** (id `tFNYyEgXUWE6oGb9`)
- Active in export: yes
- Analyzed: 2026-12-04T10:21:13.869Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Exam Setup Page` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/exam-hall-ticket`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `Access Code` | text | yes | field-1 | - | - |
| `Officer Email` | email | yes | field-2 | - | - |
| `Exam Name` | text | yes | field-4 | - | - |
| `Subject` | text | yes | field-5 | - | - |
| `Exam Date` | date | yes | field-6 | - | - |
| `Session` | select | yes | field-7 | - | - |
| `Start Time` | text | no | field-8 | - | - |
| `Report Before (minutes)` | number | no | field-9 | - | - |
| `Batch` | select | yes | field-11 | - | - |
| `Departments` | multiselect | yes | field-12 | - | - |
| `Minimum Attendance %` | number | yes | field-14 | - | - |
| `Hold Back Pending Fees` | select | yes | field-15 | - | - |
| `Rooms` | textarea | yes | field-17 | - | - |
| `Seats Per Bench` | select | yes | field-18 | - | - |
| `Randomise Seating` | select | yes | field-19 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/education-exam-hall-ticket.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Access Denied, Confirm Page, Cannot Create Exam, Exam Cancelled, Exam Saved.

## Issues and notes

- This form has 2 pages. The hub shows the later pages as steps, with the choices n8n builds for them.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_EDUCATION_EXAM_HALL_TICKET_FORM_URL=https://<your-n8n-host>/form/exam-hall-ticket
N8N_EDUCATION_EXAM_HALL_TICKET_AUTH_TYPE=none
```
