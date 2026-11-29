const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { Runtime, Ref, composition, phrase, variable, select } = require('../dist/runtime');

const names = ['être', ['être', 'célèbre'], ['être', ''], ['être', '["Personne","célèbre"]'], ['être', '"Personne"'], ['être', 'true'], ['être', 'null'], ['être', '« cité »'], ['être', 'l’homme "célèbre"']];
const compoundNames = ['être', ['être'], ['être', 'personne'], ['voiture', 'course'], ['course', 'voiture'], ['voiture', 'course', 'automobile'], '["voiture","course"]', ['être', 'marche'], ['être', 'course']];

function checkNames(runtime, refs, compositionNames = compoundNames) {
    names.forEach((name, index) => {
        assert.deepEqual(runtime.query(select({ p: 'Ref' }, phrase(variable('p'), name))).map(row => row.p.id), [refs[index].id]);
    });
    compositionNames.forEach((name, index) => {
        if (compositionNames === names && index > 1) {
            assert.throws(() => runtime.query(select({ p: 'Ref' }, composition(variable('p'), name))), /Nom commun inconnu/);
        } else assert.deepEqual(runtime.query(select({ p: 'Ref' }, composition(variable('p'), name))).map(row => row.p.id), [refs[index].id]);
    });
    assert.deepEqual(runtime.memoryComposition.map(value => value[2]), compositionNames);
    assert.deepEqual(runtime.memoryRelation.map(value => value[2]), names);
}

test('Noms SQL : compositions simples et composées distinctes, qualificatifs des phrases et réouverture', () => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-names-'));
    const path = join(dir, 'memory.sqlite');
    let runtime = new Runtime(path), sql;
    try {
        sql = new DatabaseSync(path);
        sql.prepare("INSERT INTO lexique VALUES (?, 'test', 'nom')").run('["voiture","course"]');
        const refs = names.map(() => new Ref());
        runtime.transaction(() => names.forEach((name, index) => {
            runtime.addMemoryComposition(refs[index], compoundNames[index]);
            runtime.addMemoryPhrase(refs[index], name);
        }));
        checkNames(runtime, refs);
        assert.deepEqual(sql.prepare('SELECT name,name_is_list FROM compositions ORDER BY id').all().map(row => ({ ...row })), compoundNames.map(name => ({
            name: typeof name === 'string' ? name : JSON.stringify(name), name_is_list: Array.isArray(name) ? 1 : 0
        })));
        assert.deepEqual(sql.prepare('SELECT name,name_is_list FROM phrases ORDER BY id').all().map(row => ({ ...row })), names.map(name => ({
            name: typeof name === 'string' ? name : JSON.stringify(name), name_is_list: Array.isArray(name) ? 1 : 0
        })));
        assert.equal(sql.prepare("SELECT count(*) AS n FROM phrases WHERE name='être' AND name_is_list=0").get().n, 1);
        assert.equal(sql.prepare('SELECT count(*) AS n FROM phrases WHERE name=? AND name_is_list=1').get('["être",""]').n, 1);
        runtime.close(); runtime = new Runtime(path);
        checkNames(runtime, refs);
        const belief = phrase(refs[0], ['dormir', 'profondément']);
        runtime.addMemoryPhrase(refs[1], 'penser', belief);
        assert.equal(runtime.query(select({ p: 'Ref' }, phrase(variable('p'), 'penser', belief)))[0].p.id, refs[1].id);
        assert.deepEqual(runtime.query(select({ p: 'Ref' }, phrase(variable('p'), 'penser', phrase(refs[0], 'dormir')))), []);
    } finally { sql?.close(); runtime.close(); rmSync(dir, { recursive: true, force: true }); }
});

test('Migration des anciennes paires : noms complets, contexte et identifiants conservés, rollback et réouverture', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-compound-names-')), path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    let runtime = new Runtime(path);
    const car = new Ref(), alice = new Ref(), compound = composition(car, ['voiture', 'course']);
    runtime.addMemoryComposition(car, ['voiture', 'course']);
    runtime.addMemoryPhrase(alice, 'pense', compound);
    runtime.close();
    const sql = new DatabaseSync(path);
    try {
        // Reconstituer le schéma précédent : le couple était séparé en nom et qualificatif.
        sql.exec(`DROP INDEX comp_lookup; DROP INDEX comp_reverse;
            ALTER TABLE compositions ADD COLUMN qualifier TEXT;
            UPDATE compositions SET name=json_extract(value,'$[2][0]'),qualifier=json_extract(value,'$[2][1]');
            ALTER TABLE compositions DROP COLUMN name_is_list;
            CREATE INDEX comp_lookup ON compositions(name,ref,of_value,qualifier);
            CREATE INDEX comp_reverse ON compositions(name,of_value,ref,qualifier);
            CREATE TRIGGER reject_name_migration BEFORE UPDATE ON compositions
            BEGIN SELECT RAISE(ABORT,'migration annulée'); END;`);
        const before = sql.prepare('SELECT * FROM compositions ORDER BY id').all();
        assert.throws(() => new Runtime(path), /migration annulée/);
        assert.deepEqual(sql.prepare('SELECT * FROM compositions ORDER BY id').all(), before);
        assert.equal(sql.prepare("SELECT count(*) AS n FROM pragma_table_info('compositions') WHERE name='name_is_list'").get().n, 0);
        sql.exec('DROP TRIGGER reject_name_migration');
        runtime = new Runtime(path);
        const after = sql.prepare('SELECT * FROM compositions ORDER BY id').all();
        assert.deepEqual(after.map(({ name, name_is_list, ...row }) => ({ ...row })), before.map(({ name, qualifier, ...row }) => ({ ...row })));
        assert.ok(after.every(row => row.name === '["voiture","course"]' && row.name_is_list === 1));
        assert.equal(runtime.query(select({}, compound)).length, 1);
        assert.equal(runtime.memoryComposition.length, 1);
        assert.equal(runtime.memoryRelation[0][3][2].length, 2);
        runtime.close(); runtime = new Runtime(path);
        assert.deepEqual(sql.prepare('SELECT * FROM compositions ORDER BY id').all(), after);
    } finally { sql.close(); runtime.close(); }
});

test('Migration des noms JSON : faits, identités, qualificatifs et index conservés', () => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-names-migration-'));
    const path = join(dir, 'memory.sqlite');
    let runtime, sql = new DatabaseSync(path);
    try {
        // Schéma réellement utilisé avant l’ajout de la colonne qualifier.
        sql.exec(`
            CREATE TABLE refs(value TEXT PRIMARY KEY);
            CREATE TABLE compositions(id INTEGER PRIMARY KEY,ref TEXT NOT NULL,name TEXT NOT NULL,of_value TEXT NOT NULL,value TEXT NOT NULL);
            CREATE TABLE phrases(id INTEGER PRIMARY KEY,subject TEXT NOT NULL,name TEXT NOT NULL,complements TEXT NOT NULL,value TEXT NOT NULL);
            CREATE INDEX comp_lookup ON compositions(name,ref,of_value);
            CREATE INDEX comp_reverse ON compositions(name,of_value,ref);
            CREATE INDEX phrase_lookup ON phrases(name,subject,complements);
            CREATE INDEX phrase_reverse ON phrases(name,complements,subject);
        `);
        const refs = names.map((_, index) => new Ref('legacy-' + index));
        names.forEach((name, index) => {
            const ref = { $ref: refs[index].id }, absent = { $undefined: true };
            sql.prepare('INSERT INTO refs VALUES (?)').run(JSON.stringify(ref));
            sql.prepare('INSERT INTO compositions VALUES (?,?,?,?,?)').run(index + 10, JSON.stringify(ref), JSON.stringify(name), JSON.stringify(absent), JSON.stringify({ $composition: [ref, name, absent] }));
            sql.prepare('INSERT INTO phrases VALUES (?,?,?,?,?)').run(index + 20, JSON.stringify(ref), JSON.stringify(name), '[]', JSON.stringify({ $phrase: [ref, name, []] }));
        });
        const before = Object.fromEntries(['compositions', 'phrases'].map(table => [table, sql.prepare(`SELECT id,value FROM ${table} ORDER BY id`).all()]));
        before.compositions = before.compositions.map(row => {
            const [ref, name, of] = JSON.parse(row.value).$composition;
            const value = of?.$undefined ? ['composition', ref, name] : ['composition', ref, name, of];
            return Object.assign(Object.create(Object.getPrototypeOf(row)), row, { value: JSON.stringify(value) });
        });
        before.phrases = before.phrases.map(row => {
            const [subject, name, complements] = JSON.parse(row.value).$phrase;
            return Object.assign(Object.create(Object.getPrototypeOf(row)), row, { value: JSON.stringify(['phrase', subject, name, ...complements]) });
        });
        sql.close(); sql = undefined;
        runtime = new Runtime(path);
        checkNames(runtime, refs, names);
        sql = new DatabaseSync(path);
        for (const table of ['compositions', 'phrases']) {
            assert.deepEqual(sql.prepare(`SELECT id,value FROM ${table} ORDER BY id`).all(), before[table]);
        }
        assert.equal(sql.prepare("SELECT count(*) AS n FROM compositions WHERE name='être' AND name_is_list=0").get().n, 1);
        assert.equal(sql.prepare('SELECT name FROM phrases WHERE name=? AND name_is_list=1').get(JSON.stringify(['être', '"Personne"'])).name, JSON.stringify(['être', '"Personne"']));
        assert.equal(sql.prepare("SELECT count(*) AS n FROM pragma_table_info('compositions') WHERE name='qualifier'").get().n, 0);
        assert.equal(sql.prepare("SELECT count(*) AS n FROM pragma_table_info('phrases') WHERE name='qualifier'").get().n, 0);
        assert.deepEqual(sql.prepare("PRAGMA index_info('comp_lookup')").all().map(row => row.name), ['name', 'name_is_list', 'ref', 'of_value']);
        assert.deepEqual(sql.prepare("PRAGMA index_info('phrase_lookup')").all().map(row => row.name), ['name', 'name_is_list', 'subject', 'complements']);
        assert.equal(sql.prepare('SELECT count(*) AS n FROM primitive_values').get().n, 0);
        runtime.close(); runtime = new Runtime(path);
        checkNames(runtime, refs, names);
        for (const table of ['compositions', 'phrases']) assert.deepEqual(sql.prepare(`SELECT id,value FROM ${table} ORDER BY id`).all(), before[table]);
    } finally { sql?.close(); runtime?.close(); rmSync(dir, { recursive: true, force: true }); }
});
