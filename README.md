# Championnat canadien junior de tir 2027 (prototype)

Deux pages (`index.html` et `cartes.html`, même `site.js`) : informations, résultats en direct, galerie de photos et cartes des athlètes. Français et anglais.
Les données affichées sont fictives tant que `demo: true` dans `contenu.js`.

## Modifier le contenu
- `contenu.js` : dates, lieu, blocs d'information, liens des Google Sheets, partenaires.
- Résultats : six épreuves (carabine et pistolet à air, homme et femme, puis les deux en équipe). Six séries par athlète, puis le total. Total vide : le site additionne les séries.
- Cartes : recto (colonne Photo) et verso (colonne Photo verso). Une carte paraît seulement si Consentement vaut « oui ».
- Photos : galerie unique, une photo par ligne de l'onglet Photos. Elle reste fermée tant que `photosAutorisees` ne vaut pas `true` dans `contenu.js`. Ne l'ouvrir que si le comité a l'autorisation de toutes les personnes photographiées.
- `i18n.js` : textes fixes de la page, en français et en anglais.
- `site.js` et `index.html` : le code. Pas besoin d'y toucher pour changer un texte.

## Tester
- Ouvrir `index.html` dans un navigateur.
- `node tests/csv.test.js` doit afficher « CSV OK », « CARTES OK », « PHOTOS OK », « SECURITE OK » et « SYNCHRO OK » et « I18N OK ».

## Sécurité
- Le site est statique : pas de serveur, pas de connexion, pas de base de données, aucun secret dans le code.
- Une politique de sécurité (CSP, dans `index.html`) n'autorise que les scripts et les styles du site. Ne pas ajouter de `style="…"`, de `<script>` en ligne ni de `onclick` : ils seraient bloqués.
- Les polices sont servies par le site (`assets/fonts/`, licence OFL). Aucun appel à Google Fonts.
- `site.js` n'assemble aucun HTML par chaînes : la page est construite avec `n()` et `remplir()`, et tout texte venu du Google Sheet y entre comme du texte pur. Ne pas réintroduire `innerHTML` : la politique de sécurité le bloque (`require-trusted-types-for`). Les liens d'images doivent commencer par `https://`.
- Les onglets publiés du Google Sheet sont lisibles par tous : n'y mettre que ce qui doit paraître sur le site.
- Essai de sécurité : générer `tests/hostile.html` (voir `tests/contenu-hostile.js`) et vérifier qu'aucun code des feuilles `tests/hostile-*.csv` ne s'exécute.
