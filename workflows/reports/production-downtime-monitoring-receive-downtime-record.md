# Workflow analysis: production-downtime-monitoring-receive-downtime-record

- Workflow: **Production Downtime Monitoring & Alert** (id `pCXB9SZlyfLp7apa`)
- Active in export: yes
- Analyzed: 2026-12-07T12:07:29.125Z
- Status in hub: ready once the env variables are set

## Trigger

- Node: `Receive Downtime Record` (webhook)
- Method: `POST`
- Production URL: `<your n8n base URL>/webhook/machine-downtime`
- Authentication: `none`
- Other triggers: Every 15 Minutes (n8n-nodes-base.scheduleTrigger)

## Inputs

No input fields found.

## Output

- Response mode: `onReceived`
- Responds immediately when the webhook is called; the workflow result is not returned.

## Issues and notes

- No input fields were found. The workflow may not need input; if it does, add pinned data to the trigger node or define inputs by hand.
- This workflow responds as soon as it starts, so the hub can confirm the start but cannot show its result.

## Server environment (backend/.env)

```dotenv
N8N_PRODUCTION_DOWNTIME_MONITORING_RECEIVE_DOWNTIME_RECORD_WEBHOOK_URL=https://<your-n8n-host>/webhook/machine-downtime
N8N_PRODUCTION_DOWNTIME_MONITORING_RECEIVE_DOWNTIME_RECORD_AUTH_TYPE=none
```
