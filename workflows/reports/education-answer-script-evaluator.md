# Workflow analysis: education-answer-script-evaluator

- Workflow: **Education Dept - Free Answer Script Evaluator** (id `an6NJIZXbeOAK90N`)
- Active in export: yes
- Analyzed: 2026-12-03T12:18:43.733Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Teacher Evaluation Page` (form)
- Method: `POST`
- Production URL: `<your n8n base URL>/form/education-answer-script-evaluator`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `Access Code` | text | yes | field-0 | - | - |
| `Exam Title` | text | yes | field-1 | - | - |
| `Subject` | text | yes | field-2 | - | - |
| `Teacher Email` | email | yes | field-3 | - | - |
| `Marking Scheme` | file | yes | field-4 | - | - |
| `Student Answers` | file | yes | field-5 | - | - |
| `Strictness` | select | no | field-6 | - | - |
| `Pass Percentage` | number | no | field-7 | - | - |
| `Send Mode` | select | no | field-8 | - | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/education-answer-script-evaluator.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `onReceived`
- Shows n8n form pages after submission: Access Denied, Done, Sending Cancelled.

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
# Shared by all form systems:
N8N_BASE_URL=https://<your-n8n-host>
# Optional override for this form: N8N_EDUCATION_ANSWER_SCRIPT_EVALUATOR_FORM_URL=https://<your-n8n-host>/form/education-answer-script-evaluator
N8N_EDUCATION_ANSWER_SCRIPT_EVALUATOR_AUTH_TYPE=none
```
