import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function normalizeParam(value) {
  if (value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return value;
}

class D1PreparedStatementAdapter {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...values) {
    return new D1PreparedStatementAdapter(
      this.db,
      this.sql,
      values.map(normalizeParam)
    );
  }

  async first(columnName) {
    const stmt = this.db.prepare(this.sql);
    const row = stmt.get(...this.params);
    if (!row) return null;
    if (columnName) {
      return row[columnName] ?? null;
    }
    return { ...row };
  }

  async all() {
    const stmt = this.db.prepare(this.sql);
    const rows = stmt.all(...this.params).map((r) => ({ ...r }));
    return {
      success: true,
      results: rows,
      meta: {
        changes: 0,
        last_row_id: 0,
      },
    };
  }

  async run() {
    const stmt = this.db.prepare(this.sql);
    const trimmed = this.sql.trim().toUpperCase();
    // Statements returning rows via RETURNING or SELECT should tolerate run() safely
    if (trimmed.includes('RETURNING ')) {
      const rows = stmt.all(...this.params).map((r) => ({ ...r }));
      return {
        success: true,
        results: rows,
        meta: {
          changes: rows.length,
          last_row_id: 0,
        },
      };
    }
    const info = stmt.run(...this.params);
    return {
      success: true,
      results: [],
      meta: {
        changes: Number(info.changes ?? 0),
        last_row_id: Number(info.lastInsertRowid ?? 0),
      },
    };
  }
}

export class D1SqliteAdapter {
  constructor(db) {
    this.db = db;
  }

  prepare(sql) {
    return new D1PreparedStatementAdapter(this.db, sql, []);
  }

  async batch(statements) {
    const results = [];
    this.db.exec('BEGIN');
    try {
      for (const stmt of statements) {
        const trimmed = stmt.sql.trim().toUpperCase();
        if (trimmed.startsWith('SELECT') || trimmed.includes('RETURNING ')) {
          results.push(await stmt.all());
        } else {
          results.push(await stmt.run());
        }
      }
      this.db.exec('COMMIT');
      return results;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  async exec(sql) {
    this.db.exec(sql);
    return { count: 1, duration: 0 };
  }
}

export function createTestD1Database(migrationsDir = path.resolve('migrations')) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    sqlite.exec(sql);
  }

  return {
    sqlite,
    d1: new D1SqliteAdapter(sqlite),
    appliedMigrations: files,
  };
}
