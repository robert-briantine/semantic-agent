const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

test('Types : portées locales et parentes vérifiées dans Monaco et les deux moteurs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'semantic-variable-scopes-'));
    try {
        const cases = `
            const captured = all({ enfant: "Ref" }, phrase(variable("parent"), "aide", variable("enfant")));
            const parents = query(select({ parent: "Ref", unused: "string" }, captured));
            const parent: Ref = parents[0].parent;
            const unused: undefined = parents[0].unused;
            select({}, all({ x: "Ref" }, composition(variable("x"), "personne")));
            select({ parent: "Ref" }, all({ enfant: "Ref" }, exists({ projet: "Ref" }, and(
                phrase(variable("parent"), "aide", variable("enfant")),
                phrase(variable("enfant"), "prépare", variable("projet"))
            ))));
            select({ parent: "Ref" }, ["all", { enfant: "Ref" }, ["exists", { projet: "Ref" },
                ["phrase", ["var", "parent"], "aide", ["var", "enfant"], ["var", "projet"]]
            ]]);
            select({}, quantification(["exists", { x: "Ref" }, composition(variable("x"), "personne")]));
            select({}, all({ a: "Ref" }, exists({ b: "Ref" }, all({ c: "Ref" }, exists({ d: "Ref" },
                all({ e: "Ref" }, exists({ f: "Ref" }, all({ g: "Ref" }, phrase(variable("a"), "aide", variable("g")))))
            )))));
            select({}, and(all({ x: "Ref" }, eq(variable("x"), variable("x"))),
                exists({ x: "number" }, eq(variable("x"), 1))));
            const shadow = query(select({ x: "string" }, all({ x: "Ref" }, composition(variable("x"), "personne"))));
            const hidden: undefined = shadow[0].x;
            query(["select", { parent: "Ref" }, captured]);
            const typed: Query<{ parent: "Ref" }, typeof captured> = ["select", { parent: "Ref" }, captured];
            const typedParent: Ref = query(typed)[0].parent;
            const contained: Composition = query(select({ c: "Composition" }, contient(variable("c"), "voiture")))[0].c;
            const namePattern = composition(variable("r"), ["ensemble", variable("s")]);
            const namedRows = query(select({ r: "Ref", s: "string", unused: "string" }, namePattern));
            const namedRef: Ref = namedRows[0].r;
            const nameComponent: string = namedRows[0].s;
            const nameUnused: undefined = namedRows[0].unused;
            const typedPattern: Composition<{ s: "string" }> = ["composition", new Ref(), ["ensemble", ["var", "s"]]];
            select({}, exists({ s: "string" }, composition(new Ref(), ["ensemble", variable("s")])));
            // @ts-expect-error La variable du nom composé doit être déclarée.
            select({ r: "Ref" }, namePattern);
            // @ts-expect-error Un composant variable de nom est de type string.
            select({ r: "Ref", s: "number" }, namePattern);
            // @ts-expect-error Une composition mémorisée ne contient pas de variables libres.
            const storedName: Composition = typedPattern;
            const projection: Subject = subject(phrase(new Ref(), "dort"));
            const multiVerb: Phrase = phrase(new Ref(), ["a", "été", "vérifié"]);
            const qualifiedVerbs: Phrase = phrase(new Ref(), ["a", "été", "vérifié", "soigneusement"]);
            const singleVerbList: Phrase = ["phrase", undefined, ["dort"]];
            const emptyVerbList: Phrase = ["phrase", undefined, []];
            const qualifierOnly: Phrase = ["phrase", undefined, ["rapidement"]];
            // @ts-expect-error Les prédicats de phrase restent des chaînes.
            phrase(new Ref(), ["a", 42]);
            // @ts-expect-error Un qualificatif doit également être textuel.
            const invalidPhraseName: Phrase = ["phrase", undefined, ["dort", false]];
            const rawProjection: Expression = ["subject", ["composition", new Ref(), ["voiture", "course"]]];
            const valueExpression: ExpressionValue = projection;
            const verbProjection: VerbeExpression = verbe(phrase(new Ref(), ["a", "été", "vérifié"]));
            const verbValue: ExpressionValue = verbProjection;
            const complementsProjection: ComplementsExpression = complements(phrase(new Ref(), "envoie", new Ref(), ["à", new Ref()]));
            const complementsValue: ExpressionValue = complementsProjection;
            const complementsCondition: ExpressionBoolean = contient(complementsProjection, ["à", new Ref()]);
            const rawComplementsValue: ExpressionValue = ["complements", ["phrase", undefined, "dort"]];
            const complementRow: Phrase = query(select({ p: "Phrase", ref: "Ref" }, contient(complements(variable("p")), variable("ref"))))[0].p;
            query(select({ p: "Phrase", c: "complements" }, eq(complements(variable("p")), variable("c"))));
            function complementsUnion(target: ComplementsExpression | Complements, element: Complement) { return contient(target, element); }
            // @ts-expect-error Une liste projetée est une valeur, pas une condition.
            not(complementsProjection);
            // @ts-expect-error Une chaîne ne devient pas un complément.
            contient(complementsProjection, "rapport");
            // @ts-expect-error Une Ref brute n'est pas une expression à inspecter.
            complements(new Ref());
            // @ts-expect-error La variable de phrase doit être déclarée.
            select({}, contient(complements(variable("absent")), new Ref()));
            const verbCondition: ExpressionBoolean = contient(verbProjection, "vérifié");
            const rawVerbValue: ExpressionValue = ["verbe", ["phrase", undefined, "croie"]];
            const verbRow: Phrase = query(select({ p: "Phrase" }, contient(verbe(variable("p")), "croie")))[0].p;
            query(select({ p: "Phrase", mot: "string" }, contient(verbe(variable("p")), variable("mot"))));
            function verbUnion(target: VerbeExpression | Composition) { return contient(target, "marche"); }
            // @ts-expect-error Une projection verbale est une valeur, pas une condition.
            not(verbProjection);
            // @ts-expect-error Le mot recherché doit être une chaîne ou une variable.
            contient(verbProjection, new Ref());
            // @ts-expect-error Une Ref brute n'est pas une expression à inspecter.
            verbe(new Ref());
            // @ts-expect-error La variable de phrase doit être déclarée.
            select({}, contient(verbe(variable("absent")), "croie"));
            const booleanExpression: ExpressionBoolean = eq(valueExpression, new Ref());
            const anyExpression: Expression = booleanExpression;
            const booleanFact: ExpressionBoolean = composition(new Ref(), "personne");
            const valueInFact: ExpressionBoolean = phrase(valueExpression, "dort");
            // @ts-expect-error Une projection n'est pas une condition booléenne.
            const invalidBoolean: ExpressionBoolean = projection;
            // @ts-expect-error Une comparaison est booléenne, pas une expression de calcul.
            const invalidValue: ExpressionValue = eq(new Ref(), new Ref());
            // @ts-expect-error not exige une ExpressionBoolean.
            not(projection);
            // @ts-expect-error and exige des ExpressionBoolean.
            and(true, projection);
            // @ts-expect-error or exige des ExpressionBoolean.
            or(projection, true);
            // @ts-expect-error Les deux opérandes d'une implication sont booléens.
            implies(true, projection);
            // @ts-expect-error Le corps d'un quantificateur doit être booléen.
            all({}, projection);
            // @ts-expect-error exists doit également recevoir une condition.
            exists({}, projection);
            // @ts-expect-error La quantification brute conserve la même contrainte.
            quantification(["exists", {}, projection]);
            // @ts-expect-error La condition de select ne peut pas être une valeur.
            select({}, projection);
            // @ts-expect-error Le tuple Query exige une condition booléenne.
            query(["select", {}, projection]);
            // @ts-expect-error Le défaut de switchCase doit être booléen.
            switchCase([implies(true, true)], projection);
            // @ts-expect-error Une branche brute ne peut pas renvoyer une projection.
            switchCase([["=>", true, projection]], false);
            const extracted: Ref = query(select({ c: "Composition", ref: "Ref" }, eq(variable("ref"), subject(variable("c")))))[0].ref;
            // @ts-expect-error subject attend une expression ou une variable, pas une Ref brute.
            subject(new Ref());
            // @ts-expect-error Les chaînes seules ne sont pas des expressions.
            subject("texte");
            // @ts-expect-error La variable doit être déclarée, même dans une projection.
            select({}, eq(subject(variable("absent")), new Ref()));
            function previousUnion(target: Complements | Variable<{ c: "complements" }>, element: Complement) {
                return contient(target, element);
            }
            function compositionUnion(target: Composition | Variable<{ c: "Composition" }>) {
                return contient(target, "voiture");
            }
            // @ts-expect-error Une composition attend un nom commun, pas une Ref.
            contient(composition(new Ref(), ["voiture", "course"]), new Ref());
            // @ts-expect-error Les chaînes ne deviennent pas des compléments.
            contient([], "voiture");
            // @ts-expect-error La portée des variables est vérifiée dans contient.
            select({}, contient(composition(variable("absent"), ["voiture", "course"]), "voiture"));
            function dynamic(q: Query<{ parent: "Ref" }>, expression: ExpressionBoolean<{ parent: "Ref" }>) {
                query(q);
                select({ parent: "Ref" }, expression);
            }
            // @ts-expect-error La variable parent capturée doit être déclarée par select.
            select({}, captured);
            // @ts-expect-error Une autre déclaration extérieure ne satisfait pas la capture.
            select({ autre: "Ref" }, captured);
            // @ts-expect-error Variable absente de toutes les portées, sous deux quantificateurs.
            select({ parent: "Ref" }, all({ enfant: "Ref" }, exists({ projet: "Ref" }, phrase(variable("absent"), "aide", variable("enfant")))));
            // @ts-expect-error Les noms restent vérifiés dans une imbrication plus profonde.
            select({}, all({ a: "Ref" }, exists({ b: "Ref" }, all({ c: "Ref" }, exists({ d: "Ref" }, all({ e: "Ref" }, exists({ f: "Ref" }, all({ g: "Ref" }, phrase(variable("absent"), "aide", variable("g"))))))))));
            // @ts-expect-error Une variable locale ne sort pas de son quantificateur.
            select({}, and(all({ enfant: "Ref" }, true), phrase(variable("enfant"), "dort")));
            // @ts-expect-error Une variable déclarée dans une branche ne lie pas sa voisine.
            select({}, and(all({ enfant: "Ref" }, true), exists({ projet: "Ref" }, phrase(variable("enfant"), "prépare", variable("projet")))));
            // @ts-expect-error La déclaration dans le quantificateur intérieur ne remonte pas.
            select({}, all({ parent: "Ref" }, and(exists({ enfant: "Ref" }, true), phrase(variable("enfant"), "dort"))));
            // @ts-expect-error Les tuples bruts suivent les mêmes règles.
            select({}, ["all", { enfant: "Ref" }, ["phrase", ["var", "absent"], "aide", ["var", "enfant"]]]);
            // @ts-expect-error all conserve les noms littéraux des tuples bruts.
            select({}, all({ enfant: "Ref" }, ["phrase", ["var", "absent"], "aide", ["var", "enfant"]]));
            // @ts-expect-error Les helpers logiques conservent aussi les noms littéraux.
            select({}, all({ enfant: "Ref" }, not(and(["composition", ["var", "absent"], "personne"]))));
            // @ts-expect-error Les helpers de faits conservent les noms littéraux.
            select({}, exists({ enfant: "Ref" }, composition(["var", "absent"], "personne")));
            // @ts-expect-error La portée s'applique aussi aux quantifications construites directement.
            select({}, quantification(["all", { enfant: "Ref" }, phrase(variable("absent"), "dort")]));
            // @ts-expect-error Un tuple envoyé directement à query est également vérifié.
            query(["select", {}, captured]);
            // @ts-expect-error Query avec une expression précise conserve la vérification.
            const invalid: Query<{}, typeof captured> = ["select", {}, captured];
        `;
        const imports = 'Ref, Query, Expression, ExpressionBoolean, ExpressionValue, Subject, VerbeExpression, ComplementsExpression, Phrase, Composition, Complements, Complement, Variable, all, exists, select, query, phrase, composition, contient, subject, verbe, complements, variable, eq, and, or, not, implies, switchCase, quantification';
        const variants = [
            ['monaco', 'export {};'],
            ['sqlite', `import { ${imports} } from ${JSON.stringify(resolve('src/structure-langage-runtime'))};`],
            ['ram', `import { ${imports} } from ${JSON.stringify(resolve('src/structure-langage-pour-ia'))};`]
        ];
        const files = variants.map(([name, prefix]) => {
            const file = join(dir, name + '.ts');
            writeFileSync(file, prefix + '\n' + cases);
            return file;
        });
        const direct = join(dir, 'runtime.ts');
        writeFileSync(direct, `
            import { Runtime } from ${JSON.stringify(resolve('src/runtime'))};
            import { all, phrase, variable } from ${JSON.stringify(resolve('src/structure-langage'))};
            declare const db: Runtime;
            const captured = all({ enfant: "Ref" }, phrase(variable("parent"), "aide", variable("enfant")));
            db.query(["select", { parent: "Ref" }, captured]);
            // @ts-expect-error Le moteur SQLite vérifie aussi les tuples passés directement.
            db.query(["select", {}, captured]);
        `);
        const program = ts.createProgram([resolve('dist/editor/structure-langage.d.ts'), ...files, direct], {
            noEmit: true, strict: true, skipLibCheck: true, target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.CommonJS, moduleResolution: ts.ModuleResolutionKind.Node10,
            resolveJsonModule: true, esModuleInterop: true,
            lib: ['lib.es2022.d.ts'], types: ['node'], typeRoots: [resolve('node_modules/@types')]
        });
        const diagnostics = ts.getPreEmitDiagnostics(program).map(d => {
            const line = d.file && d.file.getLineAndCharacterOfPosition(d.start).line + 1;
            return `${d.file?.fileName}:${line}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`;
        });
        assert.deepEqual(diagnostics, []);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
