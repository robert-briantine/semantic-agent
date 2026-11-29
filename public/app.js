import * as monaco from 'monaco-editor/editor';
import { initDatabaseBrowser } from './database-browser.js';
import { initAgentHistory } from './agent-history.js';
import { initScriptManager } from './script-manager.js';
import { appendConsoleValue, parseConsoleValue, referenceId, resetReferenceActions, setReferenceWriteMode, initReferenceActions } from './console-values.js';
import 'monaco-editor/features/register.all';
import 'monaco-editor/languages/definitions/typescript/register';
import * as typescript from 'monaco-editor/languages/features/typescript/register';

self.MonacoEnvironment = {
    getWorker(_moduleId, label) {
        return new Worker(label === 'typescript' || label === 'javascript' ? '/assets/ts.worker.js' : '/assets/editor.worker.js', { type: 'module' });
    }
};

const $ = id => document.getElementById(id);
const code = $('code'), results = $('results');
const sample = `// Rechercher les personnes enregistrées\nconst personnes = query(\n    select({ p: "Ref" },\n        composition(variable("p"), "Personne")\n    )\n)\nprint(personnes)`;
let editor, libraryEditor;
function layoutEditors() {
    requestAnimationFrame(() => { editor?.layout(); libraryEditor?.layout(); });
}
function toggleConsolePane(name) {
    const pane = $(name + 'Pane');
    pane.hidden = !pane.hidden;
    const button = $(name === 'editor' ? 'toggleEditor' : 'toggleOutput');
    button.setAttribute('aria-expanded', String(!pane.hidden));
    button.textContent = (pane.hidden ? 'Afficher' : 'Masquer') + (name === 'editor' ? ' l’éditeur' : ' la sortie');
    $('consolePanel').dataset[name + 'Hidden'] = String(pane.hidden);
    $('consoleEmpty').hidden = !($('editorPane').hidden && $('outputPane').hidden);
    layoutEditors();
}
$('toggleEditor').addEventListener('click', () => toggleConsolePane('editor'));
$('toggleOutput').addEventListener('click', () => toggleConsolePane('output'));
const consoleVisibilityObserver = new MutationObserver(() => {
    $('consoleVisibility').hidden = $('consolePanel').hidden;
});
consoleVisibilityObserver.observe($('consolePanel'), { attributes: true, attributeFilter: ['hidden'] });
const scriptModel = monaco.editor.createModel(sample, 'typescript', monaco.Uri.parse('file:///script.ts'));
let last = null, busy = false;
const headers = { 'Content-Type': 'application/json' };
const scriptManager = initScriptManager({ scriptModel, getEditor: () => editor, getBusy: () => busy,
    selectTab, layoutEditors, onMode: setReferenceWriteMode });
const updateScriptControls = () => scriptManager.updateControls();
const saveCurrentScript = () => scriptManager.save();
function el(tag, text, cls) { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n; }
function selectTab(name, focusTab = false) {
    for (const tab of ['script', 'library']) {
        const selected = tab === name;
        $(tab + 'Tab').setAttribute('aria-selected', String(selected));
        $(tab + 'Tab').tabIndex = selected ? 0 : -1;
        $(tab + 'Panel').hidden = !selected;
    }
    (name === 'script' ? editor : libraryEditor)?.layout();
    if (focusTab) $(name + 'Tab').focus();
}
for (const name of ['script', 'library']) {
    $(name + 'Tab').addEventListener('click', () => selectTab(name));
    $(name + 'Tab').addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        selectTab(event.key === 'Home' ? 'script' : event.key === 'End' ? 'library' : name === 'script' ? 'library' : 'script', true);
    });
}
async function initEditor() {
    try {
        const [source, declarations] = await Promise.all(['/editor/structure-langage-pour-ia.ts', '/editor/structure-langage.d.ts'].map(async path => {
            const response = await fetch(path);
            if (!response.ok) throw Error('Chargement de la librairie : HTTP ' + response.status);
            return response.text();
        }));
        typescript.typescriptDefaults.setCompilerOptions({
            target: typescript.ScriptTarget.ESNext, module: typescript.ModuleKind.CommonJS,
            moduleResolution: typescript.ModuleResolutionKind.NodeJs, strict: true,
            lib: ['lib.es2022.d.ts'], noEmit: true
        });
        typescript.typescriptDefaults.setDiagnosticsOptions({ noSemanticValidation: false, noSyntaxValidation: false });
        typescript.typescriptDefaults.addExtraLib(declarations, 'file:///lib/structure-langage.d.ts');
        // Le source consultable conserve son import Node ; seul son type est nécessaire ici.
        typescript.typescriptDefaults.addExtraLib('declare module "node:crypto" { export function randomUUID(): string; }', 'file:///lib/node-crypto.d.ts');
        typescript.typescriptDefaults.setEagerModelSync(true);
        const options = { theme: 'vs-dark', automaticLayout: true, minimap: { enabled: false },
            fontSize: 14, lineHeight: 22, scrollBeyondLastLine: false, tabSize: 4, padding: { top: 14 },
            quickSuggestions: { other: true, comments: false, strings: true },
            fixedOverflowWidgets: true };
        code.replaceChildren();
        editor = monaco.editor.create(code, { ...options, model: scriptModel, ariaLabel: 'Code TypeScript à exécuter' });
        editor.onDidType(text => {
            if (text !== '"' && text !== "'") return;
            const position = editor.getPosition();
            // Après l’ouverture d’une chaîne avec fermeture automatique, proposer ses valeurs.
            if (scriptModel.getLineContent(position.lineNumber)[position.column - 1] === text) {
                const version = scriptModel.getVersionId();
                // Laisser Monaco terminer le traitement de la frappe avant d’ouvrir la liste.
                setTimeout(() => {
                    const current = editor.getPosition();
                    if (scriptModel.getVersionId() === version && editor.hasTextFocus() &&
                        current.lineNumber === position.lineNumber && current.column === position.column) {
                        editor.trigger('semantic', 'editor.action.triggerSuggest', {});
                    }
                }, 50);
            }
        });
        editor.addAction({ id: 'semantic.execute', label: 'Exécuter le script',
            keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter], run });
        editor.addAction({ id: 'semantic.save', label: 'Enregistrer le script',
            keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS], run: saveCurrentScript });
        libraryEditor = monaco.editor.create($('libraryCode'), { ...options,
            model: monaco.editor.createModel(source, 'typescript', monaco.Uri.parse('file:///source/structure-langage-pour-ia.ts')),
            readOnly: true, domReadOnly: true, ariaLabel: 'Librairie structure-langage-pour-ia.ts en lecture seule' });
        $('run').disabled = false;
        $('editorStatus').textContent = 'TypeScript · autocomplétion et vérification des types · Ctrl + Espace pour les suggestions';
        updateScriptControls();
        await scriptManager.initialize();
    } catch (error) {
        $('status').textContent = 'Erreur';
        $('editorStatus').textContent = 'Impossible de charger l’éditeur : ' + error.message + '. Rechargez la page pour réessayer.';
        code.replaceChildren(el('p', 'Éditeur indisponible.', 'error editor-loading'));
    }
}
function object(v) { return v!==null && typeof v==='object' && !Array.isArray(v); }
function renderValue(parent, value) {
    // Les chaînes contenant du JSON sont également reconnues.
    value=parseConsoleValue(value);
    if(referenceId(value)!==null){appendConsoleValue(parent,value);return;}
    if(Array.isArray(value) && value.length===0) {parent.append(el('div','Aucun résultat','empty'));return;}
    let rows=null;
    if(Array.isArray(value) && value.every(v=>referenceId(v)!==null)) rows=value.map(ref=>({Référence:ref}));
    else if(Array.isArray(value) && value.every(object)) rows=value;
    else if(object(value)) rows=[value];
    else if(Array.isArray(value) && value.every(v=>v===null||typeof v!=='object')) rows=value.map(v=>({Valeur:v}));
    else if(Array.isArray(value) && value.every(Array.isArray) && value.every(v=>v.length===value[0].length)) rows=value.map(v=>Object.fromEntries(v.map((x,i)=>['Colonne '+(i+1),x])));
    if(rows) {
        const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
        if(keys.length) {
            const wrap=el('div',undefined,'table-wrap'), table=el('table'), head=el('thead'), tr=el('tr');
            keys.forEach(k=>{const th=el('th',k);th.scope='col';tr.append(th);}); head.append(tr);table.append(head);
            const body=el('tbody'); rows.forEach(row=>{const tr=el('tr');keys.forEach(k=>{const td=el('td');const v=parseConsoleValue(Object.hasOwn(row,k)?row[k]:undefined);if(v!==null&&typeof v==='object')appendConsoleValue(td,v);else td.textContent=v===undefined?(Object.hasOwn(row,k)?'undefined':'—'):String(v);tr.append(td);});body.append(tr);});table.append(body);wrap.append(table);parent.append(wrap);return;
        }
    }
    parent.append(el('pre',typeof value==='string'?value:JSON.stringify(value,null,2)??'undefined'));
}
function show(data) {
    resetReferenceActions();
    last=data;results.replaceChildren();$('raw').textContent=JSON.stringify(data,null,2);$('rawPanel').hidden=false;$('copy').disabled=false;
    if(!data.ok) {results.append(el('pre',data.error||'Erreur inconnue','error'));return;}
    const output=Array.isArray(data.output)?data.output:[];
    if(!output.length){results.append(el('p','Script exécuté sans appel à print().','empty'));return;}
    output.forEach((args,i)=>{const block=el('div',undefined,'result');block.append(el('h3','print() '+(i+1)));(Array.isArray(args)?args:[args]).forEach(v=>renderValue(block,v));results.append(block);});
}
async function run() {
    if(busy || scriptManager.isLoading() || !editor || $('editorPane').hidden || $('scriptPanel').hidden || $('consolePanel').hidden)return;
    await scriptManager.flush();
    if(busy || scriptManager.isLoading())return;
    if($('mode').value==='write'&&!confirm('Ce script peut modifier la mémoire SQLite. Confirmer l’exécution ?'))return;
    busy=true;updateScriptControls();$('run').disabled=true;$('status').textContent='Exécution…';$('meta').textContent='Script en cours…';results.replaceChildren();resetReferenceActions();$('rawPanel').hidden=true;$('copy').disabled=true;last=null;
    const start=performance.now();
    try {const response=await fetch('/api/execute',{method:'POST',headers,body:JSON.stringify({code:scriptModel.getValue(),mode:$('mode').value})});const data=await response.json();show(data);$('status').textContent=data.ok?'Terminé':'Erreur';$('meta').textContent=`HTTP ${response.status} · ${Math.round(performance.now()-start)} ms · ${data.ok?(data.output?.length??0)+' sortie(s)':'Échec'}`;}
    catch(e){show({ok:false,error:String(e)});$('status').textContent='Erreur';$('meta').textContent='Impossible de joindre le serveur ou réponse invalide.';}
    finally{busy=false;$('run').disabled=false;updateScriptControls();}
}
$('run').addEventListener('click',run);
$('resetDatabase').addEventListener('click', async () => {
    if (busy || scriptManager.isBusy()) return;
    if (!confirm('RAZ : vider la mémoire et l’historique de l’agent ? Les scripts enregistrés, leurs versions et le code de l’éditeur seront conservés. Cette action est irréversible.')) return;
    busy = true;
    $('run').disabled = true;
    updateScriptControls();
    $('status').textContent = 'Remise à zéro…';
    try {
        const response = await fetch('/api/database/reset', { method: 'POST', headers, body: JSON.stringify({ confirm: 'RAZ' }) });
        const data = await response.json();
        if (!response.ok || !data.ok) throw Error(data.error || 'HTTP ' + response.status);
        $('clear').click();
        $('status').textContent = 'Base remise à zéro';
        $('meta').textContent = 'Mémoire et historique de l’agent vidés. Les scripts enregistrés, leurs versions et le code courant sont conservés.';
        window.dispatchEvent(new Event('semantic:database-reset'));
        window.dispatchEvent(new Event('semantic:memory-changed'));
    } catch (error) { $('status').textContent = 'RAZ impossible'; $('meta').textContent = error.message; }
    finally { busy = false; $('run').disabled = !editor; updateScriptControls(); }
});
window.addEventListener('semantic:reference-status',event=>{$('meta').textContent=event.detail;});
$('clear').addEventListener('click',()=>{results.replaceChildren();resetReferenceActions();$('rawPanel').hidden=true;$('copy').disabled=true;last=null;$('meta').textContent='Résultats effacés.';});
$('copy').addEventListener('click',async()=>{if(last===null)return;try{await navigator.clipboard.writeText(JSON.stringify(last,null,2));$('status').textContent='JSON copié';}catch{$('rawPanel').open=true;$('status').textContent='Copie manuelle disponible';}});
document.addEventListener('keydown',e=>{
    if($('consolePanel').hidden)return;
    if(!(e.ctrlKey||e.metaKey))return;
    if(e.key==='Enter'){e.preventDefault();run();}
    if(e.key.toLowerCase()==='s'&&!$('editorPane').hidden&&!$('scriptPanel').hidden){e.preventDefault();saveCurrentScript();}
});
initReferenceActions();
initDatabaseBrowser(layoutEditors, initAgentHistory());
initEditor();
