import { loadServerConfig } from './config/env';
import { buildAppServer } from './server';

async function main() {
  const config = loadServerConfig();
  const { app, database, ocrProvider } = await buildAppServer(config);

  const shutdown = async () => {
    await app.close();
    await ocrProvider.terminate();
    database.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());

  await app.listen({ port: config.port, host: config.host });
  console.log(
    `AI Vathi backend API listening on http://${config.host}:${config.port} (Gemini configured: ${Boolean(config.geminiApiKey)})`
  );
}

main().catch((err) => {
  console.error('Failed to start AI Vathi backend:', err);
  process.exit(1);
});

