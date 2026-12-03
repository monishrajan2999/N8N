# Workflow analysis: visitor-pass-request

- Workflow: **Visitor Pass and Visiting Hours** (id `DD9iD3cyoktXMhQL`)
- Active in export: **no**
- Analyzed: 2026-12-03T11:54:27.753Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Visit Request` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/visitor-pass-request`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `visitor_name` | text | yes | field-0 | - | - |
| `visitor_phone` | text | yes | field-1 | - | - |
| `visitor_email` | email | yes | field-2 | - | - |
| `id_type` | select | yes | field-3 | - | - |
| `patient_name` | text | yes | field-4 | - | - |
| `patient_id` | text | yes | field-5 | - | - |
| `ward` | select | yes | field-6 | - | - |
| `relationship` | select | yes | field-7 | - | - |
| `visit_date` | date | yes | field-8 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/visitor-pass-request.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Choose Visit Time Page, Show No Visit Times Page, Show Request Rejected Page, Show Request Sent Page.

## Issues and notes

- The export says the workflow is inactive. Production webhooks and forms only work while the workflow is active.
- This form has 2 pages. The hub shows the later pages as steps, with the choices n8n builds for them.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_VISITOR_PASS_REQUEST_FORM_URL=https://<your-n8n-host>/form/visitor-pass-request
N8N_VISITOR_PASS_REQUEST_AUTH_TYPE=none
```
