const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { spawn, execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { prepareAgentExamples } = require('../public/agent-examples.cjs');
const { exampleScripts } = require('../dist/example-scripts');

async function browserPage(t, chrome, url, directory) {
    const browser = spawn(chrome, [
        '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-networking',
        '--remote-debugging-port=0', '--user-data-dir=' + directory, 'about:blank'
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    t.after(async () => {
        if (browser.exitCode !== null || browser.signalCode !== null) return;
        const exited = new Promise(resolve => browser.once('exit', resolve));
        browser.kill(); await exited;
    });
    const debuggerUrl = await new Promise((resolve, reject) => {
        let errors = '';
        const timeout = setTimeout(() => reject(Error('Démarrage de Chrome trop long')), 10000);
        browser.once('error', error => { clearTimeout(timeout); reject(error); });
        browser.stderr.on('data', data => {
            errors += data;
            const match = errors.match(/DevTools listening on (ws:\/\/\S+)/);
            if (match) { clearTimeout(timeout); resolve(match[1]); }
        });
    });
    const targets = await (await fetch('http://' + new URL(debuggerUrl).host + '/json/list')).json();
    const socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
    t.after(() => socket.close());
    await new Promise((resolve, reject) => {
        socket.addEventListener('open', resolve, { once: true });
        socket.addEventListener('error', reject, { once: true });
    });
    const pending = new Map();
    let serial = 0, onLoad;
    socket.addEventListener('message', event => {
        const message = JSON.parse(event.data);
        if (message.method === 'Page.loadEventFired') onLoad?.();
        const callback = pending.get(message.id);
        if (callback) { pending.delete(message.id); callback(message); }
    });
    const command = (method, params = {}) => new Promise((resolve, reject) => {
        const id = ++serial;
        const timeout = setTimeout(() => { pending.delete(id); reject(Error('Chrome : délai dépassé pour ' + method)); }, 10000);
        pending.set(id, message => { clearTimeout(timeout); message.error ? reject(Error(message.error.message)) : resolve(message.result); });
        socket.send(JSON.stringify({ id, method, params }));
    });
    await command('Page.enable');
    const loaded = new Promise(resolve => { onLoad = resolve; });
    await command('Page.navigate', { url });
    await loaded;
    const evaluate = async expression => {
        const response = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        assert.equal(response.exceptionDetails, undefined, JSON.stringify(response.exceptionDetails));
        return response.result.value;
    };
    evaluate.command = command;
    evaluate.reload = async () => {
        const loaded = new Promise(resolve => { onLoad = resolve; });
        await command('Page.reload'); await loaded;
    };
    return evaluate;
}

test('Types Monaco : symboles globaux, inférence des requêtes et erreurs de type', () => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-editor-types-'));
    try {
        const script = join(dir, 'script.ts');
        writeFileSync(script, `
            const p = new Ref();
            addMemoryComposition(p, "Personne");
            const rows = query(select({ p: "Ref" }, composition(variable("p"), "Personne")));
            const ref: Ref = rows[0].p;
            const action: Phrase = query(select({ action: "Phrase" }, eq(variable("action"), variable("action"))))[0].action;
            const storedComposition: Composition = memoryComposition()[0];
            const property: Composition = composition(p, "Personne");
            const nestedProperty: Element = composition("Alice", "Nom", p);
            const returnedProperty: Composition = addMemoryComposition(p, "Personne");
            const compoundProperty: Composition = composition(p, ["voiture", "course", "automobile"]);
            addMemoryComposition(p, ["voiture", "course", "automobile"]);
            const compoundRef: Ref = query(select({ p: "Ref" }, composition(variable("p"), ["voiture", "course"])))[0].p;
            const literalNoun: Composition = ["composition", p, ["voiture", "course", "automobile"]];
            const noNameVariable: undefined = query(select({ course: "number" }, composition(p, ["var", "course"])))[0].course;
            select({}, contient(composition(p, ["voiture", "course"]), "voiture"));
            select({}, ["contient", ["composition", p, ["voiture", "course"]], "course"]);
            const contained: Composition = query(select({ c: "Composition" }, contient(variable("c"), "voiture")))[0].c;
            const searched: string = query(select({ mot: "string" }, contient(composition(p, ["voiture", "course"]), variable("mot"))))[0].mot;
            // @ts-expect-error Une composition contient des noms, pas des Ref.
            contient(composition(p, ["voiture", "course"]), p);
            // @ts-expect-error Une liste de compléments n'accepte toujours pas de chaîne.
            contient([], "voiture");
            // @ts-expect-error Tous les composants du nom doivent être des chaînes.
            composition(p, ["voiture", 42]);
            // @ts-expect-error Les tableaux imbriqués ne sont pas des noms communs.
            addMemoryComposition(p, ["voiture", ["course"]]);
            const properties = query(select({ c: "Composition", unused: "string" }, phrase(p, "pense", variable("c"))));
            const selectedProperty: Composition = properties[0].c;
            const unusedProperty: undefined = properties[0].unused;
            const propertyPattern = query(select({ p: "Ref", unused: "string" }, ["composition", ["var", "p"], "Personne"]));
            const propertyRef: Ref = propertyPattern[0].p;
            const propertyUnused: undefined = propertyPattern[0].unused;
            // @ts-expect-error Composition est un type tuple, pas un constructeur.
            new Composition(p, "Personne");
            // @ts-expect-error Le helper est est remplacé par composition.
            est(p, "Personne");
            const refs: Set<Ref> = memoryRef();
            const actions = query(select({ c: "complements", objet: "Ref" }, and(
                phrase(p, "donner", variable("c")), contient(variable("c"), ["à", variable("objet")])
            )));
            const liste: Complements = actions[0].c;
            const direct: Complement = p;
            const introduit: Complement = ["à", p];
            const preposition: Preposition = "depuis";
            const locution: Preposition = "à côté de";
            const temps: Preposition = "au moment de";
            const moyen: Preposition = "par l'intermédiaire de";
            const proportion: Preposition = "à hauteur de";
            const conjonction: Preposition = "parce que";
            const liaison: Preposition = preposition;
            const objet: Ref = actions[0].objet;
            const rawComplements: Complements = query(select({ c: "complements" }, ["phrase", p, "donner", ["var", "c"]]))[0].c;
            const rawContains: Complements = query(select({ c: "complements" }, ["contient", ["var", "c"], ["à", p]]))[0].c;
            // @ts-expect-error Une liste de compléments n'est pas une chaîne.
            const invalidList: string = actions[0].c;
            print(ref, action, storedComposition, refs, memoryRelation());
            addMemoryComposition(true, "Actif", p);
            const unite = new Ref();
            addMemoryComposition(unite, "Unité");
            addMemoryComposition("kg", "Symbole", unite);
            addMemoryPhrase(p, "mesurer", ["valeur", 12.5], ["unité", unite], false);
            // @ts-expect-error Une chaîne nue n'est pas un complément.
            addMemoryPhrase(p, "envoyer", "rapport");
            // @ts-expect-error La valeur d'un complément nommé ne peut pas être une chaîne.
            addMemoryPhrase(p, "envoyer", ["objet", "rapport"]);
            // @ts-expect-error La règle s'applique aussi aux requêtes phrase.
            phrase(p, "envoyer", ["objet", "rapport"]);
            // @ts-expect-error La règle s'applique aux tuples de phrase.
            phrase(p, "envoyer", "rapport");
            // @ts-expect-error La règle s'applique aux recherches contient.
            contient(variable("c"), ["objet", "rapport"]);
            const primitives = query(select({ nom: "string", age: "number", actif: "boolean" },
                and(composition(variable("nom"), "Nom", p), composition(variable("age"), "Age", p), composition(variable("actif"), "Actif", p))));
            const nom: string = primitives[0].nom;
            const age: number = primitives[0].age;
            const actif: boolean = primitives[0].actif;
            const union: QueryResult<{ value: "string" | "number" }>['value'] = 42;
            const projected = query(select({ p: "Ref", n: "string" }, composition(variable("p"), "Personne")));
            const projectedRef: Ref = projected[0].p;
            const unusedName: undefined = projected[0].n;
            const raw = query(select({ p: "Ref", n: "string" }, ["composition", ["var", "p"], "Personne"]));
            const rawRef: Ref = raw[0].p;
            const rawUnused: undefined = raw[0].n;
            const shadow = query(select({ p: "Ref", n: "string" }, and(
                composition(variable("p"), "Personne"), exists({ n: "Ref" }, eq(variable("n"), variable("p")))
            )));
            const shadowUnused: undefined = shadow[0].n;
            const shadowRef: Ref = shadow[0].p;
            const constant = query(select({ n: "string" }, true));
            const unusedConstant: undefined = constant[0].n;
            const switched = query(select({ p: "Ref", unused: "string" }, switchCase([
                implies(composition(variable("p"), "Prioritaire"), false),
                implies(phrase(variable("p"), "travailler"), eq(variable("p"), p))
            ], eq(variable("p"), p))));
            const switchedRef: Ref = switched[0].p;
            const switchedUnused: undefined = switched[0].unused;
            select({}, switchCase([], switchCase([implies(true, false)], true)));
            select({}, ["switchCase", [["=>", true, false]], true]);
            // @ts-expect-error Les résultats des cas doivent être des expressions.
            switchCase([implies(true, true)], "invalide");
            // @ts-expect-error La variable doit être déclarée par select.
            select({}, switchCase([implies(composition(variable("missing"), "Personne"), true)], false));
            function dynamic(q: Query<{ p: "Ref", n: "string" }>) {
                const maybeName: string | undefined = query(q)[0].n;
                // @ts-expect-error Une expression dynamique peut ne pas utiliser n.
                const unsafeName: string = query(q)[0].n;
            }
            // @ts-expect-error Une variable inutilisée n'est pas une chaîne.
            const invalidUnused: string = projected[0].n;
            // @ts-expect-error Une variable number ne produit pas une chaîne.
            const invalidPrimitive: string = primitives[0].age;
            // @ts-expect-error Un type de variable inconnu est refusé.
            select({ value: "Date" }, true);
            // @ts-expect-error Une requête exige un tuple Query.
            query("invalide");
            // @ts-expect-error La propriété p est une Ref, pas une chaîne.
            const invalid: string = rows[0].p;
            ${exampleScripts.map(script => '{\n' + script.code + '\n}').join('\n')}
        `);
        const program = ts.createProgram([resolve('dist/editor/structure-langage.d.ts'), script], {
            noEmit: true, strict: true, target: ts.ScriptTarget.ES2022,
            lib: ['lib.es2022.d.ts'], types: []
        });
        const diagnostics = ts.getPreEmitDiagnostics(program);
        assert.deepEqual(diagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n')), []);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test('Monaco, sa librairie et les API sont accessibles sans authentification', async t => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-editor-server-'));
    // Une ancienne variable API_KEY ne doit plus restreindre l’accès.
    const child = spawn(process.execPath, ['dist/server.js'], {
        env: { ...process.env, HOST: '127.0.0.1', PORT: '0', API_KEY: 'editor-test', MEMORY_DB: join(dir, 'memory.sqlite') },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    t.after(async () => {
        if (child.exitCode === null && child.signalCode === null) {
            const exited = new Promise(resolve => child.once('exit', resolve));
            child.kill();
            await exited;
        }
        rmSync(dir, { recursive: true, force: true });
    });
    const url = await new Promise((resolve, reject) => {
        let output = '', errors = '';
        const timer = setTimeout(() => reject(new Error('Démarrage du serveur trop long')), 10000);
        child.stderr.on('data', chunk => { errors += chunk; });
        child.on('error', error => { clearTimeout(timer); reject(error); });
        child.on('exit', code => { clearTimeout(timer); reject(new Error(`Serveur arrêté (${code}) : ${errors}`)); });
        child.stdout.on('data', chunk => {
            output += chunk;
            const match = output.match(/Web app : (http:\/\/\S+)/);
            if (match) { clearTimeout(timer); resolve(match[1]); }
        });
    });
    const source = await fetch(new URL('editor/structure-langage.ts', url));
    assert.equal(source.status, 200);
    assert.equal(await source.text(), readFileSync('src/structure-langage.ts', 'utf8'));
    const agentSource = await fetch(new URL('editor/structure-langage-pour-ia.ts', url));
    assert.equal(agentSource.status, 200);
    assert.equal(await agentSource.text(), readFileSync('src/structure-langage-pour-ia.ts', 'utf8'));
    const consolePage = await fetch(url);
    const consoleHtml = await consolePage.text();
    assert.match(consoleHtml, /structure-langage-pour-ia\.ts/);
    assert.doesNotMatch(consoleHtml, /id="key"/);
    assert.doesNotMatch(consoleHtml, /Exemple de lecture|Exemples API|id="loadExamples"|id="example"/);
    const declarations = await fetch(new URL('editor/structure-langage.d.ts', url));
    assert.equal(declarations.status, 200);
    assert.match(await declarations.text(), /declare class Ref/);
    const documentation = await fetch(new URL('docs/', url));
    assert.equal(documentation.status, 200);
    const documentationHtml = await documentation.text();
    assert.match(documentationHtml, /Documentation API/);
    assert.doesNotMatch(documentationHtml, /id="key"/);
    for (const asset of ['app.js', 'app.css', 'documentation.js', 'documentation.css', 'editor.worker.js', 'ts.worker.js']) {
        const response = await fetch(new URL('assets/' + asset, url));
        assert.equal(response.status, 200, asset);
        assert.match(response.headers.get('content-type'), asset.endsWith('.css') ? /text\/css/ : /javascript/);
        await response.body.cancel();
    }
    for (const [endpoint, file] of [['library', 'src/structure-langage-pour-ia.ts'], ['examples', 'src/lg-exemple executable.ts']]) {
        const response = await fetch(new URL('api/' + endpoint, url));
        assert.equal(response.status, 200);
        assert.equal(await response.text(), readFileSync(file, 'utf8'));
    }
    const examples = await fetch(new URL('api/examples', url));
    assert.equal(await examples.text(), readFileSync('src/lg-exemple executable.ts', 'utf8'));
    const code = prepareAgentExamples(exampleScripts.find(script => script.id.endsWith('f018')).code);
    const execution = await fetch(new URL('api/execute', url), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, mode: 'write' })
    });
    const result = await execution.json();
    assert.equal(execution.status, 200, JSON.stringify(result));
    assert.equal(result.ok, true);
    assert.deepEqual(result.output, [[[{ nom: 'Nora' }]], [[]]]);

    const chrome = [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
        .find(path => path && existsSync(path));
    await t.test('Le navigateur initialise Monaco et active l’exécution sans champ de clé API', {
        skip: chrome ? false : 'Chrome/Chromium absent ; définir CHROME_BIN pour le test navigateur.'
    }, async () => {
        const { stdout: html } = await promisify(execFile)(chrome, [
            '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-networking',
            '--user-data-dir=' + join(dir, 'browser'), '--dump-dom', '--timeout=10000',
            '--virtual-time-budget=3000', url
        ], { timeout: 15000, maxBuffer: 3 * 1024 * 1024 });
        const run = html.match(/<button id="run"[^>]*>/)?.[0];
        assert.ok(run, 'Bouton d’exécution présent');
        assert.doesNotMatch(run, /disabled/);
        assert.match(html, /class="monaco-editor /);
        assert.doesNotMatch(html, /Chargement de Monaco…|Éditeur indisponible\./);
        assert.match(html, /TypeScript · autocomplétion et vérification des types/);
        assert.match(html, /id="userScriptsTab"[^>]*aria-selected="true"/);
        assert.match(html, /id="exampleScriptsTab"[^>]*aria-selected="false"/);
        const users = html.match(/<select id="savedScripts"[^>]*>(.*?)<\/select>/s)?.[1];
        assert.ok(users);
        assert.doesNotMatch(users, /Exemple switchCase/);
        assert.match(html, /id="exampleScriptsPanel"[^>]*hidden/);
        assert.match(html, /Exemple switchCase — 1\. Insertion/);
        assert.match(html, /Exemple switchCase — 2\. Requête/);
        for (const script of exampleScripts) assert.ok(html.includes(script.name), script.name);
        assert.doesNotMatch(html, /Exemple de lecture|Exemples API/);
    });
    await t.test('Onglets Script et Exemple : listes séparées, chargement, clonage et suppression utilisateur', {
        skip: chrome ? false : 'Chrome/Chromium absent ; définir CHROME_BIN pour le test navigateur.'
    }, async t => {
        const created = await fetch(new URL('api/scripts', url), {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Mon script personnel', code: 'print("personnel");', mode: 'read' })
        });
        assert.equal(created.status, 201);
        const userScript = await created.json();
        const evaluate = await browserPage(t, chrome, url, join(dir, 'browser-scripts'));
        const states = await evaluate(`(async () => {
            const $ = id => document.getElementById(id);
            const wait = async condition => {
                for (let i = 0; i < 100; i++) {
                    if (condition()) return;
                    await new Promise(resolve => setTimeout(resolve, 50));
                }
                throw Error('État attendu absent : ' + condition);
            };
            window.confirm = () => true;
            await wait(() => $('savedExamples')?.options.length === ${exampleScripts.length + 1} && !$('savedScripts').disabled);
            const initial = {
                users: [...$('savedScripts').options].filter(option => option.value).map(option => option.textContent),
                examples: [...$('savedExamples').options].filter(option => option.value).map(option => option.textContent)
            };
            $('scriptName').value = 'Brouillon conservé';
            $('scriptName').dispatchEvent(new Event('input'));
            $('exampleScriptsTab').click();
            const browsing = { hiddenUsers: $('userScriptsPanel').hidden, hiddenExamples: $('exampleScriptsPanel').hidden,
                name: $('scriptName').value, deleteButton: !!$('exampleScriptsPanel').querySelector('#deleteScript') };
            $('savedExamples').value = [...$('savedExamples').options].find(option => option.textContent.includes('Requête')).value;
            $('savedExamples').dispatchEvent(new Event('change'));
            $('openExample').click();
            await wait(() => $('scriptName').readOnly);
            const exampleName = $('scriptName').value;
            const example = { readOnly: $('scriptName').readOnly, saveDisabled: $('saveScript').disabled };
            $('cloneScript').click();
            await wait(() => $('userScriptsTab').getAttribute('aria-selected') === 'true' && !$('scriptName').readOnly);
            const copyId = $('savedScripts').value;
            const cloned = { copyId, userCount: $('savedScripts').options.length - 1,
                name: $('scriptName').value, saveDisabled: $('saveScript').disabled,
                examplesHidden: $('exampleScriptsPanel').hidden };
            $('scriptName').value = 'Ma copie modifiée';
            $('scriptName').dispatchEvent(new Event('input'));
            $('saveScript').click();
            await wait(() => $('scriptStatus').textContent.includes('enregistré sur le serveur'));
            $('deleteScript').click();
            await wait(() => $('scriptStatus').textContent.includes('supprimé'));
            $('exampleScriptsTab').click();
            return { initial, browsing, example, cloned, exampleName,
                finalUsers: [...$('savedScripts').options].filter(option => option.value).map(option => option.textContent),
                finalExamples: [...$('savedExamples').options].filter(option => option.value).map(option => option.textContent) };
        })()`);
        assert.deepEqual(states.initial.users, ['Mon script personnel']);
        assert.equal(states.initial.examples.length, exampleScripts.length);
        assert.deepEqual(states.browsing, { hiddenUsers: true, hiddenExamples: false, name: 'Brouillon conservé', deleteButton: false });
        assert.deepEqual(states.example, { readOnly: true, saveDisabled: true });
        assert.ok(states.cloned.copyId);
        assert.equal(states.cloned.userCount, 3);
        assert.equal(states.cloned.name, states.exampleName + ' — copie');
        assert.equal(states.cloned.saveDisabled, false);
        assert.equal(states.cloned.examplesHidden, true);
        assert.deepEqual(states.finalUsers, ['Brouillon conservé', ...states.initial.users]);
        assert.deepEqual(states.finalExamples, states.initial.examples);
        const list = await (await fetch(new URL('api/scripts', url))).json();
        assert.ok(!list.some(script => script.id === states.cloned.copyId));
        assert.ok(list.some(script => script.id === userScript.id));
        assert.equal(list.filter(script => script.type === 'exemple').length, exampleScripts.length);
    });
    await t.test('Scripts : autosauvegarde, saisie pendant un enregistrement, versions, restauration et reprise du brouillon', {
        skip: chrome ? false : 'Chrome/Chromium absent ; définir CHROME_BIN pour le test navigateur.'
    }, async () => {
        const evaluate = await browserPage(t, chrome, url, join(dir, 'browser-autosave'));
        const wait = condition => evaluate(`(async()=>{for(let i=0;i<120;i++){if(await (${condition})())return;await new Promise(resolve=>setTimeout(resolve,50));}throw Error('Attente dépassée : '+JSON.stringify({status:document.getElementById('scriptStatus').textContent,editor:document.getElementById('editorStatus').textContent,name:document.getElementById('scriptName').value}));})()`);
        const editCode = async text => {
            await evaluate(`document.querySelector('#code .native-edit-context, #code textarea.inputarea').focus()`);
            await evaluate.command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 });
            await evaluate.command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 });
            await evaluate.command('Input.insertText', { text });
        };
        await wait(`()=>document.querySelector('#code .native-edit-context, #code textarea.inputarea')&&!document.getElementById('newScript').disabled`);
        await evaluate(`window.confirm=()=>true;document.getElementById('scriptName').value='Autosauvegarde navigateur';document.getElementById('scriptName').dispatchEvent(new Event('input'));`);
        await editCode('print(1);');
        await wait(`()=>document.getElementById('scriptStatus').textContent.includes('enregistré sur le serveur')&&!document.getElementById('saveScript').disabled`);
        const id = await evaluate(`document.getElementById('savedScripts').value`);
        const read = async (path = '') => (await fetch(new URL('api/scripts/' + id + path, url))).json();
        assert.equal((await read()).code, 'print(1);');
        const firstVersion = (await read('/history')).versions[0].id;
        await evaluate(`window.savedFetch=window.fetch;window.delaySave=true;window.fetch=async(...args)=>{
            const response=await window.savedFetch(...args);
            if(String(args[0]).includes('/api/scripts/autosave')&&window.delaySave){window.delaySave=false;window.savingStarted=true;await new Promise(resolve=>setTimeout(resolve,500));}
            return response;
        };`);
        await editCode('print(2);');
        await wait(`()=>window.savingStarted===true`);
        await editCode('print(3);');
        await wait(`async()=>{const s=await(await fetch('/api/scripts/${id}')).json();return s.code==='print(3);'&&!document.getElementById('saveScript').disabled;}`);
        assert.equal((await read()).code, 'print(3);');
        await evaluate(`document.getElementById('scriptHistoryPanel').open=true`);
        await wait(`()=>document.getElementById('scriptHistoryVersions').options.length>2&&!document.getElementById('scriptHistoryVersions').disabled`);
        await evaluate(`const select=document.getElementById('scriptHistoryVersions');select.value='${firstVersion}';select.dispatchEvent(new Event('change'));`);
        await wait(`()=>document.getElementById('scriptHistoryPreview').textContent==='print(1);'&&!document.getElementById('scriptHistoryRestore').disabled`);
        await evaluate(`document.getElementById('scriptHistoryRestore').click()`);
        await wait(`()=>document.getElementById('scriptStatus').textContent.includes('Version restaurée')`);
        assert.equal((await read()).code, 'print(1);');
        await wait(`()=>!document.getElementById('scriptHistoryClear').disabled`);
        await evaluate(`document.getElementById('scriptHistoryClear').click()`);
        await wait(`()=>document.getElementById('scriptHistoryStatus').textContent.includes('effacée')`);
        assert.deepEqual((await read('/history')).versions, []);
        assert.equal((await read()).code, 'print(1);');
        await editCode('print(4);');
        await evaluate.reload();
        await evaluate(`window.confirm=()=>true`);
        await wait(`async()=>document.getElementById('savedScripts').value==='${id}'&&(await(await fetch('/api/scripts/${id}')).json()).code==='print(4);'&&!document.getElementById('saveScript').disabled`);
        assert.equal((await read()).code, 'print(4);');
        await fetch(new URL('api/scripts/' + id, url), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Autosauvegarde navigateur', code: 'print("autre onglet");', mode: 'read' }) });
        await editCode('print(5);');
        await wait(`()=>document.getElementById('scriptStatus').textContent.includes('modifié ailleurs')`);
        assert.equal((await read()).code, 'print("autre onglet");');
        await evaluate(`document.getElementById('cloneScript').click()`);
        await wait(`()=>document.getElementById('savedScripts').value!=='${id}'&&!document.getElementById('cloneScript').disabled`);
        const copyId = await evaluate(`document.getElementById('savedScripts').value`);
        assert.equal((await (await fetch(new URL('api/scripts/' + copyId, url))).json()).code, 'print(5);');
        await evaluate(`document.getElementById('scriptHistoryPanel').open=true`);
        await wait(`()=>!document.getElementById('scriptHistoryClearAll').disabled`);
        await evaluate(`document.getElementById('scriptHistoryClearAll').click()`);
        await wait(`()=>document.getElementById('scriptHistoryStatus').textContent.includes('effacée')`);
        assert.deepEqual((await read('/history')).versions, []);
        assert.equal(await evaluate(`document.getElementById('results').textContent`), '');
    });
    await t.test('L’onglet Base SQLite charge les dix tables et leurs résultats dans le navigateur', {
        skip: chrome ? false : 'Chrome/Chromium absent ; définir CHROME_BIN pour le test navigateur.'
    }, async () => {
        const { stdout: html } = await promisify(execFile)(chrome, [
            '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-networking',
            '--user-data-dir=' + join(dir, 'browser-database'), '--dump-dom', '--timeout=10000',
            '--virtual-time-budget=3000', new URL('/#database', url).href
        ], { timeout: 15000, maxBuffer: 3 * 1024 * 1024 });
        assert.equal((html.match(/class="database-table"/g) ?? []).length, 10);
        assert.match(html, /10 table\(s\) · compteurs actualisés/);
        assert.match(html, /ligne\(s\) affichée\(s\)/);
        assert.match(html, /Colonnes de Complement/);
        assert.doesNotMatch(html, /Requête en cours…|Chargement des tables…/);
    });
});
