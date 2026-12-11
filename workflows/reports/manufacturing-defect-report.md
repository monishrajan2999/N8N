# Workflow analysis: manufacturing-defect-report

- Workflow: **Manufacturing Defect Intake & Severity Alert** (id `dA3RJF8TcNBGxNcr`)
- Active in export: yes
- Analyzed: 2026-12-04T10:37:30.345Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Defect Report Form` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/manufacturing-defect-report`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `product_id` | text | yes | field-0 | - | - |
| `batch_number` | text | yes | field-1 | - | - |
| `defect_type` | select | yes | field-2 | - | - |
| `quantity` | number | yes | field-3 | - | - |
| `Severity` | select | no | field-4 | - | - |
| `Production Line` | text | no | field-5 | - | - |
| `Description` | textarea | no | field-6 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/manufacturing-defect-report.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Confirms with: "Thanks, the defect has been recorded."

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_MANUFACTURING_DEFECT_REPORT_FORM_URL=https://<your-n8n-host>/form/manufacturing-defect-report
N8N_MANUFACTURING_DEFECT_REPORT_AUTH_TYPE=none
```
