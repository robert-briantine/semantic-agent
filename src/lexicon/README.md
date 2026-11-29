# Vocabulaire français embarqué

`french.json` est une extraction de **Lexique 4.15**, téléchargé depuis
[lexique.org](https://www.lexique.org/) :
https://www.lexique.org/databases/Lexique/Lexique415.zip.

Auteurs : Boris New, Christophe Pallier et les contributeurs de Lexique.
Référence : New, Pallier, Schalchli, Bourgin et Gimenes (2026), *Lexique 4: a major
upgrade of the “Lexique” French lexical database*, Behavior Research Methods.

Les données dérivées sont distribuées sous **CC BY-SA 4.0**. Le texte intégral
est dans `LICENSE-Lexique.txt` et la notice amont dans `README-Lexique.txt`.
Le code de l'application n'est pas une extraction du dictionnaire. La licence
de données s'applique aux fichiers de vocabulaire dérivés.

## Extraction

- Verbes : formes orthographiques et lemmes des catégories `VER` et `AUX`, soit
  88 811 formes connues, dont 7 334 infinitifs. Les conjugaisons, participes et
  auxiliaires présents dans la source sont inclus.
- Noms communs : lemmes `NOM` rencontrés au singulier, invariables ou sans
  indication de nombre (`s`, `i`, vide), soit 43 654 entrées.
- Adjectifs : lemmes `ADJ`, soit 13 082 entrées, dont `vérifiable`.
  Utiliser le lemme, généralement au masculin singulier, dans une composition
  de propriété séparée : `composition(ref, "vérifiable")`.
- Normalisation : Unicode NFC, minuscules, apostrophe ASCII, espaces externes retirés.
- Les accents sont conservés. Les formes fléchies sont importées pour les verbes ;
  les noms restent des lemmes singuliers ou invariables.

Les phrases utilisent la forme conjuguée du passage source. Aucune conjugaison
ni lemmatisation n'est appliquée implicitement aux faits ou aux requêtes :
`mange`, `mangent` et `manger` restent des prédicats distincts. Seules les formes
présentes dans la source sont importées, sans génération de conjugaisons ou de
temps composés supplémentaires. La version `lexique-4.15-adjectifs-1` déclenche
la mise à jour automatique des anciennes bases avec les adjectifs et, si besoin,
les conjugaisons.

Le fichier indique la version, l'URL et le SHA-256 du fichier source.
Il s'agit d'un vocabulaire fini : un mot français rare ou récent peut manquer.
Les noms propres et les valeurs textuelles des faits ne sont pas contrôlés
par ces listes. Les adjectifs ont leur propre nature `adjectif` dans la table
`lexique` ; ils sont acceptés comme prédicat simple de composition, sans être
classés comme noms communs. Les listes de noms composés restent limitées aux noms
communs. Les qualificatifs adverbiaux des verbes restent libres.

`prepositions.json` conserve les 140 prépositions et locutions proposées dans
le projet. Les 8 conjonctions déjà utilisées pour les propositions imbriquées
sont conservées séparément dans ce fichier et identifiées par
`nature = 'conjonction'` dans la table unique `lexique`.

## Régénérer

```sh
python3 scripts/import-lexicon.py
# Ou depuis une archive déjà téléchargée :
python3 scripts/import-lexicon.py --archive /chemin/Lexique415.zip
npm run build
```

Le téléchargement est réservé à cet import explicite. L'application charge les
JSON inclus dans le dépôt ; aucune connexion réseau n'est nécessaire au démarrage.
Une nouvelle version des données doit changer `version` pour être intégrée aux
entrées existantes. Les mots supplémentaires ne sont pas supprimés par cet import.
La table `lexique(mot, source, nature)` utilise une clé primaire `(mot, nature)`
pour conserver les catégories multiples d’un même mot. Les anciennes tables
`lexique_verbes`, `lexique_noms_communs` et `lexique_prepositions` sont fusionnées
puis supprimées dans une transaction, en conservant ajouts manuels et provenance.
La table `lexique` est exclue de la RAZ.
