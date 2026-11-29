const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const sql = require('../dist/runtime');
const ram = require('../dist/structure-langage-pour-ia');

for (const [engine, api] of [['SQLite', sql], ['RAM', ram]]) test(`${engine} : verbe extrait le prédicat et contient recherche ses mots exactement`, t => {
    const db = engine === 'SQLite' ? new sql.Runtime(':memory:') : ram;
    if (engine === 'RAM') ram.clearMemory();
    t.after(() => engine === 'SQLite' ? db.close() : ram.clearMemory());
    const { Ref, phrase, composition, verbe, subject, contient, variable: v, select, eq, and, all, exists, not } = api;
    const ref = new Ref(), other = new Ref();
    const simple = phrase(ref, 'croie'), qualified = phrase(ref, ['croie', 'fermement']);
    const compound = phrase(ref, ['a', 'été', 'vérifié', 'soigneusement']);
    assert.deepEqual(verbe(simple), ['verbe', simple]);
    assert.deepEqual(db.query(select({}, eq(verbe(simple), 'croie'))), [{}]);
    // Une inspection de tuple ne suppose pas l’existence du fait en mémoire.
    assert.deepEqual(db.query(select({}, contient(verbe(simple), 'croie'))), [{}]);
    assert.deepEqual(db.query(select({}, contient(verbe(qualified), 'croie'))), [{}]);
    assert.deepEqual(db.query(select({}, contient(verbe(simple), 'croit'))), []);
    assert.deepEqual(db.query(select({}, contient(verbe(simple), 'croire'))), []);
    assert.deepEqual(db.query(select({}, contient(verbe(simple), 'Croie'))), []);
    for (const word of ['a', 'été', 'vérifié']) {
        assert.deepEqual(db.query(select({}, contient(verbe(compound), word))), [{}]);
    }
    assert.deepEqual(db.query(select({}, contient(verbe(compound), 'soigneusement'))), [{}]);
    assert.deepEqual(db.query(select({}, contient(verbe(simple), 'verbeinconnuzyx'))), []);
    assert.deepEqual(db.query(['select', {}, ['=', ['verbe', compound], ['verbe', compound]]]), [{}]);
    assert.deepEqual(db.query(select({}, eq(verbe(compound), verbe(phrase(ref, ['été', 'a', 'vérifié', 'soigneusement']))))), []);
    assert.deepEqual(db.query(select({}, contient(verbe(phrase(ref, [])), 'croie'))), []);
    for (const target of [true, composition(ref, 'personne'), verbe(simple)]) {
        assert.deepEqual(db.query(select({}, eq(verbe(target), undefined))), [{}]);
        assert.deepEqual(db.query(select({}, contient(verbe(target), 'croie'))), []);
    }
    assert.deepEqual(db.query(select({}, contient(verbe(subject(phrase(simple, 'existe'))), 'croie'))), [{}]);
    db.addMemoryPhrase(ref, 'croie');
    db.addMemoryPhrase(ref, ['croie', 'fermement']);
    // Un contenu imbriqué apparaît dans le domaine Phrase, sans affirmation indépendante.
    db.addMemoryPhrase(other, 'pense', compound);
    assert.deepEqual(db.query(select({}, compound)), []);
    assert.deepEqual(db.query(select({ p: 'Phrase' }, contient(verbe(v('p')), 'croie'))), [{ p: simple }, { p: qualified }]);
    assert.deepEqual(db.query(select({ p: 'Phrase' }, contient(verbe(v('p')), 'vérifié'))), [{ p: compound }]);
    assert.deepEqual(db.query(select({ p: 'Phrase' }, eq(verbe(v('p')), 'croie'))), [{ p: simple }]);
    assert.deepEqual(db.query(select({}, exists({ p: 'Phrase' }, contient(verbe(v('p')), 'croie')))), [{}]);
    assert.deepEqual(db.query(select({}, all({ p: 'Phrase' }, contient(verbe(v('p')), 'croie')))), []);
    assert.deepEqual(db.query(select({ mot: 'string' }, contient(verbe(simple), v('mot')))), []);
    db.addMemoryComposition('croie', 'nom', ref);
    assert.deepEqual(db.query(select({ p: 'Phrase', mot: 'string' }, contient(verbe(v('p')), v('mot')))), [{ p: simple, mot: 'croie' }, { p: qualified, mot: 'croie' }]);
    // Les projections et mots recherchés ne polluent pas le domaine des chaînes.
    const rule = all({ p: 'Phrase' }, contient(verbe(v('p')), 'croie'));
    db.addMemoryPhrase(ref, 'affirme', rule);
    db.addMemoryComposition(verbe(simple), 'observation');
    assert.deepEqual(db.query(select({}, phrase(ref, 'affirme', rule))), [{}]);
    assert.deepEqual(db.memoryComposition.at(-1)[1], verbe(simple));
    assert.deepEqual(db.query(select({ mot: 'string' }, eq(v('mot'), v('mot')))), [{ mot: 'croie' }]);
    assert.throws(() => not(verbe(simple)), /ExpressionBoolean attendue/);
    assert.throws(() => db.query(['select', {}, verbe(simple)]), /ExpressionBoolean attendue/);
    for (const target of [[], [simple, simple]]) {
        assert.throws(() => db.query(['select', {}, ['=', ['verbe', ...target], 'croie']]), /verbe attend exactement une expression/);
    }
    assert.throws(() => contient(verbe(simple), ref), /Mot ou variable string attendu/);
    assert.throws(() => db.query(select({ mot: 'number' }, contient(verbe(simple), v('mot')))), /Mot ou variable string attendu/);
    assert.throws(() => db.query(select({}, contient(verbe(v('absent')), 'croie'))), /Variable non déclarée/);
    assert.throws(() => db.query(select({}, contient(verbe(phrase(ref, 'verbeinconnuzyx')), 'croie'))), /Verbe ou forme conjuguée inconnue/);
    assert.throws(() => phrase(ref, 'dit', verbe(simple)), /Chaîne interdite comme complément/);
    assert.throws(() => contient([], verbe(simple)), /Chaîne interdite comme complément/);
    assert.throws(() => contient([], 'croie'), /Chaîne interdite comme complément/);
});

test('SQLite : projections verbales persistantes dans les règles et vocabulaire faisant autorité', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-verbe-')), path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const ref = new sql.Ref(), rule = sql.all({ p: 'Phrase' }, sql.contient(sql.verbe(sql.variable('p')), 'croie'));
    let db = new sql.Runtime(path);
    db.addMemoryPhrase(ref, 'affirme', rule);
    db.close(); db = new sql.Runtime(path);
    const raw = new DatabaseSync(path);
    try {
        assert.deepEqual(db.query(sql.select({}, sql.phrase(ref, 'affirme', rule))), [{}]);
        assert.deepEqual(db.memoryRelation[0][3], rule);
        const expr = sql.contient(sql.verbe(sql.phrase(ref, 'motmanuelzyx')), 'motmanuelzyx');
        raw.exec("INSERT INTO lexique VALUES ('motmanuelzyx','manuel','nom')");
        assert.throws(() => db.query(sql.select({}, expr)), /Verbe ou forme conjuguée inconnue/);
        raw.exec("INSERT INTO lexique VALUES ('motmanuelzyx','manuel','verbe')");
        assert.deepEqual(db.query(sql.select({}, expr)), [{}]);
        assert.equal(db.deleteReference(ref.id).deleted.phrases, 1);
    } finally { raw.close(); db.close(); }
});
