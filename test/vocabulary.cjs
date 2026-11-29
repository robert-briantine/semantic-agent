const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const api = require('../dist/runtime');
const memory = require('../dist/structure-langage-pour-ia');
const { resetDatabase } = require('../dist/database');
const { vocabularyTables, initializeVocabulary } = require('../dist/vocabulary');

test('Lexique unique : initialisation locale, catégories, pas de doublons et conservation après RAZ', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-vocabulary-'));
    const path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    let runtime = new api.Runtime(path);
    const db = new DatabaseSync(path);
    t.after(() => db.close());
    const counts = () => db.prepare('SELECT nature,count(*) AS n FROM lexique GROUP BY nature ORDER BY nature').all();
    const before = counts();
    const countByNature = Object.fromEntries(before.map(row => [row.nature, row.n]));
    assert.ok(countByNature.verbe > 88000);
    assert.ok(countByNature.nom > 43000);
    assert.ok(countByNature.adjectif > 13000);
    assert.equal(countByNature['préposition'], 140);
    assert.equal(countByNature.conjonction, 8);
    assert.deepEqual(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'lexique%' ORDER BY name").all().map(row => row.name), ['lexique']);
    assert.ok(db.prepare("SELECT 1 FROM lexique WHERE nature='verbe' AND mot='manger'").get());
    for (const form of ['mange', 'mangent', 'mangeons', 'mangeait', 'mangeront', 'mangé', 'suis', 'étaient']) {
        assert.ok(db.prepare("SELECT 1 FROM lexique WHERE nature='verbe' AND mot=?").get(form), form);
    }
    assert.ok(db.prepare("SELECT 1 FROM lexique WHERE nature='nom' AND mot='voiture'").get());
    assert.equal(db.prepare("SELECT nature FROM lexique WHERE mot='vérifiable'").get().nature, 'adjectif');
    assert.ok(!db.prepare("SELECT 1 FROM lexique WHERE nature='nom' AND mot='voitures'").get());
    assert.equal(db.prepare("SELECT nature FROM lexique WHERE mot='à cause de'").get().nature, 'préposition');
    assert.equal(db.prepare("SELECT nature FROM lexique WHERE mot='parce que'").get().nature, 'conjonction');
    assert.deepEqual(db.prepare("SELECT nature FROM lexique WHERE mot='marche' ORDER BY nature").all().map(row => row.nature), ['nom', 'verbe']);
    assert.throws(() => db.prepare("INSERT INTO lexique VALUES ('marche','manuel','nom')").run(), /UNIQUE constraint failed/);
    runtime.close(); runtime = new api.Runtime(path);
    assert.deepEqual(counts(), before);
    runtime.addMemoryComposition(new api.Ref(), 'personne');
    runtime.close();
    const reset = resetDatabase(path);
    assert.ok(vocabularyTables.every(table => !Object.hasOwn(reset.deleted, table)));
    assert.deepEqual(counts(), before);
});

for (const [name, library] of [['SQLite', api], ['RAM', memory]]) {
    test(`${name} : vérifiable est une propriété adjectivale contrôlée dans le lexique`, t => {
        const runtime = name === 'SQLite' ? new api.Runtime(':memory:') : memory;
        if (name === 'RAM') memory.clearMemory();
        t.after(() => name === 'SQLite' ? runtime.close() : memory.clearMemory());
        const { Ref, select, variable, phrase, composition, contient } = library;
        const ref = new Ref();
        runtime.addMemoryComposition(ref, 'vérifiable');
        assert.deepEqual(runtime.query(select({}, composition(ref, 'vérifiable'))), [{}]);
        assert.deepEqual(runtime.query(select({}, contient(composition(ref, 'vérifiable'), 'vérifiable'))), [{}]);
        assert.deepEqual(runtime.query(select({ c: 'Composition' }, contient(variable('c'), 'vérifiable'))), [
            { c: composition(ref, 'vérifiable') }
        ]);
        runtime.addMemoryPhrase(ref, 'pense', composition(ref, 'vérifiable'));
        assert.deepEqual(runtime.query(select({}, phrase(ref, 'pense', composition(ref, 'vérifiable')))), [{}]);
        runtime.addMemoryComposition(ref, 'VE\u0301RIFIABLE');
        // La normalisation reconnaît le mot, sans modifier le prédicat mémorisé.
        assert.deepEqual(runtime.query(select({}, composition(ref, 'VE\u0301RIFIABLE'))), [{}]);
        for (const word of ['adjectifinconnuzyx', 'vérifiables']) {
            assert.throws(() => runtime.addMemoryComposition(ref, word), /Nom commun inconnu.*adjectif inconnu/);
            assert.throws(() => runtime.query(select({ c: 'Composition' }, contient(variable('c'), word))), /Nom commun inconnu.*adjectif inconnu/);
        }
        assert.throws(() => runtime.addMemoryPhrase(ref, 'vérifiable'), /Verbe ou forme conjuguée inconnue/);
        // Les noms composés restent des listes de noms ; une propriété est un fait séparé.
        assert.throws(() => runtime.addMemoryComposition(ref, ['rapport', 'vérifiable']), /Nom commun inconnu/);
    });

    test(`${name} : mots connus par catégorie, formes canoniques et contrôle des expressions imbriquées`, t => {
        const runtime = name === 'SQLite' ? new api.Runtime(':memory:') : memory;
        if (name === 'RAM') memory.clearMemory();
        t.after(() => name === 'SQLite' ? runtime.close() : memory.clearMemory());
        const { Ref, select, variable, phrase, composition, contient, all, implies, and } = library;
        const p = new Ref(), objet = new Ref();
        runtime.addMemoryComposition(p, 'personne');
        runtime.addMemoryComposition(objet, 'voiture');
        runtime.addMemoryComposition('Nom inventé Zyx', 'nom', p);
        runtime.addMemoryPhrase(p, 'possède', objet);
        runtime.addMemoryPhrase(p, ['travaille', 'rapidement'], ['à côté de', objet]);
        assert.equal(runtime.query(select({}, phrase(p, 'possède', objet))).length, 1);
        assert.equal(runtime.query(select({}, phrase(p, ['travaille', 'rapidement'], ['à côté de', objet]))).length, 1);
        for (const form of ['mange', 'mangent', 'mangeons', 'mangeait', 'mangeront', 'mangé', 'suis', 'étaient']) {
            runtime.addMemoryPhrase(p, form);
            assert.equal(runtime.query(select({}, phrase(p, form))).length, 1);
        }
        // Les mots de phrases conservent leur forme : aucun changement de temps implicite.
        assert.deepEqual(runtime.query(select({}, phrase(p, 'manger'))), []);
        assert.deepEqual(runtime.query(select({ n: 'string' }, composition(variable('n'), 'nom', p))), [{ n: 'Nom inventé Zyx' }]);
        for (const word of ['personne', 'verbeinconnuzyx']) {
            assert.throws(() => runtime.addMemoryPhrase(p, word), /Verbe ou forme conjuguée inconnue/);
            assert.throws(() => runtime.query(['select', {}, ['phrase', p, word]]), /Verbe ou forme conjuguée inconnue/);
        }
        for (const word of ['voitures', 'une voiture', 'nomcommuninconnuzyx']) {
            assert.throws(() => runtime.addMemoryComposition(p, word), /Nom commun inconnu ou non singulier/);
            assert.throws(() => runtime.query(select({}, composition(p, word))), /Nom commun inconnu ou non singulier/);
        }
        for (const word of ['objet', 'au', 'prépositioninconnuezyx', '', 'var']) {
            assert.throws(() => runtime.addMemoryPhrase(p, 'parler', [word, objet]), /Préposition ou locution inconnue/);
            assert.throws(() => runtime.query(select({}, contient([], [word, objet]))), /Préposition ou locution inconnue/);
        }
        assert.throws(() => runtime.addMemoryPhrase(p, 'pense', phrase(p, 'verbeinconnuzyx')), /Verbe ou forme conjuguée inconnue/);
        assert.throws(() => runtime.addMemoryPhrase(p, 'pense', all({ x: 'Ref' }, implies(true, phrase(variable('x'), 'verbeinconnuzyx')))), /Verbe ou forme conjuguée inconnue/);
        assert.throws(() => runtime.query(select({}, and(true, composition(p, 'nomcommuninconnuzyx')))), /Nom commun inconnu/);
        runtime.addMemoryPhrase(p, 'partir', ['parce que', phrase(objet, 'rouler')]);
        assert.equal(runtime.query(select({}, phrase(p, 'partir', ['parce que', phrase(objet, 'rouler')]))).length, 1);
        // NFC, casse et apostrophe typographique n'empêchent pas la reconnaissance lexicale.
        runtime.addMemoryComposition(p, 'A\u0302ge');
        runtime.addMemoryPhrase(p, 'Travailler', ['jusqu’à', objet]);
    });
}

test('SQLite : le lexique et la nature déterminent les mots autorisés', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-dictionary-authority-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const path = join(dir, 'memory.sqlite');
    const runtime = new api.Runtime(path), db = new DatabaseSync(path);
    t.after(() => { db.close(); runtime.close(); });
    db.prepare("DELETE FROM lexique WHERE mot='manger' AND nature='verbe'").run();
    db.prepare("INSERT INTO lexique VALUES ('manger','manuel','nom') ON CONFLICT DO NOTHING").run();
    assert.throws(() => runtime.addMemoryPhrase(new api.Ref(), 'manger'), /Verbe ou forme conjuguée inconnue.*lexique.*verbe/);
    db.prepare("INSERT INTO lexique VALUES ('manger','manuel','verbe')").run();
    assert.doesNotThrow(() => runtime.addMemoryPhrase(new api.Ref(), 'manger'));
    assert.doesNotThrow(() => runtime.addMemoryComposition(new api.Ref(), 'manger'));
    db.prepare("INSERT INTO lexique VALUES ('liaisonzyx','manuel','nom')").run();
    assert.throws(() => runtime.addMemoryPhrase(new api.Ref(), 'parle', ['liaisonzyx', new api.Ref()]), /Préposition ou locution inconnue/);
    db.prepare("INSERT INTO lexique VALUES ('liaisonzyx','manuel','conjonction')").run();
    assert.doesNotThrow(() => runtime.addMemoryPhrase(new api.Ref(), 'parle', ['liaisonzyx', new api.Ref()]));
});

test('Dictionnaire : une base limitée aux infinitifs reçoit les conjugaisons sans doublons', t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-conjugation-migration-'));
    const path = join(dir, 'memory.sqlite');
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const db = new DatabaseSync(path);
    t.after(() => db.close());
    db.exec(`CREATE TABLE lexique_verbes(mot TEXT PRIMARY KEY,source TEXT NOT NULL,nature TEXT NOT NULL) WITHOUT ROWID;
        INSERT INTO lexique_verbes VALUES ('manger','lexique-4.15','verbe')`);
    let runtime = new api.Runtime(path);
    assert.ok(db.prepare("SELECT 1 FROM lexique WHERE mot='mange' AND nature='verbe'").get());
    assert.equal(db.prepare("SELECT count(*) AS n FROM lexique WHERE mot='manger' AND nature='verbe'").get().n, 1);
    const p = new api.Ref();
    runtime.addMemoryPhrase(p, 'mange');
    const count = db.prepare('SELECT count(*) AS n FROM lexique').get().n;
    runtime.close(); runtime = new api.Runtime(path);
    try {
        assert.equal(db.prepare('SELECT count(*) AS n FROM lexique').get().n, count);
        assert.equal(runtime.query(api.select({}, api.phrase(p, 'mange'))).length, 1);
    } finally { runtime.close(); }
});

test('Dictionnaire : une base existante reçoit les adjectifs sans doublons ni perte des ajouts manuels', t => {
    const db = new DatabaseSync(':memory:');
    t.after(() => db.close());
    db.exec(`CREATE TABLE lexique(mot TEXT NOT NULL,source TEXT NOT NULL,nature TEXT NOT NULL,PRIMARY KEY(mot,nature)) WITHOUT ROWID;
        INSERT INTO lexique VALUES ('manger','lexique-4.15-conjugaisons-1','verbe'),
            ('personne','lexique-4.15-conjugaisons-1','nom'),('vérifiable','manuel','adjectif')`);
    const known = initializeVocabulary(db);
    assert.ok(known('adjectif', 'vérifiable'));
    assert.ok(known('adjectif', 'invérifiable'));
    assert.ok(!known('nom', 'vérifiable'));
    assert.equal(db.prepare("SELECT source FROM lexique WHERE mot='vérifiable' AND nature='adjectif'").get().source, 'manuel');
    const before = db.prepare('SELECT * FROM lexique ORDER BY mot,nature').all();
    initializeVocabulary(db);
    assert.deepEqual(db.prepare('SELECT * FROM lexique ORDER BY mot,nature').all(), before);
});

function legacyLexicon(db) {
    db.exec(`CREATE TABLE lexique_verbes(mot TEXT PRIMARY KEY,source TEXT NOT NULL,nature TEXT NOT NULL) WITHOUT ROWID;
        CREATE TABLE lexique_noms_communs(mot TEXT PRIMARY KEY,source TEXT NOT NULL,nature TEXT NOT NULL) WITHOUT ROWID;
        CREATE TABLE lexique_prepositions(mot TEXT PRIMARY KEY,source TEXT NOT NULL,nature TEXT NOT NULL) WITHOUT ROWID;
        INSERT INTO lexique_verbes VALUES ('personnalisezyx','manuel-verbe','verbe'),('manger','manuel','verbe');
        INSERT INTO lexique_noms_communs VALUES ('personnalisezyx','manuel-nom','nom');
        INSERT INTO lexique_prepositions VALUES ('liaisonzyx','manuel-liaison','conjonction');`);
}

test('Migration du lexique : homographes, ajouts et sources conservés, anciennes tables supprimées', t => {
    const db = new DatabaseSync(':memory:');
    t.after(() => db.close());
    legacyLexicon(db);
    const known = initializeVocabulary(db);
    assert.ok(known('verbe', 'personnalisezyx'));
    assert.ok(known('nom', 'personnalisezyx'));
    assert.ok(known('preposition', 'liaisonzyx'));
    assert.ok(!known('nom', 'liaisonzyx'));
    assert.deepEqual(db.prepare("SELECT source,nature FROM lexique WHERE mot='personnalisezyx' ORDER BY nature").all().map(row => ({ ...row })), [
        { source: 'manuel-nom', nature: 'nom' }, { source: 'manuel-verbe', nature: 'verbe' }
    ]);
    assert.equal(db.prepare("SELECT source FROM lexique WHERE mot='manger' AND nature='verbe'").get().source, 'manuel');
    assert.deepEqual(db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(row => row.name), ['lexique']);
    const before = db.prepare('SELECT * FROM lexique ORDER BY mot,nature').all();
    initializeVocabulary(db);
    assert.deepEqual(db.prepare('SELECT * FROM lexique ORDER BY mot,nature').all(), before);
});

test('Migration du lexique : coexistence avec la table unifiée et reprise après une erreur', t => {
    const db = new DatabaseSync(':memory:');
    t.after(() => db.close());
    legacyLexicon(db);
    db.exec(`CREATE TABLE lexique(mot TEXT NOT NULL,source TEXT NOT NULL,nature TEXT NOT NULL,PRIMARY KEY(mot,nature)) WITHOUT ROWID;
        INSERT INTO lexique VALUES ('personnalisezyx','correction','nom');
        CREATE TRIGGER reject_migration BEFORE INSERT ON lexique WHEN NEW.mot='liaisonzyx'
        BEGIN SELECT RAISE(ABORT,'migration refusée'); END;`);
    const tables = () => db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
    const before = tables();
    assert.throws(() => initializeVocabulary(db), /migration refusée/);
    assert.deepEqual(tables(), before);
    assert.equal(db.prepare('SELECT count(*) AS n FROM lexique').get().n, 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM lexique_verbes').get().n, 2);
    db.exec('DROP TRIGGER reject_migration');
    initializeVocabulary(db);
    assert.equal(db.prepare("SELECT source FROM lexique WHERE mot='personnalisezyx' AND nature='nom'").get().source, 'correction');
    assert.equal(db.prepare("SELECT count(*) AS n FROM lexique WHERE mot='personnalisezyx'").get().n, 2);
    assert.deepEqual(tables().map(row => row.name), ['lexique']);
});
