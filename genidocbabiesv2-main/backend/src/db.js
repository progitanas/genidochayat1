const fs = require("fs");
const path = require("path");

let mysqlPool = null;
let sqliteDb = null;
let workerEnv = null;

function resolveSqlitePath() {
  return process.env.LOCAL_SQLITE_PATH ||
    path.resolve(__dirname, "../database/genidoc-local.sqlite");
}

function normalizeNamedParams(params) {
  if (!params || Array.isArray(params)) return params;

  const normalized = {};
  for (const [key, value] of Object.entries(params)) {
    normalized[`:${key}`] = value;
  }
  return normalized;
}

function getSqliteDb() {
  if (sqliteDb) return sqliteDb;

  const { DatabaseSync } = eval('require("node:sqlite")');
  const sqlitePath = resolveSqlitePath();
  const shouldBootstrap = !fs.existsSync(sqlitePath);

  sqliteDb = new DatabaseSync(sqlitePath);
  sqliteDb.exec("PRAGMA foreign_keys = ON;");

  if (shouldBootstrap) {
    const schemaPath = path.resolve(__dirname, "../database/schema.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    sqliteDb.exec(schemaSql);
  }

  return sqliteDb;
}

async function getMysqlPool() {
  if (mysqlPool) return mysqlPool;
  if (!(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME)) {
    return null;
  }

  const mysql = eval('require("mysql2/promise")');
  mysqlPool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS || process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true,
  });

  return mysqlPool;
}

function setEnv(env) {
  workerEnv = env;
}

async function executeWithSqlite(sql, params = []) {
  const db = getSqliteDb();
  const statement = db.prepare(sql);
  const namedParams = normalizeNamedParams(params);
  const upperSql = sql.trim().toUpperCase();

  if (upperSql.startsWith("SELECT")) {
    return [statement.all(namedParams)];
  }

  const result = statement.run(namedParams);
  return [
    {
      insertId: Number(result.lastInsertRowid || 0),
      affectedRows: Number(result.changes || 0),
    },
  ];
}

async function execute(sql, params = [], env) {
  const targetEnv = env || workerEnv;

  if (targetEnv && targetEnv.DB) {
    throw new Error("D1 execution path is not enabled in this local runtime");
  }

  const mysql = await getMysqlPool();
  if (mysql) {
    return mysql.execute(sql, params);
  }

  return executeWithSqlite(sql, params);
}

async function getConnection() {
  return {
    execute,
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
  };
}

module.exports = { execute, getConnection, setEnv };
