import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { exampleScripts } from './example-scripts';

export type ScriptType = 'utilisateur' | 'exemple';
export type ScriptInput = { name: string; code: string; mode: 'read' | 'write' };
export type ScriptSummary = { id: string; name: string; mode: 'read' | 'write'; type: ScriptType; updatedAt: string };
export type SavedScript = ScriptSummary & { code: string };
export type ScriptVersion = ScriptInput & { id: number; scriptId: string; createdAt: string };
export class ScriptError extends Error {
    constructor(message: string, public status: number) { super(message); }
}

export class ScriptStore {
    private db: DatabaseSync;
    private writing = false;

    constructor(path: string) {
        this.db = new DatabaseSync(path);
        this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
            CREATE TABLE IF NOT EXISTS saved_scripts (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL UNIQUE,
                code TEXT NOT NULL,
                mode TEXT NOT NULL CHECK(mode IN ('read','write')),
                type TEXT NOT NULL DEFAULT 'utilisateur' CHECK(type IN ('utilisateur','exemple')),
                updated_at TEXT NOT NULL
            )`);
        this.db.exec('BEGIN IMMEDIATE');
        try {
            if (!this.db.prepare("SELECT 1 FROM pragma_table_info('saved_scripts') WHERE name='type'").get()) {
                this.db.exec("ALTER TABLE saved_scripts ADD COLUMN type TEXT NOT NULL DEFAULT 'utilisateur' CHECK(type IN ('utilisateur','exemple'))");
            }
            const initializeHistory = !this.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='script_history'").get();
            this.db.exec(`CREATE TABLE IF NOT EXISTS script_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                script_id TEXT NOT NULL REFERENCES saved_scripts(id) ON DELETE CASCADE,
                name TEXT NOT NULL, code TEXT NOT NULL,
                mode TEXT NOT NULL CHECK(mode IN ('read','write')), created_at TEXT NOT NULL
            ); CREATE INDEX IF NOT EXISTS script_history_by_script ON script_history(script_id,id DESC);`);
            if (initializeHistory) this.db.exec(`INSERT INTO script_history(script_id,name,code,mode,created_at)
                SELECT id,name,code,mode,updated_at FROM saved_scripts WHERE type='utilisateur' ORDER BY updated_at,id;`);
            const byId = this.db.prepare('SELECT name,type,code,mode FROM saved_scripts WHERE id=?');
            const byName = this.db.prepare('SELECT id FROM saved_scripts WHERE name=?');
            const insert = this.db.prepare("INSERT INTO saved_scripts(id,name,code,mode,type,updated_at) VALUES (?,?,?,?,'exemple',?)");
            const updateExample = this.db.prepare("UPDATE saved_scripts SET name=?,code=?,mode=?,updated_at=? WHERE id=? AND type='exemple'");
            for (const example of exampleScripts) {
                const existing = byId.get(example.id);
                let name: string = example.name, suffix = 2;
                while (true) {
                    const occupied = byName.get(name);
                    if (!occupied || occupied.id === example.id) break;
                    name = example.name + ' (' + suffix++ + ')';
                }
                if (existing) {
                    if (existing.type === 'exemple' && (existing.name !== name || existing.code !== example.code || existing.mode !== example.mode)) {
                        updateExample.run(name, example.code, example.mode, new Date().toISOString(), example.id);
                    }
                    continue;
                }
                insert.run(example.id, name, example.code, example.mode, new Date().toISOString());
            }
            this.db.exec('COMMIT');
        } catch (error) { this.db.exec('ROLLBACK'); this.db.close(); throw error; }
    }

    private atomic<T>(work: () => T): T {
        if (this.writing) return work();
        this.db.exec('BEGIN IMMEDIATE'); this.writing = true;
        try { const result = work(); this.db.exec('COMMIT'); return result; }
        catch (error) { this.db.exec('ROLLBACK'); throw error; }
        finally { this.writing = false; }
    }

    private record(script: SavedScript): void {
        this.db.prepare('INSERT INTO script_history(script_id,name,code,mode,created_at) VALUES (?,?,?,?,?)')
            .run(script.id, script.name, script.code, script.mode, script.updatedAt);
    }

    private userScript(id: string): SavedScript {
        const script = this.get(id);
        if (!script) throw new ScriptError('Script introuvable.', 404);
        if (script.type !== 'utilisateur') throw new ScriptError('Les exemples n’ont pas d’historique utilisateur. Clonez cet exemple pour le modifier.', 403);
        return script;
    }

    list(): ScriptSummary[] {
        return this.db.prepare('SELECT id,name,mode,type,updated_at AS updatedAt FROM saved_scripts ORDER BY name COLLATE NOCASE,name').all() as unknown as ScriptSummary[];
    }

    get(id: string): SavedScript | undefined {
        return this.db.prepare('SELECT id,name,code,mode,type,updated_at AS updatedAt FROM saved_scripts WHERE id=?').get(id) as unknown as SavedScript | undefined;
    }

    create(input: ScriptInput, id: string = randomUUID()): SavedScript {
        return this.atomic(() => {
            const script: SavedScript = { ...input, type: 'utilisateur', id, updatedAt: new Date().toISOString() };
            this.db.prepare('INSERT INTO saved_scripts(id,name,code,mode,updated_at) VALUES (?,?,?,?,?)')
                .run(script.id, script.name, script.code, script.mode, script.updatedAt);
            this.record(script);
            return script;
        });
    }

    clone(input: ScriptInput): SavedScript {
        return this.atomic(() => {
            const base = input.name.replace(/ — copie(?: \d+)?$/, '') || input.name;
            const exists = this.db.prepare('SELECT 1 FROM saved_scripts WHERE name=?');
            let index = 1, name: string;
            do {
                const suffix = ' — copie' + (index === 1 ? '' : ' ' + index);
                name = base.slice(0, 120 - suffix.length).replace(/[\uD800-\uDBFF]$/, '').trimEnd() + suffix;
                index++;
            } while (exists.get(name));
            const script = this.create({ ...input, name });
            return script;
        });
    }

    update(id: string, input: ScriptInput, baseUpdatedAt?: string): SavedScript | undefined {
        return this.atomic(() => {
            const previous = this.get(id);
            if (!previous) return undefined;
            if (previous.type === 'exemple') throw new ScriptError('Clonez cet exemple pour le modifier.', 409);
            if (baseUpdatedAt !== undefined && baseUpdatedAt !== previous.updatedAt) {
                throw new ScriptError('Ce script a été modifié ailleurs. Clonez votre brouillon ou rechargez le script avant de continuer.', 409);
            }
            if (previous.name === input.name && previous.code === input.code && previous.mode === input.mode) return previous;
            const updatedAt = new Date(Math.max(Date.now(), (Date.parse(previous.updatedAt) || 0) + 1)).toISOString();
            this.db.prepare('UPDATE saved_scripts SET name=?,code=?,mode=?,updated_at=? WHERE id=?')
                .run(input.name, input.code, input.mode, updatedAt, id);
            const script: SavedScript = { ...input, type: 'utilisateur', id, updatedAt };
            this.record(script);
            return script;
        });
    }

    autosave(id: string, input: ScriptInput, createIfMissing: boolean, baseUpdatedAt?: string): SavedScript {
        return this.atomic(() => {
            const previous = this.get(id);
            if (previous) {
                if (previous.type === 'exemple') throw new ScriptError('Clonez cet exemple pour le modifier.', 409);
                const state = { ...input, name: input.name || previous.name };
                if (baseUpdatedAt === undefined) {
                    if (previous.name === state.name && previous.code === state.code && previous.mode === state.mode) return previous;
                    throw new ScriptError('Ce script a été modifié ailleurs. Clonez votre brouillon ou rechargez le script avant de continuer.', 409);
                }
                return this.update(id, state, baseUpdatedAt)!;
            }
            if (!createIfMissing) throw new ScriptError('Script introuvable. Clonez le brouillon pour le conserver.', 404);
            let name = input.name, suffix = 2;
            if (!name) {
                name = 'Sans titre';
                const occupied = this.db.prepare('SELECT 1 FROM saved_scripts WHERE name=?');
                while (occupied.get(name)) name = 'Sans titre (' + suffix++ + ')';
            }
            return this.create({ ...input, name }, id);
        });
    }

    history(id: string, limit: number, offset: number) {
        this.userScript(id);
        const rows = this.db.prepare('SELECT id,script_id AS scriptId,name,mode,created_at AS createdAt FROM script_history WHERE script_id=? ORDER BY id DESC LIMIT ? OFFSET ?')
            .all(id, limit + 1, offset);
        return { versions: rows.slice(0, limit), limit, offset, hasMore: rows.length > limit };
    }

    version(id: string, version: number): ScriptVersion | undefined {
        this.userScript(id);
        return this.db.prepare('SELECT id,script_id AS scriptId,name,code,mode,created_at AS createdAt FROM script_history WHERE script_id=? AND id=?')
            .get(id, version) as ScriptVersion | undefined;
    }

    restore(id: string, version: number, baseUpdatedAt: string): SavedScript | undefined {
        return this.atomic(() => {
            const snapshot = this.version(id, version);
            return snapshot ? this.update(id, { name: snapshot.name, code: snapshot.code, mode: snapshot.mode }, baseUpdatedAt) : undefined;
        });
    }

    clearHistory(id?: string): number {
        return this.atomic(() => {
            if (id !== undefined) this.userScript(id);
            return Number(id === undefined ? this.db.prepare('DELETE FROM script_history').run().changes :
                this.db.prepare('DELETE FROM script_history WHERE script_id=?').run(id).changes);
        });
    }

    delete(id: string): boolean {
        if (this.get(id)?.type === 'exemple') throw new Error('Les exemples ne peuvent pas être supprimés.');
        return this.db.prepare("DELETE FROM saved_scripts WHERE id=? AND type='utilisateur'").run(id).changes !== 0;
    }

    close() { this.db.close(); }
}
