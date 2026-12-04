# Workflow analysis: take-token

- Workflow: **Outpatient Queue Token** (id `JAtKBCjhDeo9W3yM`)
- Active in export: yes
- Analyzed: 2026-12-04T10:58:35.336Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Take a Token Form` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/take-token`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `patient_name` | text | yes | field-0 | - | - |
| `phone` | text | yes | field-1 | - | - |
| `email` | email | yes | field-2 | - | - |
| `department` | select | yes | field-3 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/take-token.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Token Not Issued Page, Token Issued Page.

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_TAKE_TOKEN_FORM_URL=https://<your-n8n-host>/form/take-token
N8N_TAKE_TOKEN_AUTH_TYPE=none
```
