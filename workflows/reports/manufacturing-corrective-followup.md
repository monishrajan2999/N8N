# Workflow analysis: manufacturing-corrective-followup

- Workflow: **Corrective Action Follow-Up** (id `kouC7vvbZROvy3l8`)
- Active in export: yes
- Analyzed: 2026-12-04T12:07:18.899Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Run Now (Webhook)` (webhook)
- Method: `POST`
- Production URL: `<your n8n base URL>/webhook/corrective-followup-run`
- Authentication: `none`
- Other triggers: Daily at 9 AM (n8n-nodes-base.scheduleTrigger)

## Inputs

No input fields found.

## Output

- Response mode: `responseNode`
- "Respond With Result" responds with json: ={{ $json }}

## Issues and notes

- No input fields were found. The workflow may not need input; if it does, add pinned data to the trigger node or define inputs by hand.

## Server environment (backend/.env)

```dotenv
N8N_MANUFACTURING_CORRECTIVE_FOLLOWUP_WEBHOOK_URL=https://<your-n8n-host>/webhook/corrective-followup-run
N8N_MANUFACTURING_CORRECTIVE_FOLLOWUP_AUTH_TYPE=none
```
