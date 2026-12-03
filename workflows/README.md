# n8n workflow exports

Put one n8n workflow export per file here, named after the hub system it belongs to:

```
workflows/system-a.json
workflows/system-b.json
workflows/system-c.json
```

Export in n8n: open the workflow, then **⋯ menu → Download**.

Then run `npm run analyze` from the project root. For each file it writes:

- `backend/systems/<id>.json`: the inputs, method and response mode the hub uses for that system
- `workflows/reports/<id>.md`: what the analyzer found, plus the env variables to set

The analyzer reads the exports only. It never changes a workflow.

Exports hold webhook paths and credential names (not credential secrets). Treat them as internal files.
