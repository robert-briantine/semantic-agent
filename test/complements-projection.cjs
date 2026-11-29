const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const sql = require('../dist/runtime');
const ram = require('../dist/structure-langage-pour-ia');

for (const [engine, api] of [['SQLite', sql], ['RAM', ram]]) test(`${engine} : complements projette une liste ordonnée et contient conserve les types et les couples`, t => {
    const db = engine === 'SQLite' ? new sql.Runtime(':memory:') : ram;
    if (engine === 'RAM') ram.clearMemory();
    t.after(() => engine === 'SQLite' ? db.close() : ram.clearMemory());
    const { Ref, phrase, composition, complements, subject, verbe, contient, variable: v, select, eq, and, all, exists, not } = api;
    const sender = new Ref(), report = new Ref(), recipient = new Ref();
    const nested = phrase(recipient, 'dort');
    const items = [report, ['à', recipient], 0, false, nested, report];
    const action = phrase(sender, 'envoie', ...items);
    assert.deepEqual(complements(action), ['complements', action]);
    // Une inspection littérale n’affirme pas la phrase.
    for (const item of items) assert.deepEqual(db.query(select({}, contient(complements(action), item))), [{}]);
    assert.deepEqual(db.query(select({}, contient(complements(action), recipient))), []);
    assert.deepEqual(db.query(select({}, contient(complements(action), ['avec', recipient]))), []);
    assert.deepEqual(db.query(select({}, contient(complements(action), true))), []);
    assert.deepEqual(db.query(select({}, eq(complements(action), complements(phrase(sender, 'dit', ...items))))), [{}]);
    assert.deepEqual(db.query(select({}, eq(complements(action), complements(phrase(sender, 'dit', ...items.slice().reverse()))))), []);
    assert.deepEqual(db.query(select({}, eq(complements(action), complements(phrase(sender, 'dit', ...items.slice(0, -1)))))), []);
    const empty = phrase(undefined, 'dort');
    assert.deepEqual(db.query(select({}, eq(complements(empty), complements(phrase(sender, 'dort'))))), [{}]);
    assert.deepEqual(db.query(select({}, contient(complements(empty), false))), []);
    for (const invalid of [true, composition(sender, 'personne'), verbe(action), complements(action)]) {
        assert.deepEqual(db.query(select({}, eq(complements(invalid), undefined))), [{}]);
        assert.deepEqual(db.query(select({}, contient(complements(invalid), report))), []);
    }
    assert.deepEqual(db.query(select({}, contient(complements(subject(phrase(action, 'existe'))), report))), [{}]);
    db.addMemoryPhrase(sender, 'envoie', ...items);
    db.addMemoryPhrase(sender, 'dort');
    assert.deepEqual(db.query(select({ p: 'Phrase' }, contient(complements(v('p')), ['à', recipient]))), [{ p: action }]);
    assert.deepEqual(db.query(select({ p: 'Phrase', target: 'Ref' }, and(eq(v('p'), action), contient(complements(v('p')), ['à', v('target')])))), [{ p: action, target: recipient }]);
    assert.deepEqual(db.query(select({ c: 'complements' }, eq(v('c'), complements(action)))), [{ c: items }]);
    assert.deepEqual(db.query(select({ p: 'Phrase' }, contient(complements(v('p')), 0))), [{ p: action }]);
    assert.deepEqual(db.query(['select', {}, ['contient', ['complements', action], ['à', recipient]]]), [{}]);
    assert.deepEqual(db.query(select({}, exists({ p: 'Phrase' }, contient(complements(v('p')), false)))), [{}]);
    assert.deepEqual(db.query(select({}, all({ p: 'Phrase' }, contient(complements(v('p')), false)))), []);
    assert.deepEqual(db.query(select({}, nested)), []);
    const rule = all({ p: 'Phrase' }, contient(complements(v('p')), false));
    db.addMemoryPhrase(sender, 'affirme', rule);
    assert.deepEqual(db.query(select({}, phrase(sender, 'affirme', rule))), [{}]);
    assert.deepEqual(db.query(select({ text: 'string' }, eq(v('text'), v('text')))), []);
    // Les valeurs recherchées dans une règle contribuent bien aux domaines primitifs.
    db.addMemoryPhrase(sender, 'affirme', contient(complements(action), 42));
    assert.deepEqual(db.query(select({ n: 'number' }, eq(v('n'), 42))), [{ n: 42 }]);
    assert.throws(() => not(complements(action)), /ExpressionBoolean attendue/);
    assert.throws(() => db.query(['select', {}, complements(action)]), /ExpressionBoolean attendue/);
    for (const args of [[], [action, action]]) {
        assert.throws(() => db.query(['select', {}, ['contient', ['complements', ...args], report]]), /complements attend exactement une expression/);
    }
    assert.throws(() => contient(complements(action), 'rapport'), /Chaîne interdite comme complément/);
    assert.throws(() => contient(complements(action), ['à', 'Alice']), /Chaîne interdite comme complément/);
    assert.throws(() => db.query(select({ text: 'string' }, contient(complements(v('p')), v('text')))), /Variable non déclarée/);
    assert.throws(() => db.query(select({ p: 'Phrase', text: 'string' }, contient(complements(v('p')), v('text')))), /Chaîne interdite comme complément/);
    assert.throws(() => db.query(select({}, contient(complements(action), ['prépositioninconnuezyx', report]))), /Préposition ou locution inconnue/);
    assert.throws(() => db.query(select({}, contient(complements(phrase(sender, 'verbeinconnuzyx')), report))), /Verbe ou forme conjuguée inconnue/);
    assert.throws(() => complements(['phrase', sender, 'dit', 'texte']), /Chaîne interdite comme complément/);
});

test('SQLite : complements reste symbolique dans les règles après réouverture et respecte les contenus imbriqués', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-complements-projection-')), path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const ref = new sql.Ref(), report = new sql.Ref();
    const content = sql.phrase(report, 'envoie', false, ['à', ref]);
    const rule = sql.all({ p: 'Phrase' }, sql.contient(sql.complements(sql.variable('p')), false));
    let db = new sql.Runtime(path);
    db.addMemoryPhrase(ref, 'pense', content, rule);
    db.close(); db = new sql.Runtime(path);
    try {
        assert.deepEqual(db.query(sql.select({}, sql.phrase(ref, 'pense', content, rule))), [{}]);
        assert.deepEqual(db.query(sql.select({ p: 'Phrase' }, sql.contient(sql.complements(sql.variable('p')), false))), [{ p: content }]);
        assert.deepEqual(db.query(sql.select({}, content)), []);
        assert.equal(db.deleteReference(ref.id).deleted.phrases, 2);
        assert.deepEqual(db.query(sql.select({ p: 'Phrase' }, sql.contient(sql.complements(sql.variable('p')), false))), []);
    } finally { db.close(); }
});
