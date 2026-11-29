const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const sql = require('../dist/runtime');
const ram = require('../dist/structure-langage-pour-ia');

for (const [engine, api] of [['SQLite', sql], ['RAM', ram]]) test(`${engine} : listes de verbes avec ou sans qualificatif final`, t => {
    const db = engine === 'SQLite' ? new sql.Runtime(':memory:') : ram;
    if (engine === 'RAM') ram.clearMemory();
    t.after(() => engine === 'SQLite' ? db.close() : ram.clearMemory());
    const { Ref, phrase, composition, select, variable, eq, and, all, implies, subject, contient } = api;
    const ref = new Ref(), object = new Ref();
    const names = ['dort', ['dort'], ['a', 'été', 'vérifié'], ['a', 'été', 'vérifié', 'soigneusement'],
        ['été', 'a', 'vérifié'], ['dort', ''], ['dort', 'var'], [], ['rapidement']];
    for (const name of names) db.addMemoryPhrase(ref, name, object);
    for (const name of names) {
        const fact = phrase(ref, name, object);
        assert.deepEqual(db.query(select({ p: 'Phrase' }, and(fact, eq(variable('p'), fact)))), [{ p: fact }]);
        assert.deepEqual(db.query(['select', {}, ['phrase', ref, name, object]]), [{}]);
        assert.deepEqual(db.query(select({}, eq(subject(fact), ref))), [{}]);
    }
    assert.deepEqual(db.query(select({}, phrase(ref, ['a', 'été'], object))), []);
    const nested = phrase(object, ['a', 'été', 'vérifié', 'très soigneusement']);
    db.addMemoryPhrase(ref, 'affirme', nested);
    assert.deepEqual(db.query(select({}, nested)), []);
    assert.deepEqual(db.query(select({ p: 'Phrase' }, eq(variable('p'), nested))), [{ p: nested }]);
    assert.deepEqual(db.query(select({ c: 'complements' }, and(phrase(ref, 'affirme', variable('c')), contient(variable('c'), nested)))), [{ c: [nested] }]);
    const rule = all({ x: 'Ref' }, implies(composition(variable('x'), 'personne'), phrase(variable('x'), ['a', 'été', 'vérifié'])));
    db.addMemoryPhrase(ref, 'affirme', rule);
    assert.deepEqual(db.query(select({}, phrase(ref, 'affirme', rule))), [{}]);
    // Tous les termes avant le dernier sont des verbes ; le dernier peut être un qualificatif libre.
    for (const name of [['personne', 'rapidement'], ['a', 'verbeinconnuzyx', 'rapidement']]) {
        assert.throws(() => db.addMemoryPhrase(ref, name), /Verbe ou forme conjuguée inconnue/);
        assert.throws(() => db.query(['select', {}, ['phrase', ref, name]]), /Verbe ou forme conjuguée inconnue/);
        assert.throws(() => db.addMemoryPhrase(ref, 'pense', ['phrase', object, name]), /Verbe ou forme conjuguée inconnue/);
    }
    for (const name of [['a', 42], ['a', null], [false], ['a', ['été']]]) {
        assert.throws(() => db.addMemoryPhrase(ref, name), /Liste verbale invalide/);
        assert.throws(() => db.query(['select', {}, ['phrase', ref, name]]), /Liste verbale invalide/);
    }
});

test('SQLite : migration des verbes qualifiés préserve tuples, identifiants et contextes, avec rollback', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-phrase-verbs-')), path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const alice = new sql.Ref(), bob = new sql.Ref(), nested = sql.phrase(bob, ['dort', 'profondément']);
    let db = new sql.Runtime(path);
    db.addMemoryPhrase(alice, ['pense', ''], nested);
    db.addMemoryPhrase(bob, 'dort');
    db.close();
    const raw = new DatabaseSync(path);
    t.after(() => raw.close());
    const snapshot = () => Object.fromEntries(['phrases', 'compositions', 'Complement', 'fact_arguments', 'primitive_values', 'refs']
        .map(table => [table, raw.prepare('SELECT * FROM ' + table).all()]));
    const values = raw.prepare('SELECT id,value,owner_type,owner_id FROM phrases ORDER BY id').all();
    raw.exec(`DROP INDEX phrase_lookup; DROP INDEX phrase_reverse;
        ALTER TABLE phrases ADD COLUMN qualifier TEXT;
        UPDATE phrases SET name=CASE WHEN name_is_list=1 THEN json_extract(value,'$[2][0]') ELSE name END,
            qualifier=CASE WHEN name_is_list=1 THEN json_extract(value,'$[2][1]') ELSE NULL END;
        ALTER TABLE phrases DROP COLUMN name_is_list;
        CREATE INDEX phrase_lookup ON phrases(name,subject,complements,qualifier);
        CREATE INDEX phrase_reverse ON phrases(name,complements,subject,qualifier);
        CREATE TRIGGER reject_phrase_names BEFORE UPDATE ON phrases BEGIN SELECT RAISE(ABORT,'migration refusée'); END;`);
    const before = snapshot();
    assert.throws(() => new sql.Runtime(path), /migration refusée/);
    assert.deepEqual(snapshot(), before);
    assert.equal(raw.prepare("SELECT count(*) AS n FROM pragma_table_info('phrases') WHERE name='name_is_list'").get().n, 0);
    assert.equal(raw.prepare("SELECT count(*) AS n FROM pragma_table_info('phrases') WHERE name='qualifier'").get().n, 1);
    raw.exec('DROP TRIGGER reject_phrase_names');
    db = new sql.Runtime(path);
    try {
        assert.deepEqual(raw.prepare('SELECT id,value,owner_type,owner_id FROM phrases ORDER BY id').all(), values);
        assert.equal(raw.prepare("SELECT count(*) AS n FROM pragma_table_info('phrases') WHERE name='qualifier'").get().n, 0);
        assert.deepEqual(db.query(sql.select({}, sql.phrase(alice, ['pense', ''], nested))), [{}]);
        assert.deepEqual(db.query(sql.select({}, nested)), []);
        assert.deepEqual(db.query(sql.select({}, sql.phrase(bob, 'dort'))), [{}]);
        assert.deepEqual(db.query(sql.select({}, sql.phrase(bob, ['dort']))), []);
        for (const table of Object.keys(before).filter(table => table !== 'phrases')) {
            assert.deepEqual(snapshot()[table], before[table], table);
        }
        const after = snapshot();
        db.close(); db = new sql.Runtime(path);
        assert.deepEqual(snapshot(), after);
    } finally { db.close(); }
});
