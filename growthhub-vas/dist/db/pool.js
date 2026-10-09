"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.query = query;
exports.withTransaction = withTransaction;
const pg_1 = require("pg");
const env_1 = require("../config/env");
exports.pool = new pg_1.Pool({
    connectionString: env_1.env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30_000,
});
exports.pool.on("error", (err) => {
    // A background/idle client error should not crash the whole process.
    // eslint-disable-next-line no-console
    console.error("Unexpected PG pool error", err);
});
/** Run a query with a connection borrowed from the pool. */
async function query(text, params) {
    const result = await exports.pool.query(text, params);
    return result.rows;
}
/** Run a set of queries inside a single transaction. */
async function withTransaction(fn) {
    const client = await exports.pool.connect();
    try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
    }
    catch (err) {
        await client.query("ROLLBACK");
        throw err;
    }
    finally {
        client.release();
    }
}
//# sourceMappingURL=pool.js.map