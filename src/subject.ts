// Une projection lit le premier argument d’un fait, sans affirmer ce fait.
export function extractSubject(value: unknown): unknown {
    return Array.isArray(value) && value.length >= 3 && (value[0] === 'phrase' || value[0] === 'composition')
        ? value[1] : undefined;
}

export function extractVerbe(value: unknown): unknown {
    return Array.isArray(value) && value.length >= 3 && value[0] === 'phrase' ? value[2] : undefined;
}

export function extractComplements(value: unknown): unknown {
    return Array.isArray(value) && value.length >= 3 && value[0] === 'phrase' ? value.slice(3) : undefined;
}

// Résoudre les projections littérales pour contrôler les positions de compléments.
// Une variable non liée reste symbolique jusqu’à l’exécution d’une requête.
export function literalProjection(value: unknown): unknown {
    if (!Array.isArray(value) || !['subject', 'verbe', 'complements'].includes(value[0]) || value.length !== 2) return value;
    const target = literalProjection(value[1]);
    if (Array.isArray(target) && ['var', 'subject', 'verbe', 'complements'].includes(target[0])) return value;
    if (value[0] === 'complements') return extractComplements(target);
    return value[0] === 'verbe' ? extractVerbe(target) : literalProjection(extractSubject(target));
}
