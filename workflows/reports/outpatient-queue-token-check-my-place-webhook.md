# Workflow analysis: outpatient-queue-token-check-my-place-webhook

- Workflow: **Outpatient Queue Token** (id `JAtKBCjhDeo9W3yM`)
- Active in export: yes
- Analyzed: 2026-12-04T10:58:35.343Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Check My Place Webhook` (webhook)
- Method: `GET`
- Production URL: `<your n8n base URL>/webhook/queue-status`
- Authentication: `none`

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `token` | text | no | query | Get Department Tokens For Status, Build Status Page | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/outpatient-queue-token-check-my-place-webhook.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `responseNode`
- "Show Status Page" responds with text: ={{ $json.html }}

## Issues and notes

- None.

## Server environment (backend/.env)

```dotenv
N8N_OUTPATIENT_QUEUE_TOKEN_CHECK_MY_PLACE_WEBHOOK_WEBHOOK_URL=https://<your-n8n-host>/webhook/queue-status
N8N_OUTPATIENT_QUEUE_TOKEN_CHECK_MY_PLACE_WEBHOOK_AUTH_TYPE=none
```
