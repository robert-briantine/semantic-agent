// Une projection lit le premier argument d’un fait, sans affirmer ce fait.
export function extractSubject(value: unknown): unknown {
    return Array.isArray(value) && value.length >= 3 && (value[0] === 'phrase' || value[0] === 'composition')
        ? value[1] : undefined;
}

// Résoudre les projections littérales pour contrôler les positions de compléments.
// Une variable non liée reste symbolique jusqu’à l’exécution d’une requête.
export function literalSubject(value: unknown): unknown {
    if (!Array.isArray(value) || value[0] !== 'subject' || value.length !== 2) return value;
    const target = literalSubject(value[1]);
    if (Array.isArray(target) && (target[0] === 'var' || target[0] === 'subject')) return value;
    return literalSubject(extractSubject(target));
}
