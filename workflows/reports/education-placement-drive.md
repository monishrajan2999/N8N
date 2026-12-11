# Workflow analysis: education-placement-drive

- Workflow: **Placement 1 - Add Company Drive** (id `K3JudNEog7NKF36G`)
- Active in export: yes
- Analyzed: 2026-12-04T10:21:13.720Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Add Company Page` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/placement-add-company`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `Access Code` | text | yes | field-1 | - | - |
| `Company Name` | select | yes | field-3 | - | - |
| `Role` | select | yes | field-4 | - | - |
| `CTC in LPA` | number | yes | field-5 | - | - |
| `Batch` | select | yes | field-6 | - | - |
| `Drive Date` | date | yes | field-7 | - | - |
| `Min CGPA` | number | yes | field-9 | - | - |
| `Max Backlogs` | number | yes | field-10 | - | - |
| `Min 10th %` | number | no | field-11 | - | - |
| `Min 12th %` | number | no | field-12 | - | - |
| `Allowed Departments` | multiselect | yes | field-13 | - | - |
| `Deadline Date` | date | yes | field-15 | - | - |
| `Deadline Time` | text | no | field-16 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/education-placement-drive.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Access Denied, Deadline Not Valid, Confirm Page, No Eligible Students, Drive Cancelled, Drive Saved.

## Issues and notes

- This form has 2 pages. The hub shows the later pages as steps, with the choices n8n builds for them.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_EDUCATION_PLACEMENT_DRIVE_FORM_URL=https://<your-n8n-host>/form/placement-add-company
N8N_EDUCATION_PLACEMENT_DRIVE_AUTH_TYPE=none
```
