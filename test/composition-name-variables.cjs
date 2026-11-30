const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const sql = require('../dist/runtime');
const ram = require('../dist/structure-langage-pour-ia');

for (const [engine, api] of [['SQLite', sql], ['RAM', ram]]) test(`${engine} : variables string positionnelles dans les noms composés, domaines et portées`, t => {
    const db = engine === 'SQLite' ? new sql.Runtime(':memory:') : ram;
    if (engine === 'RAM') ram.clearMemory();
    t.after(() => engine === 'SQLite' ? db.close() : ram.clearMemory());
    const { Ref, composition, phrase, variable: v, select, eq, and, all, exists, implies, contient } = api;
    const ref = new Ref(), other = new Ref();
    db.addMemoryComposition(ref, ['ensemble', 'voiture']);
    const pattern = composition(v('r'), ['ensemble', v('s')]);
    assert.deepEqual(db.query(select({ r: 'Ref', s: 'string' }, pattern)), [{ r: ref, s: 'voiture' }]);
    assert.deepEqual(db.query(['select', { r: 'Ref', s: 'string' }, ['composition', v('r'), ['ensemble', v('s')]]]), [{ r: ref, s: 'voiture' }]);
    assert.deepEqual(db.query(select({ r: 'Ref', s: 'string', unused: 'string' }, pattern)), [{ r: ref, s: 'voiture', unused: undefined }]);
    assert.deepEqual(db.query(select({ s: 'string' }, composition(ref, [v('s'), 'voiture']))), [{ s: 'ensemble' }]);
    assert.deepEqual(db.query(select({ s: 'string' }, composition(ref, [v('s')]))), []);
    assert.deepEqual(db.query(select({ s: 'string', t: 'string' }, composition(ref, [v('s'), v('t')]))), [{ s: 'ensemble', t: 'voiture' }]);
    assert.deepEqual(db.query(select({ s: 'string' }, composition(ref, [v('s'), v('s')]))), []);
    // Les mots du lexique ne deviennent pas des valeurs primitives générales.
    assert.deepEqual(db.query(select({ text: 'string' }, eq(v('text'), v('text')))), []);
    assert.deepEqual(db.query(select({ s: 'string', text: 'string' }, and(composition(ref, ['ensemble', v('s')]), eq(v('text'), v('text'))))), []);
    db.addMemoryComposition(ref, ['ensemble', 'course']);
    db.addMemoryComposition(ref, ['ensemble', 'voiture', 'course']);
    db.addMemoryComposition(other, ['voiture', 'voiture']);
    db.addMemoryComposition(ref, 'voiture');
    db.addMemoryComposition(ref, ['voiture']);
    assert.deepEqual(db.query(select({ s: 'string' }, composition(ref, ['ensemble', v('s')]))).map(row => row.s).sort(), ['course', 'voiture']);
    assert.deepEqual(db.query(select({ s: 'string', t: 'string' }, composition(ref, ['ensemble', v('s'), v('t')]))), [{ s: 'voiture', t: 'course' }]);
    assert.deepEqual(db.query(select({ s: 'string' }, composition(other, [v('s'), v('s')]))), [{ s: 'voiture' }]);
    assert.deepEqual(db.query(select({ s: 'string' }, composition(ref, [v('s')]))), [{ s: 'voiture' }]);
    const nested = composition(other, ['ensemble', 'automobile']);
    db.addMemoryPhrase(ref, 'pense', nested);
    assert.deepEqual(db.query(select({ s: 'string' }, composition(other, ['ensemble', v('s')]))), []);
    assert.deepEqual(db.query(select({ c: 'Composition', s: 'string' }, eq(v('c'), composition(other, ['ensemble', v('s')])))), [{ c: nested, s: 'automobile' }]);
    assert.deepEqual(db.query(select({ s: 'string' }, phrase(ref, 'pense', composition(other, ['ensemble', v('s')])))), [{ s: 'automobile' }]);
    assert.deepEqual(db.query(select({ s: 'string' }, contient(composition(other, ['ensemble', v('s')]), 'automobile'))), [{ s: 'automobile' }]);
    assert.deepEqual(db.query(select({ s: 'string' }, exists({ r: 'Ref' }, composition(v('r'), ['ensemble', v('s')])))).map(row => row.s).sort(), ['course', 'voiture']);
    assert.deepEqual(db.query(select({}, all({ s: 'string' }, implies(composition(ref, ['ensemble', v('s')]), contient(composition(ref, ['course', 'voiture']), v('s')))))), [{}]);
    db.addMemoryComposition('Alice', 'nom', ref);
    assert.deepEqual(db.query(select({ s: 'string' }, and(eq(v('s'), 'Alice'), exists({ s: 'string' }, composition(ref, ['ensemble', v('s')]))))), [{ s: 'Alice' }]);
    assert.deepEqual(db.query(select({ text: 'string' }, eq(v('text'), v('text')))), [{ text: 'Alice' }]);
    // Des mots littéraux ressemblant à un opérateur restent des noms.
    db.addMemoryComposition(ref, ['var', 'course']);
    assert.deepEqual(db.query(select({ course: 'number' }, composition(ref, ['var', 'course']))), [{ course: undefined }]);
    assert.throws(() => db.query(['select', {}, ['composition', ref, ['ensemble', v('absent')]]]), /Variable non déclarée/);
    for (const type of ['Ref', 'number', 'boolean', 'Composition', 'complements']) {
        assert.throws(() => db.query(['select', { s: type }, ['composition', ref, ['ensemble', v('s')]]]), /type string/);
    }
    assert.throws(() => db.query(select({}, exists({ s: 'number' }, composition(ref, ['ensemble', v('s')])))), /type string/);
    const before = db.memoryComposition.length;
    assert.throws(() => db.addMemoryComposition(ref, ['ensemble', v('s')]), /Variable non déclarée/);
    assert.equal(db.memoryComposition.length, before);
    assert.throws(() => db.query(select({ s: 'string' }, composition(ref, ['nomcommuninconnuzyx', v('s')]))), /Nom commun inconnu/);
});

test('SQLite : variables de noms dans les règles persistantes, réouverture et suppression sans résidus', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-composition-name-vars-')), path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const ref = new sql.Ref();
    const rule = sql.all({ s: 'string' }, sql.implies(sql.composition(ref, ['ensemble', sql.variable('s')]), true));
    let db = new sql.Runtime(path);
    db.addMemoryComposition(ref, ['ensemble', 'voiture']);
    db.addMemoryPhrase(ref, 'affirme', rule);
    db.close(); db = new sql.Runtime(path);
    try {
        assert.deepEqual(db.query(sql.select({ r: 'Ref', s: 'string' }, sql.composition(sql.variable('r'), ['ensemble', sql.variable('s')]))), [{ r: ref, s: 'voiture' }]);
        assert.deepEqual(db.query(sql.select({}, sql.phrase(ref, 'affirme', rule))), [{}]);
        assert.deepEqual(db.memoryRelation[0][3], rule);
        assert.deepEqual(db.query(sql.select({ text: 'string' }, sql.eq(sql.variable('text'), sql.variable('text')))), []);
        db.deleteReference(ref.id);
        assert.deepEqual(db.query(sql.select({ r: 'Ref', s: 'string' }, sql.composition(sql.variable('r'), ['ensemble', sql.variable('s')]))), []);
    } finally { db.close(); }
});
