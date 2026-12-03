import { loadConfig } from './config.js';
import { loadSystems, resolveRuntime } from './systems.js';
import { createApp } from './server.js';

const { config, problems } = loadConfig();
if (problems.length) {
  console.error('Configuration errors (see backend/.env.example):');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

let systems;
try {
  systems = loadSystems(config.systemsDir);
} catch (err) {
  console.error(`Could not load system definitions from ${config.systemsDir}:\n  ${err.message}`);
  process.exit(1);
}

const app = createApp({ config, systems });
const server = app.listen(config.port, () => {
  console.log(`${config.appName} API listening on http://localhost:${config.port}`);
  console.log(`Auth: ${config.auth.enabled ? 'enabled' : 'DISABLED'}`);
  for (const sys of systems.values()) {
    if (sys.hidden) continue;
    const rt = resolveRuntime(sys, config.env);
    console.log(`  - ${sys.id} (${sys.name}): ${rt.ready ? 'ready' : `not ready: ${rt.issues.join(' ')}`}`);
  }
  if (systems.size === 0) console.log('  No systems found. Run "npm run analyze" on your n8n exports.');
});

// Long-running workflows: keep the socket open at least as long as the n8n timeout.
server.requestTimeout = 0;
server.headersTimeout = 65_000;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down.`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}
