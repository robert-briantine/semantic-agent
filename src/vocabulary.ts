import type { DatabaseSync } from 'node:sqlite';
import french from './lexicon/french.json';
import links from './lexicon/prepositions.json';
import { isNameVariable } from './composition-names';

export const vocabularyTables = ['lexique'] as const;
export type WordKind = 'verbe' | 'nom' | 'adjectif' | 'preposition';
export type WordLookup = (kind: WordKind, word: string) => boolean;
export const normalizeWord = (word: string) => word.normalize('NFC').trim().toLocaleLowerCase('fr').replaceAll('’', "'");
const lists = {
    verbe: new Set(french.verbes.map(normalizeWord)),
    nom: new Set(french.nomsCommuns.map(normalizeWord)),
    adjectif: new Set(french.adjectifs.map(normalizeWord)),
    preposition: new Set([...links.prepositions, ...links.conjonctions].map(normalizeWord))
};
export const bundledWordLookup: WordLookup = (kind, word) => lists[kind].has(normalizeWord(word));

// Chargement local, transactionnel et versionné ; le lexique survit à la RAZ.
export function initializeVocabulary(db: DatabaseSync): WordLookup {
    const groups = [
        { source: french.version, words: french.verbes, nature: 'verbe' },
        { source: french.version, words: french.nomsCommuns, nature: 'nom' },
        { source: french.version, words: french.adjectifs, nature: 'adjectif' },
        { source: links.version, words: links.prepositions, nature: 'préposition' },
        { source: links.version, words: links.conjonctions, nature: 'conjonction' }
    ];
    db.exec('BEGIN IMMEDIATE');
    try {
        // Un même mot peut être un nom et un verbe : son identité inclut la nature.
        db.exec(`CREATE TABLE IF NOT EXISTS lexique (
            mot TEXT NOT NULL, source TEXT NOT NULL, nature TEXT NOT NULL,
            PRIMARY KEY(mot,nature)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS lexique_nature_source ON lexique(nature,source);`);
        for (const table of ['lexique_verbes', 'lexique_noms_communs', 'lexique_prepositions']) {
            if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)) continue;
            // Préserver les ajouts manuels et la provenance, y compris les homographes.
            // En cas de coexistence, une entrée déjà présente dans lexique garde sa source.
            db.exec(`INSERT INTO lexique(mot,source,nature) SELECT mot,source,nature FROM ${table} WHERE true
                ON CONFLICT(mot,nature) DO NOTHING;
                DROP TABLE ${table};`);
        }
        const versionLoaded = db.prepare('SELECT 1 FROM lexique WHERE source=? AND nature=? LIMIT 1');
        const insert = db.prepare('INSERT INTO lexique(mot,source,nature) VALUES (?,?,?) ON CONFLICT(mot,nature) DO NOTHING');
        for (const group of groups) {
            if (versionLoaded.get(group.source, group.nature)) continue;
            for (const word of group.words) insert.run(normalizeWord(word), group.source, group.nature);
        }
        db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    const statements = {
        verbe: db.prepare("SELECT 1 FROM lexique WHERE mot=? AND nature='verbe'"),
        nom: db.prepare("SELECT 1 FROM lexique WHERE mot=? AND nature='nom'"),
        adjectif: db.prepare("SELECT 1 FROM lexique WHERE mot=? AND nature='adjectif'"),
        preposition: db.prepare("SELECT 1 FROM lexique WHERE mot=? AND nature IN ('préposition','conjonction')")
    };
    return (kind, word) => !!statements[kind].get(normalizeWord(word));
}

function checkWord(kind: WordKind, word: unknown, known: WordLookup): void {
    const valid = typeof word === 'string' && word.length > 0 && known(kind, word);
    if (valid) return;
    const message = kind === 'verbe' ? 'Verbe ou forme conjuguée inconnue' :
        kind === 'nom' ? 'Nom commun inconnu ou non singulier' :
        kind === 'adjectif' ? 'Adjectif inconnu' : 'Préposition ou locution inconnue';
    const nature = kind === 'preposition' ? "'préposition' ou 'conjonction'" : `'${kind}'`;
    throw new Error(`${message} : « ${String(word)} ». Consultez lexique (nature ${nature}).`);
}

// Un nom simple peut aussi exprimer une propriété adjectivale ; une liste reste un nom composé.
function checkCompositionWord(word: unknown, known: WordLookup): void {
    if (typeof word === 'string' && word.length > 0 && (known('nom', word) || known('adjectif', word))) return;
    throw new Error(`Nom commun inconnu ou non singulier, ou adjectif inconnu : « ${String(word)} ». Consultez lexique (nature 'nom' ou 'adjectif').`);
}

function checkName(kind: 'verbe' | 'nom', value: unknown, known: WordLookup): void {
    if (kind === 'nom') {
        if (Array.isArray(value)) {
            if (!value.length) throw new Error('Nom composé invalide : la liste de noms communs ne peut pas être vide.');
            for (const word of value) if (!isNameVariable(word)) checkWord('nom', word, known);
        } else checkCompositionWord(value, known);
        return;
    }
    if (Array.isArray(value)) {
        if (value.some(word => typeof word !== 'string')) throw new Error('Liste verbale invalide : seuls les verbes et un qualificatif final textuel sont autorisés.');
        // Le dernier mot peut être un verbe ou un qualificatif libre. Le type Verbe[] autorise [].
        for (const word of value.slice(0, -1)) checkWord('verbe', word, known);
    } else checkWord(kind, value, known);
}

function complement(value: unknown, known: WordLookup): void {
    if (Array.isArray(value) && value.length === 2 && value[0] === 'var' && typeof value[1] === 'string') return;
    if (Array.isArray(value) && value.length === 2 && typeof value[0] === 'string' &&
        !['not', 'and', 'or', 'subject', 'verbe', 'complements'].includes(value[0])) {
        checkWord('preposition', value[0], known);
        validateVocabulary(value[1], known);
    } else validateVocabulary(value, known);
}

// Ne contrôler que les mots grammaticaux, jamais les noms propres, textes et valeurs des faits.
export function validateVocabulary(value: unknown, known: WordLookup = bundledWordLookup): void {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
        if (value[0] === 'var' && value.length === 2) return;
        if (value[0] === 'phrase' && value.length >= 3) {
            checkName('verbe', value[2], known);
            validateVocabulary(value[1], known);
            for (const child of value.slice(3)) complement(child, known);
        } else if (value[0] === 'composition' && value.length >= 3) {
            checkName('nom', value[2], known);
            validateVocabulary(value[1], known); validateVocabulary(value[3], known);
        } else if (value[0] === 'contient' && value.length === 3) {
            const target = value[1];
            if (Array.isArray(target) && target[0] === 'complements') {
                validateVocabulary(target, known);
                complement(value[2], known);
                return;
            }
            if (Array.isArray(target) && target[0] === 'verbe') {
                validateVocabulary(target, known);
                // Le prédicat projeté peut aussi contenir un qualificatif final libre.
                return;
            }
            if (Array.isArray(target) && target[0] === 'composition') {
                validateVocabulary(target, known);
                if (!(Array.isArray(value[2]) && value[2][0] === 'var')) checkCompositionWord(value[2], known);
                return;
            }
            if (Array.isArray(target) && target[0] === 'var' && typeof value[2] === 'string') {
                checkCompositionWord(value[2], known);
                return;
            }
            if (Array.isArray(value[1]) && value[1][0] !== 'var') {
                for (const child of value[1]) complement(child, known);
            }
            complement(value[2], known);
        } else if ((value[0] === 'all' || value[0] === 'exists') && value.length === 3 &&
            value[1] && typeof value[1] === 'object' && !Array.isArray(value[1])) {
            validateVocabulary(value[2], known);
        } else for (const child of value) validateVocabulary(child, known);
    } else if ('subject' in value && 'name' in value) {
        checkName('verbe', value.name, known);
        validateVocabulary(value.subject, known);
        if ('complements' in value && Array.isArray(value.complements)) {
            for (const child of value.complements) complement(child, known);
        }
    } else if ('ref' in value && 'name' in value) {
        checkName('nom', value.name, known);
        validateVocabulary(value.ref, known);
        if ('of' in value) validateVocabulary(value.of, known);
    }
}
