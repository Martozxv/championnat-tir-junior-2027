// Test du lecteur CSV et des traductions de site.js, sans navigateur : node tests/csv.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const el = () => ({ classList: { toggle() {} }, innerHTML: '', textContent: '', children: [], dataset: {}, value: '', addEventListener() {}, append() {}, setAttribute() {}, remove() {} });
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8'));
global.document = { getElementById: el, createElement: el, querySelectorAll: () => [], addEventListener() {}, documentElement: {} };
window.addEventListener = () => {};
global.location = { search: '?lang=en', href: 'http://x/' };
global.localStorage = { getItem: () => null, setItem() {} };
window.CONTENU = { resultats: {} };
eval(fs.readFileSync(path.join(__dirname, '..', 'site.js'), 'utf8'));
const S = window.SITE;

// Titre complet : six séries puis le total.
const csv = '\uFEFFÉpreuve,Athlète,Club,Province,Série 1,Série 2,Série 3,Série 4,Série 5,Série 6,Total\r\n"Carabine à air homme","Dupont, Léa",Club X,QC,"102,1","101,9","102,4","101,8","102,2","102,0","612,4"\r\nCarabine à air femme,Martin,Club Y,ON,"101,1",100.5,,,,,\r\n,,,,,,,,,,\r\nPistolet à air homme,"Il dit ""go""",,AB,95,96,94,95,96,95,\r\nPistolet à air femme,Sans séries,,BC,,,,,,,566\r\n,Orphelin,,QC,1,,,,,,\r\nCarabine en équipe,,,QC,1,,,,,,\r\n';
const r = S.lignesDepuisCsv(csv);
assert.strictEqual(r.length, 4);
assert.deepStrictEqual(r[0], { epreuve: 'Carabine à air homme', athlete: 'Dupont, Léa', club: 'Club X', province: 'QC', series: ['102,1', '101,9', '102,4', '101,8', '102,2', '102,0'], total: '612,4' });
// Total vide : somme des séries déjà tirées, une décimale au plus, virgule.
assert.strictEqual(r[1].total, '201,6');
assert.deepStrictEqual(r[1].series, ['101,1', '100.5', '', '', '', '']);
assert.strictEqual(r[2].total, '571');
assert.strictEqual(r[2].athlete, 'Il dit "go"');
assert.strictEqual(r[3].total, '566');
assert.deepStrictEqual(r[3].series, ['', '', '', '', '', '']);
// 0,1 + 0,2 ne doit pas donner 0,30000000000000004.
assert.strictEqual(S.lignesDepuisCsv('Épreuve,Athlète,Série 1,Série 2\nC,A,"0,1","0,2"\n')[0].total, '0,3');
assert.strictEqual(S.lignesDepuisCsv('Épreuve,Athlète,Série 1,Total\nC,A,"102,1","612,4"\n')[0].total, '612,4', 'un total écrit est gardé');
// Ancienne feuille sans séries ; titre « #REF! » à la place de Province.
assert.deepStrictEqual(S.lignesDepuisCsv('Epreuve,Athlete,Total\nC,A,1'), [{ epreuve: 'C', athlete: 'A', club: '', province: '', series: ['', '', '', '', '', ''], total: '1' }]);
assert.deepStrictEqual(S.lignesDepuisCsv('Épreuve,Athlète,Club,#REF!,Total\nC,A,X,QC,1')[0].province, '');
for (const x of ['Nom,Score\nA,1', 'Épreuve,Athlète\nC,A', 'Épreuve,Total\nC,1', 'Athlète,Total\nA,1']) assert.throws(() => S.lignesDepuisCsv(x));
// Feuille vidée (titres seuls) = aucune ligne ; réponse vide ou page HTML = panne, pas une feuille vidée.
assert.deepStrictEqual(S.lignesDepuisCsv('Épreuve,Athlète,Total\n'), []);
for (const f of [S.lignesDepuisCsv, S.cartesDepuisCsv, S.photosDepuisCsv]) for (const x of ['', '<!doctype html><title>Connexion</title>']) assert.throws(() => f(x));
// Le fichier d'exemple se lit.
assert.deepStrictEqual(S.lignesDepuisCsv(fs.readFileSync(path.join(__dirname, 'exemple.csv'), 'utf8')).map(l => l.total), ['612,4', '201,5', '571', '566']);
console.log('CSV OK');

// Cartes : consentement obligatoire, deux photos (recto, verso), fichier local ou lien https, lignes sans nom ignorées.
const cartes = S.cartesDepuisCsv('Nom,Dossard,Province,Épreuve,Meilleur,Photo,Photo verso,Consentement\nLéa,27106,QC,Carabine à air femme,"612,4",27106.jpg,27106-profil.jpg,Oui\nMax,112,ON,Pistolet à air homme,571,https://exemple.ca/max.jpg,https://exemple.ca/max-profil.jpg,non\nZoé,5,AB,Carabine à air femme,600,,,\n,,,,,,,oui\nAnn,9,BC,Carabine à air femme,590,../../secret.jpg,../../verso.jpg,YES\n');
assert.strictEqual(cartes.length, 4);
assert.deepStrictEqual(cartes.map(c => c.consentement), [true, false, false, true]);
assert.deepStrictEqual(cartes.map(c => c.photo), ['assets/athletes/27106.jpg', 'https://exemple.ca/max.jpg', null, 'assets/athletes/secret.jpg']);
assert.deepStrictEqual(cartes.map(c => c.photoVerso), ['assets/athletes/27106-profil.jpg', 'https://exemple.ca/max-profil.jpg', null, 'assets/athletes/verso.jpg']);
// Feuille sans la colonne Photo verso : la carte marche, verso vide.
assert.strictEqual(S.cartesDepuisCsv('Nom,Photo,Consentement\nA,a.jpg,oui\n')[0].photoVerso, null);
assert.throws(() => S.cartesDepuisCsv('Nom,Dossard\nA,1'));
console.log('CARTES OK');

// Photos : une seule liste, Dossard ignoré, doublons et lignes vides retirés, lien Drive converti en vignette.
const ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz012345', vignette = 'https://drive.google.com/thumbnail?id=' + ID + '&sz=w1200';
const ph = S.photosDepuisCsv('Dossard,Photo\n047,47-01.jpg\n47,https://drive.google.com/file/d/' + ID + '/view?usp=sharing\n,libre.jpg\n9,\n12,47-01.jpg\n,https://exemple.ca/a.jpg\n');
assert.ok(Array.isArray(ph));
assert.deepStrictEqual(ph.map(x => x.src), ['assets/photos/47-01.jpg', vignette, 'assets/photos/libre.jpg', 'https://exemple.ca/a.jpg']);
assert.deepStrictEqual(ph[0], { src: 'assets/photos/47-01.jpg', lien: 'assets/photos/47-01.jpg' });
assert.ok(ph[1].lien.includes('/file/d/' + ID));
assert.deepStrictEqual(S.photosDepuisCsv('Photo\nb.jpg\n').map(x => x.src), ['assets/photos/b.jpg']);
assert.deepStrictEqual(S.photosDepuisCsv('Photo\n'), []);
assert.throws(() => S.photosDepuisCsv('Numéro,Image\n1,a.jpg'));
assert.strictEqual(S.image('', 'x/'), null);
assert.strictEqual(S.image('https://drive.google.com/open?id=' + ID, 'x/').src, vignette);
// Galerie : fermée tant que photosAutorisees ne vaut pas exactement true.
for (const v of [undefined, null, 'true', 'oui', 1, false]) assert.strictEqual(S.galerieOuverte({ photosAutorisees: v }), false, String(v));
assert.strictEqual(S.galerieOuverte({}), false);
assert.strictEqual(S.galerieOuverte({ photosAutorisees: true }), true);
console.log('PHOTOS OK');

// Bornes : une feuille géante est coupée à 2000 lignes de données et 500 caractères par cellule.
const gros = 'Épreuve,Athlète,Total\n' + Array.from({ length: 5000 }, (_, i) => 'C,' + 'A'.repeat(900) + i + ',1').join('\n');
const g = S.lignesDepuisCsv(gros);
assert.strictEqual(g.length, 2000);
assert.strictEqual(g[0].athlete.length, 500);
// Un lien qui n'est pas https n'est jamais gardé comme lien : il devient un nom de fichier local.
for (const mauvais of ['javascript:alert(1)', 'data:text/html,x', 'http://exemple.ca/a.jpg', '//exemple.ca/a.jpg']) {
  const im = S.image(mauvais, 'assets/photos/');
  assert.ok(im.src.startsWith('assets/photos/') && im.lien.startsWith('assets/photos/'), mauvais);
}
console.log('SECURITE OK');

// Copies périmées de Google : écartées, sauf si elles persistent.
const A = 'Nom,Consentement\nA,oui', B = A + '\nB,oui', D = B + '\nC,oui';
let m = S.nouvelleMemoire();
assert.deepStrictEqual([A, B, A, B, A, A, B, D, A, B, D].map(x => S.accepter(m, x)), [true, true, false, true, false, false, true, true, false, false, true]);
assert.strictEqual(m.courant, D);
assert.deepStrictEqual([1, 2, 3, 4, 5, 6].map(() => S.accepter(m, B)), [false, false, false, false, false, true]); // retour en arrière voulu
const ver = (n, x) => 'Nom,Consentement,Version ' + n + '\n' + x;
m = S.nouvelleMemoire();
assert.strictEqual(S.versionDe(ver(1796143000, 'A')), 1796143000);
assert.strictEqual(S.versionDe('Nom,Version\nA,Version 1796143000'), 0);
// La copie intermédiaire jamais vue arrive après la plus récente : écartée grâce à la version.
assert.deepStrictEqual([A, ver(1796143300, 'C,oui'), ver(1796143200, 'B,oui'), A].map(x => S.accepter(m, x)), [true, true, false, false]);
assert.strictEqual(S.accepter(m, ver(1796143400, 'B,non')), true); // consentement retiré : accepté tout de suite
console.log('SYNCHRO OK');

// Langue lue dans ?lang=en, variables remplacées, clés identiques dans chaque langue.
assert.strictEqual(S.t('photos.lien', { n: 2 }), 'Photo 2 · full size');
const fr = Object.keys(window.TEXTES.fr);
for (const l of Object.keys(window.TEXTES)) assert.deepStrictEqual(Object.keys(window.TEXTES[l]).filter(k => !fr.includes(k)), [], l);
for (const l of Object.keys(window.TEXTES)) assert.deepStrictEqual(fr.filter(k => !Object.hasOwn(window.TEXTES[l], k)), [], 'clés manquantes en ' + l);
console.log('I18N OK');
