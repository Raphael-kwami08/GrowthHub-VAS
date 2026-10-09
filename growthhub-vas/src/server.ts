import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";
import { startScheduler } from "./jobs/scheduler";
import { startWorkers } from "./queue/workers";

const app = createApp();

app.listen(env.PORT, () => {
  logger.info(`GrowthHub API listening on port ${env.PORT} (${env.NODE_ENV})`);
  startWorkers();
  startScheduler();
});
