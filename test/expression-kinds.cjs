const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const sql = require('../dist/runtime');
const ram = require('../dist/structure-langage-pour-ia');

for (const [engine, api] of [['SQLite', sql], ['RAM', ram]]) test(`${engine} : expressions booléennes et expressions de valeur séparées`, t => {
    const db = engine === 'SQLite' ? new sql.Runtime(':memory:') : ram;
    if (engine === 'RAM') ram.clearMemory();
    t.after(() => engine === 'SQLite' ? db.close() : ram.clearMemory());
    const { Ref, phrase, composition, subject, select, eq, not, and, or, implies, switchCase, all, exists, quantification, contient } = api;
    const ref = new Ref(), value = subject(phrase(true, 'dort'));
    const error = /ExpressionBoolean attendue/;
    for (const make of [
        () => not(value), () => and(true, value), () => or(false, value),
        () => implies(value, true), () => implies(true, value),
        () => switchCase([['=>', value, true]], false),
        () => switchCase([['=>', true, value]], false),
        () => switchCase([], value), () => all({}, value), () => exists({}, value),
        () => quantification(['all', {}, value]), () => select({}, value)
    ]) assert.throws(make, error);
    const invalidConditions = [value, ['not', value], ['and', false, value], ['or', true, value],
        ['=>', false, value], ['switchCase', [['=>', false, value]], true], ['exists', {}, value], ['all', {}, value]];
    for (const invalid of invalidConditions) {
        // Même sans aucune valeur dans le domaine, les branches logiques sont contrôlées.
        assert.throws(() => db.query(['select', { unused: 'string' }, invalid]), error);
        if (invalid !== value) {
            assert.throws(() => db.addMemoryPhrase(ref, 'pense', invalid), error);
            assert.throws(() => db.addMemoryComposition(invalid, 'observation'), error);
        }
    }
    assert.throws(() => contient([['not', value]], ref), error);
    assert.deepEqual(db.query(select({}, eq(value, true))), [{}]);
    assert.deepEqual(db.query(select({}, not(eq(value, false)))), [{}]);
    assert.deepEqual(db.query(select({}, and(eq(value, true), or(false, true)))), [{}]);
    assert.deepEqual(db.query(select({}, switchCase([implies(eq(value, true), true)], false))), [{}]);
    db.addMemoryPhrase(ref, 'dort');
    db.addMemoryComposition(ref, ['or', 'course']);
    assert.deepEqual(db.query(select({}, composition(ref, ['or', 'course']))), [{}]);
    assert.deepEqual(db.query(select({}, phrase(subject(composition(ref, 'personne')), 'dort'))), [{}]);
    const rule = all({}, implies(phrase(ref, 'dort'), eq(subject(composition(ref, 'personne')), ref)));
    db.addMemoryPhrase(ref, 'affirme', rule);
    assert.deepEqual(db.query(select({}, phrase(ref, 'affirme', rule))), [{}]);
});

test('Exécuteur : les valeurs dans une condition sont refusées avec rollback, la comparaison reste utilisable', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-expression-kinds-')), path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const run = code => JSON.parse(spawnSync(process.execPath, ['dist/execute.js', Buffer.from(code).toString('base64'), 'write'], {
        env: { ...process.env, MEMORY_DB: path }, encoding: 'utf8'
    }).stdout);
    for (const expression of ['subject(phrase(true,"dort"))', 'and(true,subject(phrase(true,"dort")))', '["or",true,["subject",phrase(false,"dort")]]']) {
        const result = run(`const ref=new Ref();addMemoryComposition(ref,"personne");print(query(select({},${expression})));`);
        assert.equal(result.ok, false);
        assert.match(result.error, /ExpressionBoolean attendue/);
    }
    const db = new sql.Runtime(path);
    try { assert.equal(db.memoryComposition.length, 0); assert.equal(db.memoryRef().size, 0); }
    finally { db.close(); }
    const valid = run('print(query(select({},eq(subject(phrase(true,"dort")),true))));');
    assert.equal(valid.ok, true, valid.error);
    assert.deepEqual(valid.output, [[[{}]]]);
});
