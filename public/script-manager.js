const headers = { 'Content-Type': 'application/json' };
const backupKey = 'semantic-agent:script-draft:v1';
const pickState = ({ name, code, mode }) => ({ name, code, mode });
const same = (a, b) => a.name === b.name && a.code === b.code && a.mode === b.mode;
function draftId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    const hex = [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function initScriptManager({ scriptModel, getEditor, getBusy, selectTab, layoutEditors, onMode }) {
    const $ = id => document.getElementById(id);
    const status = message => { if ($('scriptStatus').textContent !== message) $('scriptStatus').textContent = message; };
    let activeId = null, activeType = 'utilisateur', activeDraft = draftId(), baseUpdatedAt;
    let saved = { name: '', code: scriptModel.getValue(), mode: 'read' }, pending = null;
    let list = [], operationBusy = false, listBusy = false, listRequest = 0, replacing = false;
    let savePromise = null, timer, blocked = false, backupAvailable = true, initialized = false;
    let catalogType = 'utilisateur', historyOffset = 0, historyMore = false, historyBusy = false, historyRequest = 0, selectedVersion = null;
    const catalogs = [
        { type: 'utilisateur', tab: 'userScriptsTab', panel: 'userScriptsPanel', select: 'savedScripts', open: 'openScript', refresh: 'refreshScripts' },
        { type: 'exemple', tab: 'exampleScriptsTab', panel: 'exampleScriptsPanel', select: 'savedExamples', open: 'openExample', refresh: 'refreshExamples' }
    ];
    const state = () => ({ name: $('scriptName').value.trim(), code: scriptModel.getValue(), mode: $('mode').value });
    const dirty = () => !same(state(), saved);
    const isBusy = () => operationBusy || !!savePromise;
    const request = async (path, options = {}) => {
        const response = await fetch(path, { ...options, headers });
        const data = await response.json();
        if (!response.ok) throw Object.assign(Error(data.error || 'HTTP ' + response.status), { status: response.status });
        return data;
    };
    const scriptUrl = id => '/api/scripts/' + encodeURIComponent(id);
    function persist() {
        if (!initialized || activeType !== 'utilisateur') return;
        try {
            localStorage.setItem(backupKey, JSON.stringify({ version: 1, id: activeId, draftId: activeDraft,
                baseUpdatedAt, saved, state: state(), pending, dirty: dirty() }));
            backupAvailable = true;
        } catch { backupAvailable = false; }
    }
    function controls() {
        onMode($('mode').value === 'write');
        const unavailable = !getEditor() || !initialized || isBusy() || getBusy();
        $('resetDatabase').disabled = getBusy() || isBusy();
        $('run').disabled = !getEditor() || !initialized || operationBusy || getBusy();
        $('saveScript').disabled = unavailable || activeType === 'exemple';
        $('saveScript').title = activeType === 'exemple' ? 'Clonez cet exemple pour le modifier.' : 'Enregistrer maintenant · Ctrl / ⌘ + S';
        for (const name of ['cloneScript', 'newScript']) $(name).disabled = unavailable;
        $('scriptName').readOnly = activeType === 'exemple' || operationBusy;
        getEditor()?.updateOptions({ readOnly: activeType === 'exemple' || operationBusy, domReadOnly: activeType === 'exemple' || operationBusy });
        for (const catalog of catalogs) {
            $(catalog.tab).disabled = unavailable;
            $(catalog.select).disabled = unavailable || !list.some(script => script.type === catalog.type);
            $(catalog.open).disabled = unavailable || !$(catalog.select).value;
            $(catalog.refresh).disabled = unavailable || listBusy;
        }
        $('deleteScript').disabled = unavailable || !list.some(script => script.id === $('savedScripts').value && script.type === 'utilisateur');
        const historyUnavailable = unavailable || historyBusy || activeType !== 'utilisateur' || !activeId;
        $('scriptHistoryRefresh').disabled = historyUnavailable;
        $('scriptHistoryVersions').disabled = historyUnavailable;
        $('scriptHistoryRestore').disabled = historyUnavailable || !selectedVersion;
        $('scriptHistoryClear').disabled = historyUnavailable;
        $('scriptHistoryClearAll').disabled = unavailable || historyBusy || !list.some(script => script.type === 'utilisateur');
        $('scriptHistoryPrevious').disabled = historyUnavailable || !historyOffset;
        $('scriptHistoryNext').disabled = historyUnavailable || !historyMore;
    }
    function schedule(delay = 800) {
        clearTimeout(timer);
        if (!initialized || blocked || activeType !== 'utilisateur' || !dirty()) return;
        timer = setTimeout(() => {
            if (getBusy() || operationBusy) { schedule(); return; }
            void saveOnce(true);
        }, delay);
    }
    function changed() {
        if (replacing) return;
        blocked = false;
        persist(); controls();
        status(activeType === 'exemple' ? 'Exemple : cliquez sur « Cloner » pour créer une copie modifiable.' :
            dirty() ? 'Enregistrement automatique en attente…' : activeId ? 'Toutes les modifications sont enregistrées.' : 'Enregistrement automatique après votre première modification.');
        schedule();
    }
    function selectCatalog(type, focus = false) {
        catalogType = type;
        for (const catalog of catalogs) {
            const selected = catalog.type === type;
            $(catalog.tab).setAttribute('aria-selected', String(selected));
            $(catalog.tab).tabIndex = selected ? 0 : -1;
            $(catalog.panel).hidden = !selected;
            if (selected && focus) $(catalog.tab).focus();
        }
        layoutEditors();
    }
    function renderList(selected = activeId) {
        for (const catalog of catalogs) {
            const select = $(catalog.select), previous = select.value;
            const scripts = list.filter(script => script.type === catalog.type).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
            select.replaceChildren(new Option(scripts.length ? `Choisir un ${catalog.type === 'exemple' ? 'exemple' : 'script utilisateur'}…` : `Aucun ${catalog.type === 'exemple' ? 'exemple' : 'script utilisateur'}`, ''));
            for (const script of scripts) select.add(new Option(script.name + (script.mode === 'write' ? ' · Écriture' : ''), script.id));
            select.value = scripts.some(script => script.id === selected) ? selected : scripts.some(script => script.id === previous) ? previous : '';
        }
        controls();
    }
    function resetHistory() {
        ++historyRequest; historyBusy = false; historyOffset = 0; historyMore = false; selectedVersion = null;
        $('scriptHistoryVersions').replaceChildren(new Option('Aucune version sélectionnée', ''));
        $('scriptHistoryPreview').textContent = '';
        $('scriptHistoryPreview').hidden = true;
        $('scriptHistoryStatus').textContent = activeType === 'exemple' ? 'Les exemples ne sont pas historisés.' : !activeId ? 'Le script sera historisé dès son premier enregistrement.' : 'Ouvrez l’historique pour consulter les versions.';
        controls();
    }
    function replace(script) {
        clearTimeout(timer); replacing = true;
        activeId = script.id || null; activeType = script.type || 'utilisateur'; activeDraft = script.id || draftId();
        baseUpdatedAt = script.updatedAt; pending = null; blocked = false;
        scriptModel.setValue(script.code); $('scriptName').value = script.name || ''; $('mode').value = script.mode || 'read';
        saved = state(); replacing = false;
        selectTab('script'); selectCatalog(activeType); resetHistory(); persist(); controls();
        if ($('scriptHistoryPanel').open) void refreshHistory();
        getEditor()?.focus();
    }
    async function refresh() {
        const token = ++listRequest; listBusy = true; controls();
        try { const data = await request('/api/scripts'); if (token === listRequest) { list = data; renderList(); } }
        catch (error) { if (token === listRequest) status(error.message); }
        finally { if (token === listRequest) { listBusy = false; controls(); } }
    }
    async function saveOnce(automatic = false) {
        if (savePromise) return savePromise;
        if (!getEditor() || operationBusy || getBusy() || activeType !== 'utilisateur') return false;
        if (automatic && !dirty()) return true;
        clearTimeout(timer);
        const input = state(), id = activeId || activeDraft;
        pending = input; persist(); ++listRequest; listBusy = false;
        status('Enregistrement…');
        savePromise = (async () => {
            try {
                const script = await request('/api/scripts/autosave', { method: 'POST', body: JSON.stringify({
                    ...input, id, createIfMissing: !activeId, baseUpdatedAt
                }) });
                activeId = script.id; baseUpdatedAt = script.updatedAt; saved = pickState(script);
                if (!input.name && !state().name) $('scriptName').value = script.name;
                list = list.filter(item => item.id !== script.id); list.push(script); renderList(script.id);
                blocked = false; pending = null;
                status(dirty() ? 'Script enregistré. Enregistrement des modifications suivantes…' : `Script « ${script.name} » enregistré sur le serveur.`);
                if ($('scriptHistoryPanel').open) void refreshHistory();
                return true;
            } catch (error) {
                blocked = error.status !== 429;
                status(error.message + (backupAvailable ? ' Le brouillon est conservé dans ce navigateur.' : ''));
                return false;
            }
        })();
        controls();
        try { return await savePromise; }
        finally { savePromise = null; persist(); controls(); schedule(1200); }
    }
    async function flush() {
        clearTimeout(timer);
        if (savePromise && !await savePromise) return false;
        while (activeType === 'utilisateur' && dirty()) if (!await saveOnce(true)) return false;
        return true;
    }
    async function canReplace() {
        await flush();
        return !dirty() || confirm('Le script n’a pas pu être enregistré. Abandonner les modifications du brouillon ?');
    }
    async function open(type = catalogType) {
        const id = $(catalogs.find(catalog => catalog.type === type).select).value;
        if (!id || isBusy() || !await canReplace()) return;
        const before = state(); operationBusy = true; controls(); status('Chargement du script…');
        try {
            const script = await request(scriptUrl(id));
            if (!same(before, state())) { status('Chargement annulé : les modifications récentes sont conservées.'); return; }
            replace(script); renderList(script.id);
            status(script.type === 'exemple' ? 'Exemple chargé. Cliquez sur « Cloner » pour créer une copie modifiable.' : `Script « ${script.name} » chargé. Enregistrement automatique actif.`);
        } catch (error) { status(error.message); }
        finally { operationBusy = false; controls(); schedule(); }
    }
    async function clone() {
        if (!getEditor() || isBusy() || getBusy()) return;
        clearTimeout(timer); const before = state(); operationBusy = true; controls();
        try {
            const script = await request('/api/scripts/clone', { method: 'POST', body: JSON.stringify({ ...before, name: before.name || 'Script' }) });
            list.push(script);
            if (same(before, state())) { replace(script); renderList(script.id); status(`Copie « ${script.name} » enregistrée et chargée dans l’éditeur.`); }
            else { renderList(); status('Copie enregistrée. Les modifications récentes restent dans le script courant.'); }
        } catch (error) { status(error.message); }
        finally { operationBusy = false; controls(); schedule(); }
    }
    async function remove() {
        const selected = list.find(script => script.id === $('savedScripts').value && script.type === 'utilisateur');
        if (!selected || isBusy() || getBusy() || !confirm(`Supprimer le script « ${selected.name} » et toutes ses versions ?`)) return;
        clearTimeout(timer); operationBusy = true; controls();
        try {
            await request(scriptUrl(selected.id), { method: 'DELETE' });
            list = list.filter(script => script.id !== selected.id);
            if (activeId === selected.id) replace({ code: '' });
            renderList(); status(`Script « ${selected.name} » supprimé.`);
        } catch (error) { status(error.message); }
        finally { operationBusy = false; controls(); schedule(); }
    }
    async function refreshHistory() {
        if (activeType !== 'utilisateur' || !activeId) { resetHistory(); return; }
        const token = ++historyRequest, id = activeId; historyBusy = true; controls();
        try {
            const data = await request(scriptUrl(id) + `/history?limit=30&offset=${historyOffset}`);
            if (token !== historyRequest || id !== activeId) return;
            historyMore = data.hasMore; selectedVersion = null;
            $('scriptHistoryVersions').replaceChildren(new Option(data.versions.length ? 'Choisir une version…' : 'Aucune version', ''));
            for (const version of data.versions) $('scriptHistoryVersions').add(new Option(`${new Date(version.createdAt).toLocaleString('fr-FR')} · ${version.name} · ${version.mode === 'write' ? 'Écriture' : 'Lecture'}`, version.id));
            $('scriptHistoryPreview').hidden = true;
            $('scriptHistoryStatus').textContent = `${data.versions.length} version(s) affichée(s) · les scripts courants restent conservés si l’historique est effacé.`;
        } catch (error) { if (token === historyRequest) $('scriptHistoryStatus').textContent = error.message; }
        finally { if (token === historyRequest) { historyBusy = false; controls(); } }
    }
    async function previewVersion() {
        const version = $('scriptHistoryVersions').value, id = activeId, token = ++historyRequest;
        selectedVersion = null; controls();
        if (!version) { $('scriptHistoryPreview').hidden = true; return; }
        historyBusy = true; controls();
        try {
            const snapshot = await request(scriptUrl(id) + '/history/' + version);
            if (token !== historyRequest || id !== activeId) return;
            selectedVersion = snapshot; $('scriptHistoryPreview').textContent = snapshot.code; $('scriptHistoryPreview').hidden = false;
            $('scriptHistoryStatus').textContent = `${snapshot.name} · ${new Date(snapshot.createdAt).toLocaleString('fr-FR')} · ${snapshot.mode}`;
        } catch (error) { if (token === historyRequest) $('scriptHistoryStatus').textContent = error.message; }
        finally { if (token === historyRequest) { historyBusy = false; controls(); } }
    }
    async function restoreVersion() {
        const version = selectedVersion;
        if (!version || isBusy() || getBusy() || !await flush()) return;
        if (!confirm('Restaurer cette version ? Le script courant restera dans l’historique. Aucune exécution ne sera lancée.')) return;
        operationBusy = true; controls();
        try {
            const script = await request(scriptUrl(activeId) + `/history/${version.id}/restore`, { method: 'POST', body: JSON.stringify({ baseUpdatedAt }) });
            list = list.filter(item => item.id !== script.id); list.push(script); replace(script); renderList(script.id);
            status(`Version restaurée dans « ${script.name} ». Le script n’a pas été exécuté.`);
        } catch (error) { status(error.message); }
        finally { operationBusy = false; controls(); schedule(); }
    }
    async function clearHistory(all = false) {
        if (isBusy() || getBusy() || (!all && !activeId)) return;
        await flush();
        if (!confirm(all ? 'Effacer définitivement l’historique de tous les scripts utilisateur ? Les scripts courants seront conservés.' : 'Effacer définitivement l’historique de ce script ? Le script courant sera conservé.')) return;
        operationBusy = true; controls();
        try {
            const data = await request(all ? '/api/scripts/history' : scriptUrl(activeId) + '/history', { method: 'DELETE' });
            resetHistory(); await refreshHistory(); $('scriptHistoryStatus').textContent = `${data.deleted} version(s) effacée(s). Scripts conservés.`;
        } catch (error) { $('scriptHistoryStatus').textContent = error.message; }
        finally { operationBusy = false; controls(); schedule(); }
    }
    async function initialize() {
        let backup;
        try { backup = JSON.parse(localStorage.getItem(backupKey)); } catch {}
        operationBusy = true;
        try {
            if (backup?.version === 1 && typeof backup.state?.code === 'string' && typeof backup.state.name === 'string' && ['read', 'write'].includes(backup.state.mode)) {
                let remote;
                try { if (backup.id || backup.draftId) remote = await request(scriptUrl(backup.id || backup.draftId)); }
                catch (error) { if (error.status !== 404) status(error.message); }
                if (remote) {
                    replace(remote);
                    if (backup.dirty && remote.type === 'utilisateur') {
                        const baseline = backup.pending || backup.saved;
                        const matchesPending = baseline && remote.code === baseline.code && remote.mode === baseline.mode && (!baseline.name || remote.name === baseline.name);
                        const safe = remote.updatedAt === backup.baseUpdatedAt || matchesPending;
                        replacing = true; scriptModel.setValue(backup.state.code); $('mode').value = backup.state.mode;
                        $('scriptName').value = backup.state.name || remote.name; replacing = false;
                        baseUpdatedAt = safe ? remote.updatedAt : backup.baseUpdatedAt; blocked = !safe;
                        status(safe ? 'Brouillon récupéré. Enregistrement automatique en cours…' : 'Le script a été modifié ailleurs. Votre brouillon est conservé ; clonez-le ou rechargez le script.');
                    }
                } else if (backup.dirty) {
                    replace({ ...backup.state });
                    activeId = backup.id || null; activeDraft = backup.draftId || draftId(); baseUpdatedAt = backup.baseUpdatedAt;
                    saved = backup.saved || { name: '', code: '', mode: 'read' };
                    status('Brouillon récupéré dans ce navigateur.');
                }
            }
        } finally {
            initialized = true; operationBusy = false;
            persist(); await refresh(); controls(); schedule();
        }
    }

    scriptModel.onDidChangeContent(changed);
    $('scriptName').addEventListener('input', changed); $('mode').addEventListener('change', changed);
    $('saveScript').addEventListener('click', () => { blocked = false; void saveOnce(); });
    $('cloneScript').addEventListener('click', clone); $('deleteScript').addEventListener('click', remove);
    $('openScript').addEventListener('click', () => open('utilisateur')); $('openExample').addEventListener('click', () => open('exemple'));
    for (const catalog of catalogs) {
        $(catalog.select).addEventListener('change', controls); $(catalog.refresh).addEventListener('click', refresh);
        $(catalog.tab).addEventListener('click', () => selectCatalog(catalog.type));
        $(catalog.tab).addEventListener('keydown', event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault(); selectCatalog(event.key === 'Home' ? 'utilisateur' : event.key === 'End' ? 'exemple' : catalog.type === 'utilisateur' ? 'exemple' : 'utilisateur', true);
        });
    }
    $('newScript').addEventListener('click', async () => {
        if (isBusy() || getBusy() || !await canReplace()) return;
        replace({ code: '' }); $('savedScripts').value = ''; changed(); $('scriptName').focus();
    });
    $('scriptHistoryPanel').addEventListener('toggle', () => { if ($('scriptHistoryPanel').open) void refreshHistory(); layoutEditors(); });
    $('scriptHistoryRefresh').addEventListener('click', refreshHistory);
    $('scriptHistoryVersions').addEventListener('change', previewVersion);
    $('scriptHistoryRestore').addEventListener('click', restoreVersion);
    $('scriptHistoryClear').addEventListener('click', () => clearHistory());
    $('scriptHistoryClearAll').addEventListener('click', () => clearHistory(true));
    $('scriptHistoryPrevious').addEventListener('click', () => { historyOffset = Math.max(0, historyOffset - 30); void refreshHistory(); });
    $('scriptHistoryNext').addEventListener('click', () => { historyOffset += 30; void refreshHistory(); });
    window.addEventListener('beforeunload', event => { persist(); if (dirty() && !backupAvailable) { event.preventDefault(); event.returnValue = ''; } });
    window.addEventListener('pagehide', persist);
    window.addEventListener('online', () => { blocked = false; schedule(0); });
    document.addEventListener('visibilitychange', () => { persist(); if (document.hidden) schedule(0); });
    return { initialize, updateControls: controls, isBusy, isLoading: () => operationBusy, flush, save: () => { blocked = false; return saveOnce(); } };
}
