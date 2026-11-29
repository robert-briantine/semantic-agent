const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const sql = require('../dist/runtime');
const ram = require('../dist/structure-langage-pour-ia');

for (const [engine, api] of [['SQLite', sql], ['RAM', ram]]) {
    test(`${engine} : subject projette les phrases, compositions et variables sans perdre les types`, t => {
        const db = engine === 'SQLite' ? new sql.Runtime(':memory:') : ram;
        if (engine === 'RAM') ram.clearMemory();
        t.after(() => engine === 'SQLite' ? db.close() : ram.clearMemory());
        const { Ref, subject, phrase, composition, variable: v, select, eq, and, exists, all, contient } = api;
        const alice = new Ref(), car = new Ref();
        const action = phrase(alice, 'aide', car), property = composition(car, ['voiture', 'course']);
        assert.deepEqual(subject(action), ['subject', action]);
        assert.deepEqual(db.query(select({}, eq(subject(action), alice))), [{}]);
        assert.deepEqual(db.query(['select', {}, ['=', ['subject', property], car]]), [{}]);
        for (const value of [0, -3.5, false, true, '', 'Alice', alice]) {
            assert.deepEqual(db.query(select({}, eq(subject(phrase(value, 'dort')), value))), [{}]);
            assert.deepEqual(db.query(select({}, eq(subject(composition(value, 'valeur')), value))), [{}]);
        }
        assert.deepEqual(db.query(select({}, eq(subject(phrase(0, 'dort')), '0'))), []);
        assert.deepEqual(db.query(select({}, eq(subject(phrase(undefined, 'dort')), undefined))), [{}]);
        assert.deepEqual(db.query(select({}, eq(subject(true), undefined))), [{}]);
        assert.deepEqual(db.query(select({}, eq(subject(phrase(true, 'dort')), true))), [{}]);
        assert.deepEqual(db.query(select({}, eq(subject(phrase(false, 'dort')), true))), []);
        assert.throws(() => db.query(['select', {}, subject(phrase(true, 'dort'))]), /ExpressionBoolean attendue/);
        assert.deepEqual(db.query(select({}, eq(subject(subject(phrase(property, 'existe'))), car))), [{}]);

        db.addMemoryPhrase(alice, 'aide', car);
        db.addMemoryPhrase(car, 'roule');
        db.addMemoryComposition(alice, 'personne');
        db.addMemoryComposition(car, ['voiture', 'course']);
        db.addMemoryComposition('Alice', 'nom', alice);
        assert.deepEqual(db.query(select({ p: 'Phrase', ref: 'Ref' }, and(eq(v('p'), action), eq(v('ref'), subject(v('p')))))), [{ p: action, ref: alice }]);
        assert.deepEqual(db.query(select({ c: 'Composition', ref: 'Ref' }, and(eq(v('c'), property), eq(v('ref'), subject(v('c')))))), [{ c: property, ref: car }]);
        assert.deepEqual(db.query(select({ c: 'Composition', nom: 'string' }, and(eq(v('c'), composition('Alice', 'nom', alice)), eq(v('nom'), subject(v('c')))))), [{ c: composition('Alice', 'nom', alice), nom: 'Alice' }]);
        assert.deepEqual(db.query(select({ p: 'Phrase' }, and(eq(v('p'), action), composition(subject(v('p')), 'personne')))), [{ p: action }]);
        assert.deepEqual(db.query(select({ c: 'Composition' }, and(eq(v('c'), property), phrase(subject(v('c')), 'roule')))), [{ c: property }]);
        assert.deepEqual(db.query(select({}, phrase(alice, 'aide', subject(property)))), [{}]);
        assert.deepEqual(db.query(select({}, contient([car], subject(property)))), [{}]);
        assert.deepEqual(db.query(select({ p: 'string' }, exists({ p: 'Phrase' }, eq(subject(v('p')), alice)))), [{ p: undefined }]);
        assert.deepEqual(db.query(select({}, all({ p: 'Phrase' }, eq(subject(v('p')), alice)))), []);

        // Un quantificateur cité protège ses variables et ses projections locales.
        const rule = all({ p: 'Phrase' }, phrase(subject(v('p')), 'dort', subject(v('p'))));
        db.addMemoryPhrase(alice, 'pense', rule);
        assert.deepEqual(db.query(select({}, phrase(alice, 'pense', rule))), [{}]);
        const captured = all({ p: 'Phrase' }, eq(subject(v('p')), car));
        db.addMemoryPhrase(alice, 'affirme', captured);
        assert.deepEqual(db.query(select({ ref: 'Ref' }, phrase(alice, 'affirme', all({ p: 'Phrase' }, eq(subject(v('p')), v('ref')))))), [{ ref: car }]);
        const literalRule = eq(subject(action), alice);
        db.addMemoryPhrase(alice, 'croit', literalRule);
        assert.deepEqual(db.query(select({}, phrase(alice, 'croit', literalRule))), [{}]);
        assert.throws(() => db.query(select({}, eq(subject(composition(car, 'nomcommuninconnuzyx')), car))), /Nom commun inconnu/);
        assert.throws(() => db.query(['select', {}, ['=', ['subject', action, action], alice]]), /exactement une expression/);
        assert.throws(() => db.query(select({}, eq(subject(v('absent')), alice))), /Variable non déclarée/);
        assert.throws(() => phrase(alice, 'dit', subject(composition('texte', 'nom'))), /Chaîne interdite comme complément/);
        assert.throws(() => contient([], subject(phrase('texte', 'dort'))), /Chaîne interdite comme complément/);
        assert.throws(() => db.query(select({ s: 'string' }, phrase(alice, 'dit', subject(composition(v('s'), 'nom'))))), /Chaîne interdite comme complément/);
    });
}

test('SQLite : les projections dans les règles restent symboliques après réouverture', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-subject-persistence-')), path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    let db = new sql.Runtime(path);
    const ref = new sql.Ref(), rule = sql.all({ p: 'Phrase' }, sql.phrase(sql.subject(sql.variable('p')), 'dort', sql.subject(sql.variable('p'))));
    db.addMemoryPhrase(ref, 'pense', rule);
    db.close(); db = new sql.Runtime(path);
    try {
        assert.deepEqual(db.query(sql.select({}, sql.phrase(ref, 'pense', rule))), [{}]);
        assert.deepEqual(db.memoryRelation[0], sql.phrase(ref, 'pense', rule));
        assert.equal(db.deleteReference(ref.id).deleted.phrases, 2);
    } finally { db.close(); }
});

test('Exécuteur : subject accessible sans import, dans les requêtes et tuples bruts', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-subject-execute-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const result = JSON.parse(spawnSync(process.execPath, ['dist/execute.js', Buffer.from(`
        const ref=new Ref();try{
            addMemoryComposition(ref,["voiture","course"]);
            print(query(select({c:"Composition",p:"Ref"},and(contient(variable("c"),"voiture"),eq(variable("p"),subject(variable("c")))))));
            print(query(select({},["=",["subject",phrase(ref,"roule")],ref])));
        }finally{deleteReferences([ref]);}
    `).toString('base64'), 'write'], { env: { ...process.env, MEMORY_DB: join(dir, 'memory.sqlite') }, encoding: 'utf8' }).stdout);
    assert.equal(result.ok, true, result.error);
    const row = result.output[0][0][0];
    assert.deepEqual(row.p, row.c[1]);
    assert.deepEqual(result.output[1], [[{}]]);
});
