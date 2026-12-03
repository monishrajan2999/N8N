# Workflow analysis: visitor-pass-and-visiting-hours-decision-link

- Workflow: **Visitor Pass and Visiting Hours** (id `DD9iD3cyoktXMhQL`)
- Active in export: **no**
- Analyzed: 2026-12-03T11:54:27.757Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Decision Link` (webhook)
- Method: `GET`
- Production URL: `<your n8n base URL>/webhook/visit-decision`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `pass` | text | no | query | Find Request | - |
| `token` | text | no | query | Find Request | - |
| `decision` | text | no | query | Record Decision, Approved? | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/visitor-pass-and-visiting-hours-decision-link.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `responseNode`
- "Respond: Approved" responds with text: Visit approved. The visitor has been emailed the pass.; "Respond: Declined" responds with text: Visit declined. The visitor has been emailed.; "Respond: Already Decided" responds with text: This request was already decided, or the link is not valid.

## Issues and notes

- The export says the workflow is inactive. Production webhooks and forms only work while the workflow is active.

## Server environment (backend/.env)

```dotenv
N8N_VISITOR_PASS_AND_VISITING_HOURS_DECISION_LINK_WEBHOOK_URL=https://<your-n8n-host>/webhook/visit-decision
N8N_VISITOR_PASS_AND_VISITING_HOURS_DECISION_LINK_AUTH_TYPE=none
```
