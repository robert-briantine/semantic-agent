import { validateExpressionUsage } from './validate-expressions';
import { literalProjection } from './subject';
import { compositionNameVariables } from './composition-names';

const stringComplementError = 'Chaîne interdite comme complément : utilisez une Ref typée avec addMemoryComposition (par exemple objet, "Rapport").';

type Scope = Readonly<Record<string, string>>;
const variableType = (scope: Scope, name: string): string | undefined => Object.hasOwn(scope, name) ? scope[name] : undefined;
const isVariable = (value: unknown): value is ['var', string] =>
    Array.isArray(value) && value.length === 2 && value[0] === 'var' && typeof value[1] === 'string';

function validateValue(value: unknown, scope: Scope): void {
    const projected = literalProjection(value);
    if (typeof projected === 'string' || (isVariable(projected) && variableType(scope, projected[1]) === 'string')) {
        throw new Error(stringComplementError);
    }
    validateComplements(value, scope);
}

function validateComplement(value: unknown, scope: Scope): void {
    if (Array.isArray(value) && value.length === 2 && typeof value[0] === 'string' &&
        !['var', 'not', 'and', 'or', 'subject', 'verbe', 'complements'].includes(value[0])) {
        validateValue(value[1], scope);
    } else validateValue(value, scope);
}

// Valider les positions de compléments, en conservant les chaînes dans les compositions.
// Les deux moteurs partagent ce parcours, notamment pour les tuples bruts et les variables liées.
function validateComplements(value: unknown, scope: Scope = {}): void {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
        if (value[0] === 'fait' && value.length >= 3) {
            throw new Error('Expression « fait » remplacée : utilisez phrase(...) ou ["phrase", ...].');
        }
        if (value[0] === 'est' && value.length >= 3) {
            throw new Error('Expression « est » remplacée : utilisez composition(...) ou ["composition", ...].');
        }
        if (value[0] === 'subject' || value[0] === 'verbe' || value[0] === 'complements') {
            if (value.length !== 2) throw new Error(`${value[0]} attend exactement une expression.`);
            validateComplements(value[1], scope);
            return;
        }
        if (isVariable(value)) return;
        if ((value[0] === 'all' || value[0] === 'exists') && value.length === 3 &&
            value[1] && typeof value[1] === 'object' && !Array.isArray(value[1])) {
            validateComplements(value[2], { ...scope, ...value[1] });
        } else if (value[0] === 'phrase' && value.length >= 3) {
            validateComplements(value[1], scope);
            for (const complement of value.slice(3)) validateComplement(complement, scope);
        } else if (value[0] === 'composition' && value.length >= 3) {
            for (const variable of compositionNameVariables(value[2])) {
                const type = variableType(scope, variable[1]);
                if (type && type !== 'string') throw new Error(`Variable de nom de composition attendue de type string : ${variable[1]} (${type}).`);
            }
            validateComplements(value[1], scope);
            validateComplements(value[3], scope);
        } else if (value[0] === 'contient' && value.length === 3) {
            const variable = isVariable(value[1]) ? value[1][1] : undefined;
            const kind = variable === undefined ? undefined : variableType(scope, variable);
            if (Array.isArray(value[1]) && value[1][0] === 'complements') {
                validateComplements(value[1], scope);
                validateComplement(value[2], scope);
                return;
            }
            if (Array.isArray(value[1]) && value[1][0] === 'verbe') {
                validateComplements(value[1], scope);
                const searched = value[2];
                const searchedType = isVariable(searched) ? variableType(scope, searched[1]) : undefined;
                if (typeof searched !== 'string' && !(isVariable(searched) && (!searchedType || searchedType === 'string'))) {
                    throw new Error('Mot ou variable string attendu dans contient(verbe(...), mot).');
                }
                return;
            }
            const composition = (Array.isArray(value[1]) && value[1][0] === 'composition') || kind === 'Composition';
            if (composition) {
                validateComplements(value[1], scope);
                const searched = value[2];
                const searchedType = isVariable(searched) ? variableType(scope, searched[1]) : undefined;
                if (typeof searched !== 'string' && !(isVariable(searched) && (!searchedType || searchedType === 'string'))) {
                    throw new Error('Nom commun ou variable string attendu dans contient(composition, nom).');
                }
                return;
            }
            if (variable !== undefined && !kind) {
                // Le helper ne connaît pas encore le type de la variable : select/query le vérifiera.
                if (typeof value[2] !== 'string') validateComplement(value[2], scope);
                return;
            }
            if (kind && kind !== 'complements') throw new Error('contient attend une variable de type Composition ou complements.');
            if (!isVariable(value[1]) && Array.isArray(value[1])) {
                for (const complement of value[1]) validateComplement(complement, scope);
            }
            validateComplement(value[2], scope);
        } else for (const child of value) validateComplements(child, scope);
    } else if ('subject' in value && 'name' in value) {
        throw new Error('Phrase objet interdite : utilisez phrase(sujet, verbe, ...complements) ou le tuple ["phrase", ...].');
    } else if ('ref' in value && 'name' in value) {
        throw new Error('Composition objet interdite : utilisez composition(ref, nom, of?) ou le tuple ["composition", ...].');
    }
}

export function validateComplementUsage(value: unknown, scope: Scope = {}): void {
    validateExpressionUsage(value);
    validateComplements(value, scope);
}
