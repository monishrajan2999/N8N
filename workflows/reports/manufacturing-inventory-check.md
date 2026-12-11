# Workflow analysis: manufacturing-inventory-check

- Workflow: **Inventory Low Stock Alert** (id `MPd4kT1FaDG7krOB`)
- Active in export: yes
- Analyzed: 2026-12-04T12:07:18.586Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Run Stock Check Now` (webhook)
- Method: `POST`
- Production URL: `<your n8n base URL>/webhook/inventory-check-now`
- Authentication: `none`
- Other triggers: Daily Stock Check (n8n-nodes-base.scheduleTrigger)

## Inputs

No input fields found.

## Output

- Response mode: `responseNode`
- "Respond With Stock Result" responds with json: ={{ $json }}; "Respond With Check Result" responds with json: ={{ $json }}

## Issues and notes

- Several HTTP triggers exist (Receive Inventory Data, Run Stock Check Now). Using "Run Stock Check Now". Pick another with --webhook-node.
- No input fields were found. The workflow may not need input; if it does, add pinned data to the trigger node or define inputs by hand.

## Server environment (backend/.env)

```dotenv
N8N_MANUFACTURING_INVENTORY_CHECK_WEBHOOK_URL=https://<your-n8n-host>/webhook/inventory-check-now
N8N_MANUFACTURING_INVENTORY_CHECK_AUTH_TYPE=none
```
