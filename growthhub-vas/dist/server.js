"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const env_1 = require("./config/env");
const logger_1 = require("./utils/logger");
const scheduler_1 = require("./jobs/scheduler");
const workers_1 = require("./queue/workers");
const app = (0, app_1.createApp)();
app.listen(env_1.env.PORT, () => {
    logger_1.logger.info(`GrowthHub API listening on port ${env_1.env.PORT} (${env_1.env.NODE_ENV})`);
    (0, workers_1.startWorkers)();
    (0, scheduler_1.startScheduler)();
});
//# sourceMappingURL=server.js.map