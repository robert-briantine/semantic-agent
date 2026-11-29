const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const sql = require('../dist/runtime');
const ram = require('../dist/structure-langage-pour-ia');

for (const [engine, api] of [['SQLite', sql], ['RAM', ram]]) {
    test(`${engine} : contient recherche un nom dans une composition ou une variable Composition`, t => {
        const db = engine === 'SQLite' ? new sql.Runtime(':memory:') : ram;
        if (engine === 'RAM') ram.clearMemory();
        t.after(() => engine === 'SQLite' ? db.close() : ram.clearMemory());
        const { Ref, composition, contient, select, variable: v, phrase, and, eq, exists } = api;
        const car = new Ref(), person = new Ref();
        const compound = composition(car, ['voiture', 'course']);
        // Inspection d'un tuple littéral : aucune affirmation en mémoire n'est nécessaire.
        assert.deepEqual(db.query(select({}, contient(compound, 'voiture'))), [{}]);
        assert.deepEqual(db.query(select({}, contient(compound, 'course'))), [{}]);
        assert.deepEqual(db.query(select({}, contient(compound, 'route'))), []);
        assert.deepEqual(db.query(select({}, contient(composition(car, 'voiture'), 'voiture'))), [{}]);
        assert.deepEqual(db.query(select({}, contient(composition('course', ['voiture'], 'course'), 'course'))), []);
        assert.deepEqual(db.query(select({}, contient(composition(car, ['Voiture', 'Course']), 'voiture'))), []);
        assert.deepEqual(db.query(select({}, contient(composition(car, ['Voiture', 'Course']), 'Voiture'))), [{}]);
        assert.deepEqual(db.query(['select', {}, ['contient', compound, 'voiture']]), [{}]);
        assert.deepEqual(db.query(select({ c: 'Composition' }, contient(v('c'), 'voiture'))), []);

        db.addMemoryComposition(car, ['voiture', 'course']);
        db.addMemoryComposition(car, 'route');
        const quoted = composition(car, ['voiture', 'automobile']);
        db.addMemoryPhrase(person, 'pense', quoted);
        const rows = db.query(select({ c: 'Composition' }, contient(v('c'), 'voiture')));
        assert.equal(rows.length, 2);
        assert.ok(rows.some(row => JSON.stringify(row.c) === JSON.stringify(compound)));
        assert.ok(rows.some(row => JSON.stringify(row.c) === JSON.stringify(quoted)));
        assert.deepEqual(db.query(select({}, quoted)), []);
        assert.deepEqual(db.query(select({ c: 'Composition' }, and(eq(v('c'), compound), contient(v('c'), 'course')))), [{ c: compound }]);
        assert.deepEqual(db.query(select({ c: 'number' }, exists({ c: 'Composition' }, contient(v('c'), 'course')))), [{ c: undefined }]);
        db.addMemoryComposition('course', 'nom', car);
        assert.deepEqual(db.query(select({ c: 'Composition', mot: 'string' }, contient(v('c'), v('mot')))), [{ c: compound, mot: 'course' }]);
        assert.deepEqual(db.query(select({ mot: 'string' }, contient(compound, v('mot')))), [{ mot: 'course' }]);
        assert.deepEqual(db.query(select({ constructor: 'string' }, contient(compound, v('constructor')))), [{ constructor: 'course' }]);
        assert.deepEqual(db.query(select({ constructor: 'Composition' }, contient(v('constructor'), 'course'))), [{ constructor: compound }]);
        db.addMemoryPhrase(person, 'dit', contient(quoted, 'voiture'));
        db.addMemoryPhrase(person, 'dit', exists({ c: 'Composition' }, contient(v('c'), 'course')));
        assert.deepEqual(db.query(select({}, phrase(person, 'dit', contient(quoted, 'voiture')))), [{}]);
        // Les noms recherchés restent du vocabulaire, ils ne deviennent pas des valeurs primitives.
        assert.deepEqual(db.query(select({ mot: 'string' }, eq(v('mot'), v('mot')))), [{ mot: 'course' }]);

        assert.deepEqual(db.query(select({}, contient([42, ['à', car], compound], compound))), [{}]);
        assert.deepEqual(db.query(select({}, contient([42, ['à', car]], ['à', car]))), [{}]);
        db.addMemoryPhrase(person, 'voit', compound);
        assert.deepEqual(db.query(select({ c: 'complements' }, and(phrase(person, 'voit', v('c')), contient(v('c'), compound)))), [{ c: [compound] }]);
        for (const invalid of [car, 42, false, ['à', car]]) {
            assert.throws(() => contient(compound, invalid), /Nom commun ou variable string attendu/);
        }
        assert.throws(() => db.query(select({}, contient(compound, 'nomcommuninconnuzyx'))), /Nom commun inconnu/);
        assert.throws(() => db.query(select({}, contient(composition(car, ['voiture', 'rapidement']), 'voiture'))), /Nom commun inconnu/);
        assert.throws(() => db.query(select({ c: 'complements' }, contient(v('c'), 'voiture'))), /Chaîne interdite comme complément/);
        assert.throws(() => db.query(select({ c: 'Composition', mot: 'Ref' }, contient(v('c'), v('mot')))), /Nom commun ou variable string attendu/);
        assert.throws(() => db.query(select({ c: 'Ref' }, contient(v('c'), car))), /Composition ou complements/);
        assert.throws(() => contient([], 'voiture'), /Chaîne interdite comme complément/);
    });
}

test('SQLite : contient utilise la nature nom du lexique de la base', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-contains-lexicon-')), path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const db = new sql.Runtime(path), raw = new DatabaseSync(path);
    t.after(() => { raw.close(); db.close(); });
    const fact = sql.composition(new sql.Ref(), ['voiture', 'motmanuelzyx']);
    raw.exec("INSERT INTO lexique VALUES ('motmanuelzyx','manuel','nom')");
    assert.deepEqual(db.query(sql.select({}, sql.contient(fact, 'motmanuelzyx'))), [{}]);
    raw.exec("DELETE FROM lexique WHERE mot='motmanuelzyx'; INSERT INTO lexique VALUES ('motmanuelzyx','manuel','verbe')");
    assert.throws(() => db.query(sql.select({}, sql.contient(fact, 'motmanuelzyx'))), /Nom commun inconnu/);
});

test('Exécuteur : contient sur compositions et refus des chaînes dans les compléments', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-contains-exec-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const run = code => JSON.parse(spawnSync(process.execPath, ['dist/execute.js', Buffer.from(code).toString('base64'), 'write'], {
        env: { ...process.env, MEMORY_DB: join(dir, 'memory.sqlite') }, encoding: 'utf8'
    }).stdout);
    const result = run(`const ref=new Ref();try{
        addMemoryComposition(ref,["voiture","course"]);
        print(query(select({},contient(composition(ref,["voiture","course"]),"voiture"))));
        print(query(select({c:"Composition"},contient(variable("c"),"course"))));
    }finally{deleteReferences([ref]);}`);
    assert.equal(result.ok, true, result.error);
    assert.deepEqual(result.output[0], [[{}]]);
    assert.deepEqual(result.output[1][0][0].c[2], ['voiture', 'course']);
    assert.match(run('print(query(select({},contient([],"voiture"))));').error, /Chaîne interdite comme complément/);
});
