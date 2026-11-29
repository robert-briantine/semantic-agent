// Fichier généré depuis src/example-scripts.ts par scripts/build-examples.cjs.
// Chaque exemple prépare ses données, affiche son résultat puis supprime ses données.
// Données fictives : choisir un bloc et adapter la traduction à la demande réelle.
import { Ref, variable, subject, verbe, complements, composition, phrase, contient, all, exists, and, or, not, implies, switchCase, eq, select, query, addMemoryPhrase, addMemoryComposition, deleteReferences, print } from "./structure-langage-pour-ia";

// Exemple switchCase — 1. Insertion
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultat attendu : Alice, Bob, Chloé et Denis.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const alice = new Ref();
const bob = new Ref();
const chloe = new Ref();
const denis = new Ref();
try {
    addMemoryComposition(alice, "exemple", jeu);
    addMemoryComposition(alice, "personne");
    addMemoryComposition("Alice", "Nom", alice);
    addMemoryComposition(bob, "exemple", jeu);
    addMemoryComposition(bob, "personne");
    addMemoryComposition("Bob", "Nom", bob);
    addMemoryComposition(chloe, "exemple", jeu);
    addMemoryComposition(chloe, "personne");
    addMemoryComposition("Chloé", "Nom", chloe);
    addMemoryComposition(denis, "exemple", jeu);
    addMemoryComposition(denis, "personne");
    addMemoryComposition("Denis", "Nom", denis);
    addMemoryComposition(alice, "Actif");
    addMemoryComposition(alice, "exclusion");
    addMemoryComposition(bob, "Actif");
    addMemoryComposition(chloe, "Invité");

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, alice, bob, chloe, denis]);
}
}

// Exemple switchCase — 2. Requête
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultat attendu : Bob et Chloé (l'ordre des lignes peut varier).
// Alice est exclue dès le premier cas : false ne passe pas au cas suivant.
// Chloé et Denis atteignent le défaut : seul le statut Invité les départage.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const alice = new Ref();
const bob = new Ref();
const chloe = new Ref();
const denis = new Ref();
try {
    addMemoryComposition(alice, "exemple", jeu);
    addMemoryComposition(alice, "personne");
    addMemoryComposition("Alice", "Nom", alice);
    addMemoryComposition(bob, "exemple", jeu);
    addMemoryComposition(bob, "personne");
    addMemoryComposition("Bob", "Nom", bob);
    addMemoryComposition(chloe, "exemple", jeu);
    addMemoryComposition(chloe, "personne");
    addMemoryComposition("Chloé", "Nom", chloe);
    addMemoryComposition(denis, "exemple", jeu);
    addMemoryComposition(denis, "personne");
    addMemoryComposition("Denis", "Nom", denis);
    addMemoryComposition(alice, "Actif");
    addMemoryComposition(alice, "exclusion");
    addMemoryComposition(bob, "Actif");
    addMemoryComposition(chloe, "Invité");

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), switchCase([
        implies(composition(variable("p"), "exclusion"), false),
        implies(composition(variable("p"), "Actif"), true)
    ], composition(variable("p"), "Invité")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, alice, bob, chloe, denis]);
}
}

// Exemple expressions — 00. Insertion
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Source fictive : Ana est active et responsable, Bruno actif et membre, Clara invitée.
// Traductions : « Ana salue. » et « Ana aide Bruno. »
// Source : « Bruno envoie un rapport à Clara. »
// Le rapport est direct ; seule la préposition « à » introduit le destinataire.
// Source : « Ana pose le rapport sur une table. »
// Source : « Ana prépare le rapport pour Clara avec Bruno. »
// Source : « Bruno transmet le rapport depuis un bureau. »
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), true)))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 01. Booléens
// Mode : read. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Sans données requises : true renvoie [{}] et false renvoie [].
print(query(select({}, true)));
print(query(select({}, false)));
}

// Exemple expressions — 02. composition — compositions
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultats attendus : Ana et Bruno, puis [{}], puis Voiture pédagogique grâce au sujet extrait.
// La liste contient des noms communs ; la propriété rapide est une composition séparée.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
const voitureExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);
    addMemoryComposition(voitureExemple, ["voiture", "course"]);
    addMemoryComposition(voitureExemple, "rapide");
    addMemoryComposition("Voiture pédagogique", "Nom", voitureExemple);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), composition(variable("p"), "Actif"))))));
    print(query(select({}, and(composition(voitureExemple, ["voiture", "course"]), composition(voitureExemple, "rapide")))));
    print(query(select({ nom: "string" }, exists({ c: "Composition" }, and(
        contient(variable("c"), "voiture"), eq(subject(variable("c")), voitureExemple),
        composition(variable("nom"), "Nom", subject(variable("c")))
    )))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple, voitureExemple]);
}
}

// Exemple expressions — 03. phrase — phrases
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultat attendu : Ana, qui salue (phrase sans complément).
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), phrase(variable("p"), "salue"))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 04. eq — égalité
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultats attendus : Ana, puis [{}] (42 = 42), puis [] (false ≠ true).
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), eq(variable("nom"), "Ana"))))));
    print(query(select({}, eq(42, 42))));
    print(query(select({}, eq(false, true))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 05. not — négation
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultat attendu : Clara. not est vrai si le phrase Actif est absent (monde fermé).
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), not(composition(variable("p"), "Actif")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 06. and — conjonction
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultat attendu : Ana. Les deux conditions doivent être vraies.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), and(composition(variable("p"), "Actif"), composition(variable("p"), "Responsable")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 07. or — disjonction
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultat attendu : Ana et Clara. Au moins une des deux conditions doit être vraie.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), or(composition(variable("p"), "Responsable"), composition(variable("p"), "Invité")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 08. implies — implication
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultat attendu : Ana et Clara. Actif implique Responsable ; Clara est retenue car non active.
// Une implication teste une proposition ; elle ne crée aucun phrase en mémoire.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), implies(composition(variable("p"), "Actif"), composition(variable("p"), "Responsable")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 09. contient — compléments et compositions
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultats : Bruno, le rapport et Clara ; puis [{}] pour le nom voiture dans une composition.
// Le second test inspecte un tuple construit, sans affirmer cette composition en mémoire.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string", objet: "string", destinataire: "string" }, exists({ p: "Ref", c: "complements", rapport: "Ref", personne: "Ref" }, and(
        composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")),
        phrase(variable("p"), "envoie", variable("c")), contient(variable("c"), variable("rapport")),
        composition(variable("rapport"), "Rapport"), composition(variable("objet"), "Nom", variable("rapport")),
        contient(variable("c"), ["à", variable("personne")]), composition(variable("destinataire"), "Nom", variable("personne"))
    )))));
    print(query(select({}, contient(composition(objetExemple, ["voiture", "course"]), "voiture"))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 10. all — pour tout
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultats attendus : [{}] (tous actifs ou invités), puis [] (Clara n’est pas active).
// p est une variable locale au quantificateur. Sur un domaine vide, all est vrai.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({}, all({ p: "Ref" }, implies(composition(variable("p"), "exemple", jeu), or(composition(variable("p"), "Actif"), composition(variable("p"), "Invité")))))));
    print(query(select({}, all({ p: "Ref" }, implies(composition(variable("p"), "exemple", jeu), composition(variable("p"), "Actif"))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 11. exists — il existe
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Résultat attendu : Ana, qui aide au moins une autre personne de l’exemple.
// autre est locale à exists : elle n’apparaît pas dans les colonnes du résultat.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), exists({ autre: "Ref" }, and(composition(variable("autre"), "exemple", jeu), phrase(variable("p"), "aide", variable("autre")))))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple expressions — 12. Prépositions — sur, pour, avec, depuis
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Questions : « Qui pose un rapport sur une table ? Qui le prépare pour Clara avec Bruno ? Qui le transmet depuis un bureau ? » Résultats : Ana, Ana, Bruno.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const anaExemple = new Ref();
const brunoExemple = new Ref();
const claraExemple = new Ref();
const objetExemple = new Ref();
const tableExemple = new Ref();
const bureauExemple = new Ref();
try {
    addMemoryComposition(anaExemple, "exemple", jeu);
    addMemoryComposition(anaExemple, "Responsable");
    addMemoryComposition("Ana", "Nom", anaExemple);
    addMemoryComposition(brunoExemple, "exemple", jeu);
    addMemoryComposition(brunoExemple, "Membre");
    addMemoryComposition("Bruno", "Nom", brunoExemple);
    addMemoryComposition(claraExemple, "exemple", jeu);
    addMemoryComposition(claraExemple, "Invité");
    addMemoryComposition("Clara", "Nom", claraExemple);
    addMemoryComposition(anaExemple, "Actif");
    addMemoryComposition(brunoExemple, "Actif");
    addMemoryComposition(objetExemple, "Rapport");
    addMemoryComposition("Rapport pédagogique", "Nom", objetExemple);
    addMemoryComposition(tableExemple, "Table");
    addMemoryComposition("Table pédagogique", "Nom", tableExemple);
    addMemoryComposition(bureauExemple, "Bureau");
    addMemoryComposition("Bureau pédagogique", "Nom", bureauExemple);
    addMemoryPhrase(anaExemple, "salue");
    addMemoryPhrase(anaExemple, "aide", brunoExemple);
    addMemoryPhrase(brunoExemple, "envoie", objetExemple, ["à", claraExemple]);
    addMemoryPhrase(anaExemple, "pose", objetExemple, ["sur", tableExemple]);
    addMemoryPhrase(anaExemple, "prépare", objetExemple, ["pour", claraExemple], ["avec", brunoExemple]);
    addMemoryPhrase(brunoExemple, "transmet", objetExemple, ["depuis", bureauExemple]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), exists({ rapport: "Ref", table: "Ref" }, and(composition(variable("rapport"), "Rapport"), composition(variable("table"), "Table"), phrase(variable("p"), "pose", variable("rapport"), ["sur", variable("table")]))))))));
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), exists({ rapport: "Ref", destinataire: "Ref", compagnon: "Ref" }, and(composition(variable("rapport"), "Rapport"), composition("Clara", "Nom", variable("destinataire")), composition("Bruno", "Nom", variable("compagnon")), phrase(variable("p"), "prépare", variable("rapport"), ["pour", variable("destinataire")], ["avec", variable("compagnon")]))))))));
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "Nom", variable("p")), exists({ rapport: "Ref", bureau: "Ref" }, and(composition(variable("rapport"), "Rapport"), composition(variable("bureau"), "Bureau"), phrase(variable("p"), "transmet", variable("rapport"), ["depuis", variable("bureau")]))))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, anaExemple, brunoExemple, claraExemple, objetExemple, tableExemple, bureauExemple]);
}
}

// Exemple traductions complexes — 00. Insertion
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// « Nora est responsable ; Omar et Léa sont collaborateurs ; Zoé et Hugo sont invités. »
// « Zoé est exclue. Omar a 42 ans, aucun retard et n'est pas disponible. Léa est disponible et son retard vaut 3. »
// « Nora dirige Omar et Léa. Omar rédige Avancement, qui concerne Atlas.
// Léa rédige Budget, qui concerne Boréal. Nora valide Avancement. »
// « Omar participe au projet Atlas ; Léa participe au projet Boréal. » au → à.
// « Nora préparait Budget. Elle prépare maintenant Avancement pour Omar,
// avec Léa, depuis le bureau de Lyon, parce qu'Omar demande Avancement. »
// Le rapport est direct ; les liens naturels sont conservés ; le temps verbal reste distinct.
// « Le document Pilotage rapporte qu'Omar pense que Nora valide Budget,
// tandis que Zoé affirme que Nora ne valide pas Budget. »
// Conserver auteur et provenance. Ces contenus ne deviennent pas des faits indépendants.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("p"), "personne"), composition(variable("nom"), "nom", variable("p")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 01. Jointures et relatives
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : Qui dirige une personne qui rédige un rapport concernant le projet Atlas ?
// Traduction : Les deux relatives partagent leurs références : responsable → collaborateur → rapport → projet.
// Résultat attendu : Nora.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("p"), "personne"), composition(variable("nom"), "nom", variable("p")), exists({ collaborateur: "Ref", rapport: "Ref" }, and(phrase(variable("p"), "dirige", variable("collaborateur")), phrase(variable("collaborateur"), "rédige", variable("rapport")), composition(variable("rapport"), "rapport"), phrase(variable("rapport"), "concerne", atlas))))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 02. Compléments multiples et cause
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : Qui prépare Avancement pour Omar, avec Léa, depuis le bureau de Lyon, parce qu’Omar le demande ? La demande est-elle aussi mémorisée séparément ?
// Traduction : Lier la liste complète puis filtrer chaque complément. La cause est une proposition imbriquée.
// Résultat attendu : Nora, puis [] : la demande imbriquée est stockée dans son contexte, sans affirmation indépendante.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    const rapport = avancement;
    print(query(select({ nom: "string" }, exists({ p: "Ref", c: "complements" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "nom", variable("p")), phrase(variable("p"), "prépare", variable("c")), contient(variable("c"), rapport), contient(variable("c"), ["pour", omar]), contient(variable("c"), ["avec", lea]), contient(variable("c"), ["depuis", bureau]), contient(variable("c"), ["parce que", phrase(omar, "demande", rapport)]))))));
    print(query(select({}, phrase(omar, "demande", rapport))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 03. Croyances et provenance
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : D’après Pilotage, qui pense que Nora valide Budget ? Qui affirme le contraire ? La validation est-elle établie ?
// Traduction : Chercher les contenus attribués, la négation et la Ref du document ; ne pas confondre croyance et phrase.
// Résultat attendu : Omar, puis Zoé, puis [] pour la validation indépendante.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref", c: "complements" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "nom", variable("p")), phrase(variable("p"), "pense", variable("c")), contient(variable("c"), phrase(nora, "valide", budget)), contient(variable("c"), ["dans", document]))))));
    print(query(select({ nom: "string" }, exists({ p: "Ref", c: "complements" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "nom", variable("p")), phrase(variable("p"), "affirme", variable("c")), contient(variable("c"), not(phrase(nora, "valide", budget))), contient(variable("c"), ["dans", document]))))));
    print(query(select({}, phrase(nora, "valide", budget))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 04. Tous les collaborateurs ou un seul
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : Quels responsables valident tous les rapports de tous leurs collaborateurs ? Lesquels ont au moins un collaborateur dont tous les rapports sont validés ?
// Traduction : Placer exists et all à la bonne portée ; exiger un collaborateur et un rapport pour éviter une vérité sur un domaine vide.
// Résultat attendu : [], puis Nora : le rapport d’Omar est validé, celui de Léa ne l’est pas.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("p"), "personne"), composition(variable("nom"), "nom", variable("p")), and(composition(variable("p"), "responsable"), exists({ c: "Ref", r: "Ref" }, and(composition(variable("c"), "collaborateur"), composition(variable("r"), "rapport"), phrase(variable("p"), "dirige", variable("c")), phrase(variable("c"), "rédige", variable("r")))), all({ c: "Ref", r: "Ref" }, implies(and(composition(variable("c"), "collaborateur"), composition(variable("r"), "rapport"), phrase(variable("p"), "dirige", variable("c")), phrase(variable("c"), "rédige", variable("r"))), phrase(variable("p"), "valide", variable("r"))))))))));
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("p"), "personne"), composition(variable("nom"), "nom", variable("p")), and(composition(variable("p"), "responsable"), exists({ c: "Ref" }, and(composition(variable("c"), "collaborateur"), phrase(variable("p"), "dirige", variable("c")), exists({ r: "Ref" }, and(composition(variable("r"), "rapport"), phrase(variable("c"), "rédige", variable("r")))), all({ r: "Ref" }, implies(and(composition(variable("r"), "rapport"), phrase(variable("c"), "rédige", variable("r"))), phrase(variable("p"), "valide", variable("r"))))))))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 05. Portée de pour tout et il existe
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : Chaque collaborateur participe-t-il à un projet ? Existe-t-il un même projet auquel tous participent ?
// Traduction : Chaque personne peut avoir son propre projet (all puis exists), ce qui diffère d’un projet partagé (exists puis all).
// Résultat attendu : [{}], puis [] : Omar participe à Atlas et Léa à Boréal.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({}, and(exists({ c: "Ref" }, and(composition(variable("c"), "exemple", jeu), composition(variable("c"), "collaborateur"))), all({ c: "Ref" }, implies(and(composition(variable("c"), "exemple", jeu), composition(variable("c"), "collaborateur")), exists({ projet: "Ref" }, and(composition(variable("projet"), "projet"), phrase(variable("c"), "participe", ["à", variable("projet")])))))))));
    print(query(select({}, exists({ projet: "Ref" }, and(composition(variable("projet"), "projet"), all({ c: "Ref" }, implies(and(composition(variable("c"), "exemple", jeu), composition(variable("c"), "collaborateur")), phrase(variable("c"), "participe", ["à", variable("projet")]))))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 06. Absence et négation attribuée
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : Quels rapports n’ont pas de validation enregistrée par Nora ? Qui affirme que Nora ne valide pas Budget ?
// Traduction : not applique le monde fermé ; l’affirmation négative de Zoé est un autre phrase, attribué à son auteur.
// Résultat attendu : Budget, puis Zoé. L’absence de validation ne prouve pas une négation dans le monde réel.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ rapport: "Ref" }, and(composition(variable("rapport"), "exemple", jeu), composition(variable("rapport"), "rapport"), composition(variable("nom"), "nom", variable("rapport")), not(phrase(nora, "valide", variable("rapport"))))))));
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("p"), "personne"), composition(variable("nom"), "nom", variable("p")), phrase(variable("p"), "affirme", not(phrase(nora, "valide", budget)), ["dans", document]))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 07. Décision avec exceptions prioritaires
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : Les exclus sont refusés. Les responsables sont acceptés. Les collaborateurs doivent être disponibles et sans retard. Sinon seuls les invités sont acceptés.
// Traduction : L’exclusion est le premier cas ; un résultat false arrête le switch. Le défaut traite les invités.
// Résultat attendu : Hugo et Nora. Zoé est exclue ; Omar est indisponible ; Léa a un retard.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("p"), "personne"), composition(variable("nom"), "nom", variable("p")), switchCase([
        implies(composition(variable("p"), "exclusion"), false),
        implies(composition(variable("p"), "responsable"), true),
        implies(composition(variable("p"), "collaborateur"), and(composition(true, "disponibilité", variable("p")), composition(0, "retard", variable("p"))))
    ], composition(variable("p"), "invité")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 08. Propriétés typées, zéro et false
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : Qui a 42 ans, zéro retard et une disponibilité égale à false ?
// Traduction : Les chaînes descriptives et valeurs primitives sont des compositions ; zéro et false sont des valeurs, pas des absences.
// Résultat attendu : Omar avec âge 42, retard 0 et disponibilité false.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string", age: "number", retard: "number", disponible: "boolean" }, exists({ p: "Ref" }, and(composition(variable("p"), "exemple", jeu), composition(variable("nom"), "nom", variable("p")), composition(variable("age"), "âge", variable("p")), eq(variable("age"), 42), composition(variable("retard"), "retard", variable("p")), eq(variable("retard"), 0), composition(variable("disponible"), "disponibilité", variable("p")), eq(variable("disponible"), false))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}

// Exemple traductions complexes — 09. Conserver le temps verbal
// Mode : write. Chaque bloc représente un appel indépendant.
{
// Script autonome et idempotent : aucune préparation préalable.
// Texte naturel : Quel rapport Nora préparait-elle ? Quel rapport prépare-t-elle maintenant ?
// Traduction : Conserver préparait et prépare. Les noms de prédicats sont comparés exactement, sans changement de temps implicite.
// Résultat attendu : Budget pour préparait, puis Avancement pour prépare.
// Le jeu privé isole la démonstration des données déjà présentes.
const jeu = new Ref();
const nora = new Ref();
const omar = new Ref();
const lea = new Ref();
const zoe = new Ref();
const hugo = new Ref();
const atlas = new Ref();
const boreal = new Ref();
const avancement = new Ref();
const budget = new Ref();
const bureau = new Ref();
const document = new Ref();
try {
    addMemoryComposition(nora, "exemple", jeu);
    addMemoryComposition(nora, "personne");
    addMemoryComposition("Nora", "nom", nora);
    addMemoryComposition(omar, "exemple", jeu);
    addMemoryComposition(omar, "personne");
    addMemoryComposition("Omar", "nom", omar);
    addMemoryComposition(lea, "exemple", jeu);
    addMemoryComposition(lea, "personne");
    addMemoryComposition("Léa", "nom", lea);
    addMemoryComposition(zoe, "exemple", jeu);
    addMemoryComposition(zoe, "personne");
    addMemoryComposition("Zoé", "nom", zoe);
    addMemoryComposition(hugo, "exemple", jeu);
    addMemoryComposition(hugo, "personne");
    addMemoryComposition("Hugo", "nom", hugo);
    addMemoryComposition(nora, "responsable");
    addMemoryComposition(omar, "collaborateur");
    addMemoryComposition(lea, "collaborateur");
    addMemoryComposition(zoe, "invité");
    addMemoryComposition(hugo, "invité");
    addMemoryComposition(zoe, "exclusion");
    addMemoryComposition(42, "âge", omar);
    addMemoryComposition(0, "retard", omar);
    addMemoryComposition(false, "disponibilité", omar);
    addMemoryComposition(3, "retard", lea);
    addMemoryComposition(true, "disponibilité", lea);
    addMemoryComposition(atlas, "exemple", jeu);
    addMemoryComposition(atlas, "projet");
    addMemoryComposition("Atlas", "nom", atlas);
    addMemoryComposition(boreal, "exemple", jeu);
    addMemoryComposition(boreal, "projet");
    addMemoryComposition("Boréal", "nom", boreal);
    addMemoryComposition(avancement, "exemple", jeu);
    addMemoryComposition(avancement, "rapport");
    addMemoryComposition("Avancement", "nom", avancement);
    addMemoryComposition(budget, "exemple", jeu);
    addMemoryComposition(budget, "rapport");
    addMemoryComposition("Budget", "nom", budget);
    addMemoryComposition(bureau, "exemple", jeu);
    addMemoryComposition(bureau, "bureau");
    addMemoryComposition("Lyon", "nom", bureau);
    addMemoryComposition(document, "exemple", jeu);
    addMemoryComposition(document, "document");
    addMemoryComposition("Pilotage", "nom", document);
    addMemoryPhrase(nora, "dirige", omar);
    addMemoryPhrase(nora, "dirige", lea);
    addMemoryPhrase(omar, "rédige", avancement);
    addMemoryPhrase(lea, "rédige", budget);
    addMemoryPhrase(avancement, "concerne", atlas);
    addMemoryPhrase(budget, "concerne", boreal);
    addMemoryPhrase(nora, "valide", avancement);
    addMemoryPhrase(omar, "participe", ["à", atlas]);
    addMemoryPhrase(lea, "participe", ["à", boreal]);
    addMemoryPhrase(nora, "préparait", budget);
    addMemoryPhrase(nora, "prépare", avancement, ["pour", omar], ["avec", lea], ["depuis", bureau],
        ["parce que", phrase(omar, "demande", avancement)]);
    addMemoryPhrase(omar, "pense", phrase(nora, "valide", budget), ["dans", document]);
    addMemoryPhrase(zoe, "affirme", not(phrase(nora, "valide", budget)), ["dans", document]);

    // Afficher le résultat avant de nettoyer.
    print(query(select({ nom: "string" }, exists({ rapport: "Ref" }, and(composition(variable("rapport"), "rapport"), composition(variable("nom"), "nom", variable("rapport")), phrase(nora, "préparait", variable("rapport")))))));
    print(query(select({ nom: "string" }, exists({ rapport: "Ref", c: "complements" }, and(composition(variable("rapport"), "rapport"), composition(variable("nom"), "nom", variable("rapport")), phrase(nora, "prépare", variable("c")), contient(variable("c"), variable("rapport")))))));
} finally {
    // Nettoyer uniquement les références créées par ce script, même en cas d’erreur.
    deleteReferences([jeu, nora, omar, lea, zoe, hugo, atlas, boreal, avancement, budget, bureau, document]);
}
}
