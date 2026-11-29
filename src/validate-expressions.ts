const booleanOperators = new Set(['not', 'and', 'or', '=>', 'switchCase', '=', 'contient', 'phrase', 'composition', 'all', 'exists']);

function visit(value: unknown, predicate: boolean, visited: WeakSet<object>): void {
    if (Array.isArray(value) && value.length >= 3 && (value[0] === 'est' || value[0] === 'fait')) {
        const replacement = value[0] === 'est' ? 'composition' : 'phrase';
        throw new Error(`Expression « ${value[0]} » remplacée : utilisez ${replacement}(...) ou ["${replacement}", ...].`);
    }
    if (predicate && typeof value !== 'boolean' && !(Array.isArray(value) && booleanOperators.has(value[0]))) {
        throw new Error('ExpressionBoolean attendue dans une condition logique. Utilisez eq(...) pour comparer une ExpressionValue, par exemple eq(subject(...), true).');
    }
    if (!Array.isArray(value) || visited.has(value)) return;
    visited.add(value);
    switch (value[0]) {
        case 'phrase': case 'composition':
            visit(value[1], false, visited);
            for (const child of value.slice(3)) visit(child, false, visited);
            break;
        case 'not': visit(value[1], true, visited); break;
        case 'and': case 'or':
            for (const child of value.slice(1)) visit(child, true, visited);
            break;
        case '=>':
            visit(value[1], true, visited); visit(value[2], true, visited);
            break;
        case 'switchCase':
            if (!Array.isArray(value[1])) throw new Error('Les cas de switchCase doivent être une liste de conditions et résultats booléens.');
            for (const branch of value[1]) {
                if (!Array.isArray(branch) || branch[0] !== '=>' || branch.length !== 3) throw new Error('Un cas de switchCase doit être une implication booléenne.');
                visit(branch[1], true, visited); visit(branch[2], true, visited);
            }
            visit(value[2], true, visited);
            break;
        case 'all': case 'exists': visit(value[2], true, visited); break;
        default:
            for (const child of value) visit(child, false, visited);
    }
}

/** Vérifier les conditions, y compris à l’intérieur des propositions mémorisées. */
export function validateExpressionUsage(value: unknown): void {
    visit(value, false, new WeakSet());
}

/** Une valeur n’est jamais convertie implicitement en condition. */
export function validateExpressionBoolean(value: unknown): void {
    visit(value, true, new WeakSet());
}
