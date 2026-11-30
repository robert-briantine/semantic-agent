const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { exampleScripts } = require('../dist/example-scripts');
const french = require('../dist/lexicon/french.json');
const links = require('../dist/lexicon/prepositions.json');
const lexicalCounts = {
    lexique: french.verbes.length + french.nomsCommuns.length + french.adjectifs.length + links.prepositions.length + links.conjonctions.length
};

async function startServer(t) {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-database-'));
    const child = spawn(process.execPath, ['dist/server.js'], {
        env: { ...process.env, PORT: '0', HOST: '127.0.0.1', MEMORY_DB: join(dir, 'memory.sqlite') },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    t.after(async () => {
        if (child.exitCode === null && child.signalCode === null) {
            const exited = new Promise(resolve => child.once('exit', resolve));
            child.kill(); await exited;
        }
        rmSync(dir, { recursive: true, force: true });
    });
    const url = await new Promise((resolve, reject) => {
        let output = '', errors = '';
        const timer = setTimeout(() => reject(Error('Démarrage trop long')), 10000);
        child.stderr.on('data', chunk => { errors += chunk; });
        child.once('error', error => { clearTimeout(timer); reject(error); });
        child.once('exit', () => { clearTimeout(timer); reject(Error(errors)); });
        child.stdout.on('data', chunk => {
            output += chunk; const match = output.match(/Web app : (http:\/\/\S+)/);
            if (match) { clearTimeout(timer); resolve(match[1]); }
        });
    });
    const request = (path, body) => fetch(new URL(path, url), body === undefined ? {} : {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const query = async (sql, options = {}) => {
        const response = await request('/api/database/query', { sql, ...options });
        return { status: response.status, ...await response.json() };
    };
    return { request, query, remove: (path, body) => fetch(new URL(path, url), {
        method: 'DELETE', ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    }) };
}

test('SQLite : les dix tables, dont le lexique chargé, sont consultables avant toute exécution', async t => {
    const { request, query } = await startServer(t);
    const response = await request('/api/database/tables');
    assert.equal(response.status, 200);
    const { tables } = await response.json();
    assert.deepEqual(tables.map(table => table.name), ['Complement', 'agent_calls', 'compositions', 'fact_arguments', 'lexique', 'phrases', 'primitive_values', 'refs', 'saved_scripts', 'script_history']);
    for (const table of tables) {
        assert.equal(table.rowCount, lexicalCounts[table.name] ?? (table.name === 'saved_scripts' ? exampleScripts.length : 0));
        assert.ok(table.sql.startsWith('CREATE TABLE'));
        const result = await query('SELECT * FROM "' + table.name + '";');
        assert.equal(result.status, 200);
        assert.deepEqual(result.columns, table.columns.map(column => column.name));
        if (table.name === 'saved_scripts') {
            assert.equal(result.rows.length, exampleScripts.length);
            assert.ok(result.rows.every(row => row.type === 'exemple'));
        } else if (lexicalCounts[table.name]) {
            assert.equal(result.rows.length, Math.min(result.limit, table.rowCount));
            assert.ok(result.rows.every(row => typeof row.mot === 'string' && typeof row.source === 'string'));
        } else assert.deepEqual(result.rows, []);
        assert.equal(result.hasMore, table.rowCount > result.limit);
    }
});

test('SQLite : faits et scripts, pagination, jointures et valeurs JSON', async t => {
    const { request, query } = await startServer(t);
    const code = 'const p=new Ref();addMemoryComposition("Alice","Nom",p);addMemoryComposition(32,"Age",p);addMemoryComposition(true,"Actif",p);addMemoryPhrase(p,"dormir");';
    assert.equal((await request('/api/execute', { mode: 'write', code })).status, 200);
    assert.equal((await request('/api/scripts', { name: 'Alice', code, mode: 'write' })).status, 201);
    const first = await query('SELECT * FROM compositions ORDER BY id;', { limit: 2 });
    assert.equal(first.status, 200);
    assert.equal(first.rows.length, 2);
    assert.equal(first.hasMore, true);
    const second = await query('SELECT * FROM compositions ORDER BY id;', { limit: 2, offset: 2 });
    assert.equal(second.rows.length, 1);
    assert.equal(second.offset, 2);
    assert.equal(second.hasMore, false);
    assert.ok(first.rows.every(row => row.id !== second.rows[0].id));
    const rows = await query(`WITH noms AS (SELECT of_value, json_extract(ref, '$') AS nom FROM compositions WHERE name='Nom')
        SELECT noms.nom, json_extract(c.ref, '$') AS age FROM noms JOIN compositions c ON c.of_value=noms.of_value WHERE c.name='Age';`);
    assert.deepEqual(rows.rows, [{ nom: 'Alice', age: 32 }]);
    assert.deepEqual((await query("SELECT name,name_is_list FROM phrases WHERE name='dormir'")).rows, [{ name: 'dormir', name_is_list: 0 }]);
    const scripts = await query("SELECT name,mode FROM saved_scripts WHERE type='utilisateur'");
    assert.deepEqual(scripts.rows, [{ name: 'Alice', mode: 'write' }]);
    const metadata = await (await request('/api/database/tables')).json();
    assert.deepEqual(Object.fromEntries(metadata.tables.map(table => [table.name, table.rowCount])), {
        Complement: 0, agent_calls: 0, compositions: 3, fact_arguments: 7, ...lexicalCounts, phrases: 1, primitive_values: 3, refs: 1, saved_scripts: exampleScripts.length + 1, script_history: 1
    });
    const values = await query("SELECT 1 AS valeur, 2 AS valeur, NULL AS vide, 9007199254740993 AS grand, x'00ff' AS binaire;");
    assert.deepEqual(values.columns, ['valeur', 'valeur:1', 'vide', 'grand', 'binaire']);
    assert.deepEqual(values.rows, [{ valeur: 1, 'valeur:1': 2, vide: null, grand: '9007199254740993', binaire: '0x00ff' }]);
});

test('SQLite : erreurs SQL et écritures refusées sans modifier les données', async t => {
    const { request, query } = await startServer(t);
    for (const sql of ['INSERT INTO refs VALUES (\'test\') RETURNING *', 'DELETE FROM refs', 'DROP TABLE refs', 'SELECT * FROM absente', 'SELECT FROM refs']) {
        const result = await query(sql);
        assert.equal(result.status, 400, sql);
        assert.equal(result.ok, false);
        assert.equal(typeof result.error, 'string');
    }
    for (const body of [{}, { sql: '' }, { sql: 42 }, { sql: 'SELECT 1', limit: 0 }, { sql: 'SELECT 1', limit: 1001 }, { sql: 'SELECT 1', offset: -1 }, { sql: 'SELECT 1', offset: 0.5 }]) {
        assert.equal((await request('/api/database/query', body)).status, 400);
    }
    assert.deepEqual((await query('SELECT * FROM refs')).rows, []);
    assert.deepEqual((await query('SELECT 42 AS reponse')).rows, [{ reponse: 42 }]);
});

test('API : un mot inconnu renvoie une erreur claire et annule les écritures précédentes', async t => {
    const { request, query } = await startServer(t);
    const response = await request('/api/execute', {
        mode: 'write', code: 'const p=new Ref();addMemoryComposition(p,"personne");addMemoryPhrase(p,"verbeinconnuzyx");'
    });
    assert.equal(response.status, 400);
    const data = await response.json();
    assert.equal(data.ok, false);
    assert.match(data.error, /Verbe ou forme conjuguée inconnue.*verbeinconnuzyx/);
    assert.deepEqual((await query('SELECT * FROM compositions')).rows, []);
    assert.deepEqual((await query('SELECT * FROM phrases')).rows, []);
});

test('API console : listes de noms communs, propriété séparée et refus des mots invalides', async t => {
    const { request, query } = await startServer(t);
    const response = await request('/api/execute', { mode: 'write', code: `
        const ref = new Ref();
        addMemoryComposition(ref, ["voiture", "course", "automobile"]);
        addMemoryComposition(ref, "rapide");
        print(query(select({ p: "Ref" }, and(
            composition(variable("p"), ["voiture", "course", "automobile"]),
            composition(variable("p"), "rapide")
        ))));
        print(query(select({},contient(composition(ref,["voiture","course","automobile"]),"voiture"))));
        print(query(select({c:"Composition"},contient(variable("c"),"course"))));
        print(query(select({c:"Composition",p:"Ref"},and(contient(variable("c"),"voiture"),eq(variable("p"),subject(variable("c")))))));
    ` });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.output[0][0].length, 1);
    assert.deepEqual(result.output[1], [[{}]]);
    assert.deepEqual(result.output[2][0][0].c[2], ['voiture', 'course', 'automobile']);
    assert.deepEqual(result.output[3][0][0].p, result.output[3][0][0].c[1]);
    const rows = (await query('SELECT id,name,name_is_list FROM compositions ORDER BY id')).rows;
    assert.deepEqual(rows.map(row => [row.name, row.name_is_list]), [['["voiture","course","automobile"]', 1], ['rapide', 0]]);
    for (const name of [['voiture', 'rapidement'], ['voiture', 'course', 'nomcommuninconnuzyx'], []]) {
        const refused = await request('/api/execute', { mode: 'write', code: `const ref=new Ref();addMemoryComposition(ref,"personne");addMemoryComposition(ref,${JSON.stringify(name)});` });
        assert.equal(refused.status, 400);
        assert.match((await refused.json()).error, /Nom commun inconnu|Nom composé invalide/);
    }
    assert.deepEqual((await query('SELECT id,name,name_is_list FROM compositions ORDER BY id')).rows, rows);
    const invalidCondition = await request('/api/execute', { mode: 'write', code: 'const ref=new Ref();addMemoryComposition(ref,"personne");print(query(select({},subject(phrase(true,"dort")))));' });
    assert.equal(invalidCondition.status, 400);
    assert.match((await invalidCondition.json()).error, /ExpressionBoolean attendue/);
    assert.deepEqual((await query('SELECT id,name,name_is_list FROM compositions ORDER BY id')).rows, rows);
});

test('API : listes verbales complètes, qualificatif final et contrôle des verbes avec rollback', async t => {
    const { request, query } = await startServer(t);
    const response = await request('/api/execute', { mode: 'write', code: `
        const ref=new Ref();
        addMemoryPhrase(ref,["a","été","vérifié"]);
        addMemoryPhrase(ref,["a","été","vérifié","soigneusement"]);
        print(query(select({},phrase(ref,["a","été","vérifié"]))));
        print(query(select({},["phrase",ref,["a","été","vérifié","soigneusement"]])));
        print(query(select({},phrase(ref,["été","a","vérifié"]))));
        print(query(select({p:"Phrase"},eq(subject(variable("p")),ref))));
    ` });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.output.slice(0, 3), [[[{}]], [[{}]], [[]]]);
    assert.deepEqual(result.output[3][0].map(row => row.p[2]), [['a', 'été', 'vérifié'], ['a', 'été', 'vérifié', 'soigneusement']]);
    const rows = (await query('SELECT * FROM phrases ORDER BY id')).rows;
    assert.deepEqual(rows.map(row => [row.name, row.name_is_list]), [
        ['["a","été","vérifié"]', 1], ['["a","été","vérifié","soigneusement"]', 1]
    ]);
    for (const name of [['a', 'verbeinconnuzyx', 'rapidement'], ['a', 42]]) {
        const refused = await request('/api/execute', { mode: 'write', code: `const ref=new Ref();addMemoryPhrase(ref,"dort");addMemoryPhrase(ref,${JSON.stringify(name)});` });
        assert.equal(refused.status, 400);
        assert.match((await refused.json()).error, /Verbe ou forme conjuguée inconnue|Liste verbale invalide/);
    }
    assert.deepEqual((await query('SELECT * FROM phrases ORDER BY id')).rows, rows);
});

test('API : verbe accessible sans import, recherche dans les phrases et rollback des mots invalides', async t => {
    const { request, query } = await startServer(t);
    const response = await request('/api/execute', { mode: 'write', code: `
        const ref=new Ref();
        addMemoryPhrase(ref,"croie");
        addMemoryPhrase(ref,["croie","fermement"]);
        print(query(select({p:"Phrase"},contient(verbe(variable("p")),"croie"))));
        print(query(select({},["contient",["verbe",phrase(ref,"croie")],"croie"])));
        print(query(select({},eq(verbe(phrase(ref,"croie")),"croie"))));
    ` });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.output[0][0].map(row => row.p[2]), ['croie', ['croie', 'fermement']]);
    assert.deepEqual(result.output.slice(1), [[[{}]], [[{}]]]);
    const rows = (await query('SELECT * FROM phrases ORDER BY id')).rows;
    const read = await request('/api/execute', { mode: 'read', code: 'print(query(select({p:"Phrase"},contient(verbe(variable("p")),"croie"))));' });
    assert.equal(read.status, 200);
    assert.deepEqual((await read.json()).output[0], result.output[0]);
    for (const expression of ['contient(verbe(phrase(ref,"verbeinconnuzyx")),"croie")', '["=",["verbe",phrase(ref,"croie"),true],"croie"]']) {
        const refused = await request('/api/execute', { mode: 'write', code: `const ref=new Ref();addMemoryPhrase(ref,"dort");print(query(select({},${expression})));` });
        assert.equal(refused.status, 400);
        assert.match((await refused.json()).error, /Verbe ou forme conjuguée inconnue|verbe attend exactement une expression/);
    }
    assert.deepEqual((await query('SELECT * FROM phrases ORDER BY id')).rows, rows);
});

test('API : complements accessible sans import, couples et valeurs typées, erreurs avec rollback', async t => {
    const { request, query } = await startServer(t);
    const response = await request('/api/execute', { mode: 'write', code: `
        const ref=new Ref();const rapport=new Ref();const destinataire=new Ref();
        const action=phrase(ref,"envoie",rapport,["à",destinataire],false,0,rapport);
        addMemoryPhrase(ref,"envoie",rapport,["à",destinataire],false,0,rapport);
        print(query(select({p:"Phrase"},contient(complements(variable("p")),["à",destinataire]))));
        print(query(select({},["contient",["complements",action],false])));
        print(query(select({},contient(complements(action),destinataire))));
        print(query(select({c:"complements"},eq(variable("c"),complements(action)))));
        print(query(select({},contient(complements(phrase(ref,"dort")),rapport))));
    ` });
    assert.equal(response.status, 200);
    const result = await response.json();
    const action = result.output[0][0][0].p;
    assert.deepEqual(result.output[1], [[{}]]);
    assert.deepEqual(result.output[2], [[]]);
    assert.deepEqual(result.output[3], [[{ c: action.slice(3) }]]);
    assert.deepEqual(result.output[4], [[]]);
    const rows = (await query('SELECT * FROM phrases ORDER BY id')).rows;
    const read = await request('/api/execute', { mode: 'read', code: 'print(query(select({p:"Phrase"},contient(complements(variable("p")),false))));' });
    assert.equal(read.status, 200);
    assert.deepEqual((await read.json()).output[0], result.output[0]);
    for (const [expression, error] of [
        ['contient(complements(phrase(ref,"dort")),"texte")', /Chaîne interdite comme complément/],
        ['contient(complements(phrase(ref,"dort")),["liaisoninconnuezyx",ref])', /Préposition ou locution inconnue/],
        ['["contient",["complements",phrase(ref,"dort"),true],ref]', /complements attend exactement une expression/]
    ]) {
        const refused = await request('/api/execute', { mode: 'write', code: `const ref=new Ref();addMemoryPhrase(ref,"dort");print(query(select({},${expression})));` });
        assert.equal(refused.status, 400);
        assert.match((await refused.json()).error, error);
    }
    assert.deepEqual((await query('SELECT * FROM phrases ORDER BY id')).rows, rows);
});

test('API : variables string dans les composants du nom, sans valeurs primitives préalables', async t => {
    const { request, query } = await startServer(t);
    const response = await request('/api/execute', { mode: 'write', code: `
        const ref = new Ref();
        addMemoryComposition(ref,["ensemble","voiture"]);
        const r = query(select({r:"Ref",s:"string"},composition(variable("r"),["ensemble",variable("s")])));
        print(r);
        print(query(["select",{r:"Ref",s:"string"},["composition",variable("r"),["ensemble",variable("s")]]]));
        print(query(select({text:"string"},eq(variable("text"),variable("text")))));
    ` });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.output[0][0].length, 1);
    assert.equal(result.output[0][0][0].s, 'voiture');
    assert.equal(typeof result.output[0][0][0].r.id, 'string');
    assert.deepEqual(result.output[1], result.output[0]);
    assert.deepEqual(result.output[2], [[]]);
    const rows = (await query('SELECT * FROM compositions ORDER BY id')).rows;
    assert.deepEqual((await query("SELECT value FROM primitive_values WHERE type='string'")).rows, []);
    const read = await request('/api/execute', { mode: 'read', code: 'print(query(select({r:"Ref",s:"string"},composition(variable("r"),["ensemble",variable("s")]))));' });
    assert.equal(read.status, 200);
    assert.deepEqual((await read.json()).output[0], result.output[0]);
    for (const [code, error] of [
        ['const ref=new Ref();addMemoryComposition(ref,["ensemble",variable("s")]);', /Variable non déclarée/],
        ['const ref=new Ref();addMemoryComposition(ref,["ensemble","voiture"]);print(query(select({r:"Ref",s:"number"},composition(variable("r"),["ensemble",variable("s")]))));', /type string/]
    ]) {
        const refused = await request('/api/execute', { mode: 'write', code });
        assert.equal(refused.status, 400);
        assert.match((await refused.json()).error, error);
    }
    assert.deepEqual((await query('SELECT * FROM compositions ORDER BY id')).rows, rows);
});

test('SQLite : une requête lente est interrompue et le serveur reste disponible', async t => {
    const { request, query } = await startServer(t);
    const slow = query('WITH RECURSIVE n(x) AS (VALUES(0) UNION ALL SELECT x+1 FROM n WHERE x<1000000000) SELECT sum(x) FROM n;');
    assert.equal((await request('/health')).status, 200);
    const result = await slow;
    assert.equal(result.status, 408);
    assert.equal(result.ok, false);
    assert.deepEqual((await query('SELECT 1 AS resultat')).rows, [{ resultat: 1 }]);
});

test('API : aperçu puis suppression des faits liés à une référence, avec compléments imbriqués', async t => {
    const { request, query, remove } = await startServer(t);
    const execution = await request('/api/execute', { mode: 'write', code: 'const p=new Ref();const autre=new Ref();addMemoryComposition("Alice","Nom",p);addMemoryComposition("Bob","Nom",autre);addMemoryPhrase(autre,"penser",phrase(autre, "voir", p));print(p);' });
    assert.equal(execution.status, 200);
    const id = (await execution.json()).output[0][0].id;
    const endpoint = '/api/refs/' + encodeURIComponent(id);
    const preview = await (await request(endpoint)).json();
    assert.deepEqual(preview, { ok: true, refId: id, exists: true, compositions: 1, phrases: 2 });
    for (const body of [undefined, {}, { mode: 'read' }, { mode: 'admin' }]) {
        const refused = await remove(endpoint, body);
        assert.equal(refused.status, 403);
        assert.equal((await refused.json()).ok, false);
        assert.deepEqual(await (await request(endpoint)).json(), preview);
    }
    const response = await remove(endpoint, { mode: 'write' });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.deleted, { compositions: 1, phrases: 2, refs: 1, primitiveValues: 1 });
    assert.deepEqual((await query('SELECT json_extract(ref,\'$\') AS nom FROM compositions')).rows, [{ nom: 'Bob' }]);
    assert.deepEqual((await query('SELECT * FROM phrases')).rows, []);
    assert.deepEqual(await (await request(endpoint)).json(), { ok: true, refId: id, exists: false, compositions: 0, phrases: 0 });
    assert.deepEqual((await (await remove(endpoint, { mode: 'write' })).json()).deleted, { compositions: 0, phrases: 0, refs: 0, primitiveValues: 0 });
});

test('API : sélection multiple, aperçu sans doublon et suppression en mode écriture uniquement', async t => {
    const { request, query } = await startServer(t);
    const execution = await request('/api/execute', { mode: 'write', code: 'const a=new Ref();const b=new Ref();const c=new Ref();addMemoryComposition(a,"Personne");addMemoryComposition(b,"Personne");addMemoryComposition(c,"Personne");addMemoryPhrase(a,"voir",b);addMemoryPhrase(a,"savoir",c);addMemoryPhrase(c,"rester");print(a,b,c);' });
    assert.equal(execution.status, 200);
    const [a, b, c] = (await execution.json()).output[0];
    const refIds = [a.id, b.id, a.id];
    const preview = await (await request('/api/refs/preview', { refIds })).json();
    assert.deepEqual(preview, { ok: true, refIds: [a.id, b.id], existingRefs: 2, compositions: 2, phrases: 2 });
    for (const mode of [undefined, 'read', 'admin']) {
        assert.equal((await request('/api/refs/delete', { refIds, mode })).status, 403);
        assert.deepEqual(await (await request('/api/refs/preview', { refIds })).json(), preview);
    }
    for (const invalid of [undefined, [], 'abc', [1], [''], [a.id, null]]) {
        assert.equal((await request('/api/refs/preview', { refIds: invalid })).status, 400);
        assert.equal((await request('/api/refs/delete', { refIds: invalid, mode: 'write' })).status, 400);
    }
    const deletion = await request('/api/refs/delete', { refIds, mode: 'write' });
    assert.equal(deletion.status, 200);
    assert.deepEqual(await deletion.json(), { ok: true, refIds: [a.id, b.id], deleted: { compositions: 2, phrases: 2, refs: 2, primitiveValues: 0 } });
    assert.deepEqual((await query('SELECT json_extract(ref,\'$.$ref\') AS id FROM compositions')).rows, [{ id: c.id }]);
    assert.deepEqual((await query('SELECT name FROM phrases')).rows, [{ name: 'rester' }]);
});
