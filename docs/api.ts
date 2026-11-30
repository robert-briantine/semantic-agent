import { validateExpressionBoolean } from '../src/validate-expressions';
import { validateComplementUsage } from '../src/validate-complements';
import { normalizeFactTuples } from '../src/phrase-storage';
import { randomUUID } from "node:crypto";

declare const refBrand: unique symbol;

export class Ref {
    declare protected readonly [refBrand]?: void;
    constructor(public readonly id: string = randomUUID()) {}
}

/**
 * Verbe français, avec ses formes conjuguées.
 * Représente une action, un état, un processus ou une relation.
 * Dans une phrase, privilégier une forme conjuguée adaptée au sujet et au texte.
 * Éviter de remplacer systématiquement le verbe par son infinitif.
 * Exemples : mange, travaille, possède, pense, devient.
 */
export type Verbe = string;

/**
 * Nom commun français au singulier.
 * Représente une entité, une catégorie, une propriété
 * ou un concept abstrait.
 * Ne pas inclure de déterminant.
 * Exemples : personne, voiture, âge, couleur, entreprise.
 */
export type NomCommun = string;

/**
 * Adjectif ou adverbe français.
 * Qualifie un nom commun ou précise le sens d'un verbe.
 * Utiliser le masculin singulier pour les adjectifs.
 * Exemples : grand, rouge, intelligent, rapidement.
 */
export type Qualificatif = string;

/**
 * Préposition ou locution prépositive française.
 * Définit la relation entre une action et son complément.
 * Ne pas inclure de déterminant ni de forme contractée.
 * Exemples : à, de, avec, pour, depuis, à cause de.
 */
export type Preposition = string;
export type VariableTypes = {
    Ref: Ref;
    Phrase: Phrase;
    Composition: Composition;
    string: string;
    number: number;
    boolean: boolean;
    complements: Complements;
};
export type Variables = Record<string, keyof VariableTypes>;
export type Variable<T extends Variables> = ["var", keyof T & string];

/** Variable réservée aux composants textuels d’un nom de composition. */
export type StringVariable<T extends Variables> = Variable<{
    [K in keyof T as T[K] extends "string" ? K : never]: T[K]
}>;

export type Element<T extends Variables = {}> =
    | Ref | Expression<T> | Variable<T> | string | number | boolean;

// Une chaîne décrit une propriété via Composition, jamais un complément de phrase.
export type ComplementElement<T extends Variables = {}> =
    Ref | Expression<T> | Variable<T> | number | boolean;
// Complément direct : élément seul. Complément introduit : [mot de liaison, élément].
export type Complement<T extends Variables = {}> = [Preposition, ComplementElement<T>] | ComplementElement<T>;
export type Complements<T extends Variables = {}> = Complement<T>[];

/** Phrase : verbe seul ou liste ordonnée de verbes, avec un qualificatif final facultatif. */
export type Phrase<T extends Variables = {}> = [
    "phrase", Element<T> | undefined, Verbe | [...Verbe[], Qualificatif] | Verbe[], ...Complement<T>[]
];

/** Composition : nom commun, liste de noms communs ou adjectif seul pour une propriété. */
export type Composition<T extends Variables = {}> = [
    "composition", Element<T> | string | number, NomCommun | (NomCommun | StringVariable<T>)[], Element<T>?
];

/** Projection du premier élément d’une phrase ou d’une composition. */
export type Subject<T extends Variables = {}> = ["subject", Expression<T> | Variable<T>];

/** Projection du prédicat verbal complet d’une phrase. */
export type VerbeExpression<T extends Variables = {}> = ["verbe", Expression<T> | Variable<T>];

/** Projection de la liste ordonnée des compléments d’une phrase. */
export type ComplementsExpression<T extends Variables = {}> = ["complements", Expression<T> | Variable<T>];

export type Q<T extends Variables, Parent extends Variables = {}> = [
    "all" | "exists", T, ExpressionBoolean<Omit<Parent, keyof T> & T>
];

/** Conditions et opérations logiques : leur résultat est booléen. */
export type ExpressionBoolean<T extends Variables = {}> =
    | boolean
    | ["not", ExpressionBoolean<T>]
    | ["and", ...ExpressionBoolean<T>[]]
    | ["or", ...ExpressionBoolean<T>[]]
    | ["=>", ExpressionBoolean<T>, ExpressionBoolean<T>]
    | ["switchCase", ["=>", ExpressionBoolean<T>, ExpressionBoolean<T>][], ExpressionBoolean<T>]
    | ["=", Element<T>, Element<T>]
    | ["contient", Complements<T> | ComplementsExpression<T>, Complement<T>]
    | ["contient", Composition<T>, NomCommun | Variable<T>]
    | ["contient", VerbeExpression<T>, Verbe | Qualificatif | Variable<T>]
    | ["contient", Variable<T>, Complement<T> | NomCommun]
    | Phrase<T>
    | Composition<T>
    | ["all" | "exists", Variables, ExpressionBoolean<any>];

/** Expressions produisant une valeur ; les futures opérations de calcul seront ajoutées ici. */
export type ExpressionValue<T extends Variables = {}> = Subject<T> | VerbeExpression<T> | ComplementsExpression<T>;

/** Toutes les expressions, utilisables comme données ou comme opérandes. */
export type Expression<T extends Variables = {}> = ExpressionBoolean<T> | ExpressionValue<T>;

export type Prop<T extends Variables = {}> = ExpressionBoolean<T>;

export function quantification<const T extends Variables, const E extends ExpressionBoolean<any>>(q: ["all" | "exists", T, E]): ["all" | "exists", T, E] { validateExpressionBoolean(q[2]); return q; }

export type Query<T extends Variables, E extends ExpressionBoolean<NoInfer<T>> = ExpressionBoolean<NoInfer<T>>> = ["select", T, E & VariableScope<T, NoInfer<E>>];
export type CompositionNameVariableKeys<N> =
    N extends readonly (infer Word)[] ? Word extends readonly ["var", infer K extends string] ? K : never : never;
export type UsedVariableKeys<E, Depth extends unknown[] = []> =
    Depth['length'] extends 32 ? string :
    0 extends (1 & E) ? string :
    ExpressionBoolean<{}> extends E ? string :
    ExpressionValue<{}> extends E ? string :
    E extends readonly ["var", infer K extends string] ? K :
    E extends readonly ["all" | "exists", infer Local, infer Body] ? string extends keyof Local ? string : Exclude<UsedVariableKeys<Body, [...Depth, unknown]>, keyof Local> :
    E extends readonly ["composition", infer Subject, infer Name, ...infer Arguments] ? CompositionNameVariableKeys<Name> | UsedVariableKeys<Subject | Arguments[number], [...Depth, unknown]> :
    E extends readonly ["phrase", infer Subject, unknown, ...infer Arguments] ? UsedVariableKeys<Subject | Arguments[number], [...Depth, unknown]> :
    E extends readonly unknown[] ? UsedVariableKeys<E[number], [...Depth, unknown]> : never;
/** Vérifie les variables libres une fois la portée complète connue (select/query).
 * Les quantificateurs retirent leurs variables locales via UsedVariableKeys.
 * Une expression dynamique ou dépassant la profondeur d’analyse reste contrôlée à l’exécution.
 */
export type VariableScope<T extends Variables, E> =
    string extends UsedVariableKeys<E> ? unknown :
    Exclude<UsedVariableKeys<E>, keyof T> extends never ? unknown : {
        readonly "Variables non déclarées": Exclude<UsedVariableKeys<E>, keyof T>
    };
export type QueryResult<T extends Variables, E = unknown> = {
    -readonly [K in keyof T]: unknown extends E ? VariableTypes[T[K]] | undefined :
        string extends UsedVariableKeys<E> ? VariableTypes[T[K]] | undefined :
        K extends UsedVariableKeys<E> ? VariableTypes[T[K]] : undefined
};

// Helpers : construction des tuples sans modifier l'algèbre.
export function variable<const K extends string>(name: K): ["var", K] {
    return ["var", name];
}


export function not<const E extends ExpressionBoolean<any>>(e: E): ["not", E] {
    validateExpressionBoolean(["not", e]);
    return ["not", e];
}
export function and<const E extends ExpressionBoolean<any>[]>(...es: E): ["and", ...E] {
    validateExpressionBoolean(["and", ...es]);
    return ["and", ...es];
}
export function or<const E extends ExpressionBoolean<any>[]>(...es: E): ["or", ...E] {
    validateExpressionBoolean(["or", ...es]);
    return ["or", ...es];
}
export function implies<const A extends ExpressionBoolean<any>, const B extends ExpressionBoolean<any>>(a: A, b: B): ["=>", A, B] {
    validateExpressionBoolean(["=>", a, b]);
    return ["=>", a, b];
}
// La première condition vraie détermine le résultat ; sinon, utiliser d.
export function switchCase<const Cases extends ["=>", ExpressionBoolean<any>, ExpressionBoolean<any>][], const C extends ExpressionBoolean<any>>(cases:Cases,d:C): ["switchCase",Cases,C] {
    validateExpressionBoolean(["switchCase", cases, d]);
    return ["switchCase", cases, d];
}
export function eq<const A extends Element<any>, const B extends Element<any>>(a: A, b: B): ["=", A, B] {
    return ["=", a, b];
}
export function subject<const E extends Expression<any> | Variable<any>>(expression: E): ["subject", E] {
    const value: ["subject", E] = ["subject", expression];
    validateComplementUsage(value);
    return value;
}

export function verbe<const E extends Expression<any> | Variable<any>>(expression: E): ["verbe", E] {
    const value: ["verbe", E] = ["verbe", expression];
    validateComplementUsage(value);
    return value;
}

export function complements<const E extends Expression<any> | Variable<any>>(expression: E): ["complements", E] {
    const value: ["complements", E] = ["complements", expression];
    validateComplementUsage(value);
    return value;
}

export function composition<const R extends Element<any> | string | number, const N extends Composition<any>[2]>(ref: R, name: N): ["composition", R, N];
export function composition<const R extends Element<any> | string | number, const N extends Composition<any>[2], const O extends Element<any> | undefined>(ref: R, name: N, of: O): O extends undefined ? ["composition", R, N] : ["composition", R, N, O];
export function composition(ref: Element<any> | string | number, name: Composition<any>[2], of?: Element<any>): Composition<any> {
    const expression = normalizeFactTuples<Composition<any>>(of === undefined ? ["composition", ref, name] : ["composition", ref, name, of]);
    validateComplementUsage(expression);
    return expression;
}

export function phrase<const S extends Element<any> | undefined, const N extends Phrase[2], const C extends Complements<any>>(subject: S, name: N, ...complements: C): ["phrase", S, N, ...C] {
    const expression = normalizeFactTuples<["phrase", S, N, ...C]>(["phrase", subject, name, ...complements]);
    validateComplementUsage(expression);
    return expression;
}
export function contient<
    const C extends Composition<any> | VerbeExpression<any> | ComplementsExpression<any> | Complements<any> | Variable<any>,
    const E extends C extends readonly ["composition", ...unknown[]] ? NomCommun | Variable<any>
        : C extends readonly ["verbe", ...unknown[]] ? Verbe | Qualificatif | Variable<any>
        : C extends readonly ["var", ...unknown[]] ? Complement<any> | NomCommun : Complement<any>
>(contenu: C, element: E): ["contient", C, E] {
    const expression: ["contient", C, E] = ["contient", contenu, element];
    validateComplementUsage(expression);
    return expression;
}
// La portée parente sera connue lors de select/query ; ne pas limiter le corps aux seuls noms locaux.
export function all<const T extends Variables, const E extends ExpressionBoolean<any>>(names: T, expression: E): ["all", T, E] {
    validateExpressionBoolean(["all", names, expression]);
    return ["all", names, expression];
}
export function exists<const T extends Variables, const E extends ExpressionBoolean<any>>(names: T, expression: E): ["exists", T, E] {
    validateExpressionBoolean(["exists", names, expression]);
    return ["exists", names, expression];
}
export function select<const T extends Variables, const E extends ExpressionBoolean<NoInfer<T>>>(names: T, expression: E & VariableScope<NoInfer<T>, NoInfer<E>>): Query<T, E> {
    validateExpressionBoolean(expression);
    return ["select", names, expression];
}

// Fonctions injectées dans le programme (aucun import à écrire).
export declare function addMemoryComposition(ref:Element|string|number,name:Composition[2],of?:Element):Composition;
export declare function addMemoryPhrase(subject:Element|undefined,name:Phrase[2],...complements:Complements):Phrase;
export declare function query<const T extends Variables,const E extends ExpressionBoolean<NoInfer<T>>>(q:Query<T,E>):QueryResult<T,E>[];
export declare function memoryRef():Set<Ref>;
export declare function memoryRelation():Phrase[];
export declare function memoryComposition():Composition[];
/** Supprime les faits mentionnant ces références, y compris dans les contenus imbriqués. Écriture uniquement. */
export declare function deleteReferences(refs:Ref[]):void;
export declare function print(...values:unknown[]):void;
