export function isNameVariable(value: unknown): value is ['var', string] {
    return Array.isArray(value) && value.length === 2 && value[0] === 'var' && typeof value[1] === 'string';
}

// Examiner les composants individuellement : ["var", "course"] reste une liste de deux noms.
export function compositionNameVariables(name: unknown): ['var', string][] {
    return Array.isArray(name) ? name.filter(isNameVariable) : [];
}

export function compositionNameWords(name: unknown): string[] {
    return typeof name === 'string' ? [name] : Array.isArray(name) ? name.filter(word => typeof word === 'string') : [];
}

export function resolveCompositionName(name: unknown, resolve: (variable: ['var', string]) => unknown): unknown {
    return Array.isArray(name) ? name.map(word => isNameVariable(word) ? resolve(word) : word) : name;
}

// Variables libres qui ont besoin du domaine des noms, en respectant les quantificateurs.
export function usedCompositionNameVariables(value: unknown, bound: ReadonlySet<string> = new Set(), used = new Set<string>()): Set<string> {
    if (!Array.isArray(value)) return used;
    const visit = (child: unknown, scope = bound) => usedCompositionNameVariables(child, scope, used);
    if ((value[0] === 'all' || value[0] === 'exists') && value.length === 3 && value[1] && typeof value[1] === 'object' && !Array.isArray(value[1])) {
        visit(value[2], new Set([...bound, ...Object.keys(value[1])]));
    } else if ((value[0] === 'composition' || value[0] === 'phrase') && value.length >= 3) {
        if (value[0] === 'composition') for (const variable of compositionNameVariables(value[2])) if (!bound.has(variable[1])) used.add(variable[1]);
        visit(value[1]); for (const child of value.slice(3)) visit(child);
    } else for (const child of value) visit(child);
    return used;
}
