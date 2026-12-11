# Workflow analysis: manufacturing-inventory-stock

- Workflow: **Inventory Low Stock Alert** (id `MPd4kT1FaDG7krOB`)
- Active in export: yes
- Analyzed: 2026-12-04T12:07:18.378Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Receive Inventory Data` (webhook)
- Method: `POST`
- Production URL: `<your n8n base URL>/webhook/inventory-stock`
- Authentication: `none`
- Other triggers: Daily Stock Check (n8n-nodes-base.scheduleTrigger)

## Inputs

| Field | Type | Required | From | Used by | Sample |
|---|---|---|---|---|---|
| `item_name` | text | no | body | Normalize Item | - |
| `item_id` | text | no | body | Normalize Item | - |
| `available_quantity` | text | no | body | Normalize Item | - |
| `minimum_stock_level` | text | no | body | Normalize Item | - |
| `responsible_email` | text | no | body | Normalize Item | - |

Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in
`backend/systems/manufacturing-inventory-stock.json`. Re-running the analyzer keeps those edits.

## Output

- Response mode: `responseNode`
- "Respond With Stock Result" responds with json: ={{ $json }}; "Respond With Check Result" responds with json: ={{ $json }}

## Issues and notes

- Several HTTP triggers exist (Receive Inventory Data, Run Stock Check Now). Using "Receive Inventory Data". Pick another with --webhook-node.

## Server environment (backend/.env)

```dotenv
N8N_MANUFACTURING_INVENTORY_STOCK_WEBHOOK_URL=https://<your-n8n-host>/webhook/inventory-stock
N8N_MANUFACTURING_INVENTORY_STOCK_AUTH_TYPE=none
```
