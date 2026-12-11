const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');
const DatabaseError = require('../errors/DatabaseError');

const LOCAL_DB_FILE = path.join(env.DATA_DIR, 'resumeiq-db.json');

const EMPTY_TABLES = {
  Users: [],
  Resumes: [],
  Skills: [],
  ResumeSkills: [],
  Jobs: [],
  JobSkills: [],
  Analyses: [],
  JobMatches: [],
  Recommendations: [],
  Notifications: []
};

const AUTO_INC_KEYS = {
  Users: 'user_id',
  Resumes: 'resume_id',
  Skills: 'skill_id',
  Jobs: 'job_id',
  Analyses: 'analysis_id',
  JobMatches: 'match_id',
  Recommendations: 'recommendation_id',
  Notifications: 'notification_id'
};

class DatabaseManager {
  constructor() {
    this.mode = null; // 'mysql' | 'local'
    this.pool = null;
    this.store = null;
    this.sequences = {};
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    // Production connects only to its configured database; development may create it.
    try {
      const connectionOptions = {
        host: env.DB_HOST,
        port: env.DB_PORT,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        connectTimeout: 2500
      };
      if (env.NODE_ENV === 'production') {
        connectionOptions.database = env.DB_NAME;
      }

      const conn = await mysql.createConnection(connectionOptions);
      try {
        if (env.NODE_ENV !== 'production') {
          await conn.query(
            `CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`
          );
        }
      } finally {
        await conn.end();
      }

      this.pool = mysql.createPool({
        host: env.DB_HOST,
        port: env.DB_PORT,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        multipleStatements: true
      });

      // Verify schema tables exist; if not, run database/schema.sql
      const [tables] = await this.pool.query('SHOW TABLES');
      if (tables.length < 11) {
        const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
        if (!fs.existsSync(schemaPath)) {
          throw new Error('Database schema file is missing.');
        }
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        await this.pool.query(schemaSql);
      }

      this.mode = 'mysql';
      this.initialized = true;
      console.log(`[DB] Connected to MySQL 8 (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`);
      return;
    } catch (err) {
      if (this.pool) {
        try { await this.pool.end(); } catch (_) {}
        this.pool = null;
      }
      if (env.NODE_ENV === 'production') {
        console.error(`[DB] Production MySQL connection failed: ${err.message}`);
        throw new DatabaseError('Production requires a reachable MySQL database. Check the database environment settings.');
      }
      console.warn(`[DB] MySQL unavailable (${err.message}). Using local persistent relational store.`);
    }

    // Fallback to persistent local relational store (mirrors all 11 tables in schema.sql)
    if (!fs.existsSync(env.DATA_DIR)) {
      fs.mkdirSync(env.DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(LOCAL_DB_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, 'utf8'));
        this.store = { ...structuredClone(EMPTY_TABLES), ...(parsed.tables || {}) };
        this.sequences = parsed.sequences || {};
      } catch (_) {
        this.store = structuredClone(EMPTY_TABLES);
        this.sequences = {};
      }
    } else {
      this.store = structuredClone(EMPTY_TABLES);
      this.sequences = {};
    }

    for (const [table, pk] of Object.entries(AUTO_INC_KEYS)) {
      const maxId = (this.store[table] || []).reduce((max, row) => Math.max(max, Number(row[pk]) || 0), 0);
      this.sequences[table] = Math.max(this.sequences[table] || 0, maxId);
    }

    this.mode = 'local';
    this.initialized = true;
    this.persistLocal();
    console.log(`[DB] Local persistent store ready at ${LOCAL_DB_FILE}`);
  }

  isMySql() {
    return this.mode === 'mysql';
  }

  persistLocal() {
    if (this.mode !== 'local') return;
    fs.writeFileSync(
      LOCAL_DB_FILE,
      JSON.stringify({ sequences: this.sequences, tables: this.store }, null, 2),
      'utf8'
    );
  }

  nextId(table) {
    this.sequences[table] = (this.sequences[table] || 0) + 1;
    return this.sequences[table];
  }

  async query(sql, params = []) {
    if (!this.initialized) await this.init();
    if (this.mode !== 'mysql') {
      throw new DatabaseError('Direct SQL query called while running in local store mode.');
    }
    try {
      const [rows] = await this.pool.execute(sql, params);
      return rows;
    } catch (err) {
      console.error('[DB SQL Error]', err.message);
      throw new DatabaseError('Database operation failed.');
    }
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }
}

module.exports = new DatabaseManager();
