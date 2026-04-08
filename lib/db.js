import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

let dbInstance = null;

async function getDB() {
    if (dbInstance) return dbInstance;
    
    // Create a local SQLite database file in the project folder
    dbInstance = await open({
        filename: path.join(process.cwd(), 'database.sqlite'),
        driver: sqlite3.Database
    });

    // Auto-create tables for testing
    await dbInstance.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            status TEXT DEFAULT 'To Do',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            description TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `);

    return dbInstance;
}

// Export a wrapper that mimics mysql2/promise API
// so we don't have to change any API routes!
const db = {
    query: async (sql, params = []) => {
        const sqldb = await getDB();
        
        const isSelect = sql.trim().toUpperCase().startsWith('SELECT');
        if (isSelect) {
            const rows = await sqldb.all(sql, params);
            return [rows, null];
        } else {
            // INSERT, UPDATE, DELETE
            const result = await sqldb.run(sql, params);
            return [{ 
                insertId: result.lastID, 
                affectedRows: result.changes 
            }, null];
        }
    }
};

export default db;
