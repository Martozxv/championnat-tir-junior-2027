// Affiche le contenu de contenu.js dans la langue choisie. Ne pas modifier pour changer un texte :
// textes fixes -> i18n.js, données de l'événement -> contenu.js.
(function () {
  var C = window.CONTENU || {}, T = window.TEXTES || { fr: {} };
  function $(id) { return document.getElementById(id); }
  // Aucun HTML n'est assemblé par chaînes : la page est construite avec des nœuds, et tout texte venu du
  // Google Sheet ou de contenu.js y entre comme du texte pur. Il ne peut donc jamais devenir du code.
  // n('a', { href: 'x' }, ['texte', autreNoeud]) crée <a href="x">texte…</a>.
  function n(balise, attributs, enfants) {
    var e = document.createElement(balise);
    Object.keys(attributs || {}).forEach(function (k) { e.setAttribute(k, attributs[k]); });
    return remplir(e, enfants);
  }
  // Remplace le contenu d'un élément. Une chaîne devient un nœud de texte ; null et false sont ignorés.
  function remplir(parent, enfants) {
    parent.textContent = '';
    [].concat(enfants === undefined ? [] : enfants).forEach(function (x) {
      if (x !== null && x !== undefined && x !== false) parent.append(typeof x === 'object' ? x : String(x));
    });
    return parent;
  }

  // --- Langue ---
  var LANGUES = Object.keys(T);
  var permises = C.evenement && C.evenement.langues === 'fr' ? ['fr']
    : C.evenement && C.evenement.langues === 'en' ? ['en'] : LANGUES; // null ou "fr-en" : les deux
  function lireLangue() {
    var demandee = new URLSearchParams(location.search).get('lang');
    if (!demandee) { try { demandee = localStorage.getItem('langue'); } catch (e) { demandee = null; } }
    if (!demandee && /^en\b/i.test(navigator.language || '')) demandee = 'en';
    return permises.indexOf(demandee) >= 0 ? demandee : permises[0];
  }
  var langue = lireLangue();

  // t('cle', {n: 2}) : texte fixe dans la langue courante, version française si la traduction manque.
  function t(cle, vars) {
    var s = (T[langue] && Object.hasOwn(T[langue], cle)) ? T[langue][cle] : (T.fr && T.fr[cle]) || cle;
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return Object.hasOwn(vars, k) ? vars[k] : m; }) : s;
  }
  // tr(valeur) : donnée de contenu.js. Une chaîne vaut pour toutes les langues ; {fr, en} est choisi selon la langue.
  function tr(v) {
    if (v && typeof v === 'object') return Object.hasOwn(v, langue) ? v[langue] : null;
    return v === undefined ? null : v;
  }
  // terme('Carabine à air') : nom d'épreuve traduit avec contenu.js > termes, sinon inchangé.
  function terme(s) { var x = (C.termes || {})[s]; return x && x[langue] ? x[langue] : s; }
  function val(v) { v = tr(v); return v === null || v === '' ? n('span', { class: 'todo' }, t('aConfirmer')) : String(v); }
  function heure(d) { return langue === 'fr' ? d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0') : d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }); }

  // --- Lecteur CSV (gère les guillemets et les virgules dans les cellules) ---
  function parseCsv(texte) {
    var lignes = [], ligne = [], cell = '', q = false;
    texte = texte.replace(/^﻿/, '');
    for (var i = 0; i < texte.length; i++) {
      var c = texte[i];
      if (q) {
        if (c === '"' && texte[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { ligne.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && texte[i + 1] === '\n') i++;
        ligne.push(cell); cell = '';
        if (ligne.some(function (x) { return x.trim() !== ''; })) lignes.push(ligne);
        ligne = [];
      } else cell += c;
    }
    ligne.push(cell);
    if (ligne.some(function (x) { return x.trim() !== ''; })) lignes.push(ligne);
    // Bornes : au plus 2000 lignes et 500 caractères par cellule, pour qu'une feuille anormale ne fige pas la page.
    return lignes.slice(0, 2001).map(function (r) { return r.slice(0, 20).map(function (x) { return x.slice(0, 500); }); });
  }
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase(); }
  // Retourne des lignes { epreuve, athlete, club, province, series: [6], total } à partir du CSV du Google Sheet.
  // Les séries sont facultatives ; un total vide est calculé à partir des séries.
  function lignesDepuisCsv(texte) {
    var tab = parseCsv(texte), tete = (tab[0] || []).map(norm);
    function col(nom) { return tete.indexOf(nom); }
    var k = { epreuve: col('epreuve'), athlete: col('athlete'), club: col('club'), province: col('province'), total: col('total') };
    var ks = [1, 2, 3, 4, 5, 6].map(function (i) { return col('serie ' + i); });
    if (k.epreuve < 0 || k.athlete < 0 || (k.total < 0 && ks.every(function (x) { return x < 0; }))) throw new Error('Colonnes manquantes : il faut Épreuve, Athlète et Total ou des séries.');
    return tab.slice(1).map(function (r) {
      function v(i) { return i < 0 ? '' : (r[i] || '').trim(); }
      var series = ks.map(v);
      return { epreuve: v(k.epreuve), athlete: v(k.athlete), club: v(k.club), province: v(k.province), series: series, total: v(k.total) || somme(series) };
    }).filter(function (l) { return l.epreuve && l.athlete; });
  }
  // somme(['98', '97,5']) -> '195,5'. Vide si aucune série n'est un nombre.
  function somme(series) {
    var x = series.filter(function (s) { return s !== ''; }).map(nombre).filter(Number.isFinite);
    return x.length ? String(Math.round(x.reduce(function (a, b) { return a + b; }, 0) * 10) / 10).replace('.', ',') : '';
  }
  // image('047.jpg', 'assets/athletes/') -> { src: adresse à afficher, lien: adresse à ouvrir }, ou null si vide.
  // Accepte un nom de fichier (cherché dans le dossier), un lien https direct, ou un lien de partage Google Drive.
  function image(v, dossier) {
    v = String(v || '').trim();
    if (!v) return null;
    if (!/^https:\/\//i.test(v)) { var f = dossier + v.replace(/^.*[\\/]/, ''); return { src: f, lien: f }; }
    var drive = v.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[\w=]+&)*id=)([\w-]{20,})/i);
    // Un lien de partage Drive n'est pas une image : on affiche sa vignette et on ouvre le fichier au clic.
    return drive ? { src: 'https://drive.google.com/thumbnail?id=' + drive[1] + '&sz=w1200', lien: v } : { src: v, lien: v };
  }
  // Retourne [images] à partir de la colonne Photo de l'onglet Photos, sans doublons.
  function photosDepuisCsv(texte) {
    var tab = parseCsv(texte), vues = {};
    var p = (tab[0] || []).map(norm).indexOf('photo');
    if (p < 0) throw new Error('Colonne manquante : il faut Photo.');
    return tab.slice(1).map(function (r) { return image(r[p], 'assets/photos/'); }).filter(function (img) {
      if (!img || Object.hasOwn(vues, img.src)) return false;
      vues[img.src] = true;
      return true;
    });
  }
  // La galerie ne s'ouvre que si contenu.js dit explicitement true. Toute autre valeur la garde fermée.
  function galerieOuverte(contenu) { return contenu.photosAutorisees === true; }
  // Retourne des cartes à partir du CSV de l'onglet Athlètes. Une ligne sans « oui » dans Consentement est ignorée.
  function cartesDepuisCsv(texte) {
    var tab = parseCsv(texte);
    var tete = (tab[0] || []).map(norm);
    function col(n) { return tete.indexOf(n); }
    var k = { nom: col('nom'), dossard: col('dossard'), province: col('province'), epreuve: col('epreuve'), meilleur: col('meilleur'), photo: col('photo'), verso: col('photo verso'), club: col('club'), consentement: col('consentement') };
    if (k.nom < 0 || k.consentement < 0) throw new Error('Colonnes manquantes : il faut au moins Nom et Consentement.');
    return tab.slice(1).map(function (r) {
      function v(i) { return i < 0 ? '' : (r[i] || '').trim(); }
      var img = image(v(k.photo), 'assets/athletes/'), dos = image(v(k.verso), 'assets/athletes/');
      return { nom: v(k.nom), dossard: v(k.dossard), province: v(k.province), epreuve: v(k.epreuve), meilleur: v(k.meilleur),
        club: v(k.club), photo: img ? img.src : null, photoVerso: dos ? dos.src : null, consentement: ['oui', 'yes'].indexOf(norm(v(k.consentement))) >= 0 };
    }).filter(function (c) { return c.nom; });
  }
  function nombre(s) { var n = Number(String(s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : -Infinity; }

  // --- Textes fixes (attributs data-i18n de index.html) ---
  function traduirePage() {
    document.documentElement.lang = langue;
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) { el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)); });
    var b = $('lang'), autre = permises.filter(function (l) { return l !== langue; })[0];
    b.hidden = !autre;
    if (autre) { b.textContent = t('langue.bouton'); b.setAttribute('aria-label', t('langue.aria')); b.lang = autre; }
  }

  // --- Contenu de l'événement ---
  var ev = C.evenement || {};
  function afficherContenu() {
    if (C.demo === false && $('demo')) $('demo').remove();
    if (ev.sigle) $('sigle').textContent = tr(ev.sigle);
    if ($('meta')) remplir($('meta'), tr(ev.lieu) && tr(ev.dates) ? t('meta', { d: tr(ev.dates), l: tr(ev.lieu) }) : [val(ev.lieu), ' · ', val(ev.dates)]);
    var publie = (C.horaire || []).some(function (j) { return (j.moments || []).length; });
    if ($('horaire-grid')) remplir($('horaire-grid'), (C.horaire || []).map(function (j) {
      var m = j.moments || [];
      return n('div', {}, [n('h3', {}, val(j.jour)), m.length ? n('ul', {}, m.map(function (x) {
        return n('li', {}, [n('b', {}, val(x.heure)), ' ', val(x.quoi)]);
      })) : publie ? n('p', {}, val(null)) : null]);
    }));
    // La note disparaît dès qu'un jour a des heures ; un jour encore vide affiche alors « [À confirmer] ».
    if ($('horaire-note')) $('horaire-note').hidden = publie;
    if ($('infos-grid')) remplir($('infos-grid'), (C.infos || []).map(function (b) {
      var texte = tr(b.texte);
      return n('div', {}, [n('h3', {}, val(b.titre)), n('p', {}, texte ? texte : [val(null), ' ', tr(b.aide) || ''])]);
    }));
    remplir($('contact'), [t('comite'), ' · ', ev.courriel ? n('a', { href: 'mailto:' + ev.courriel }, ev.courriel) : val(null)]);
    var lien = function (url, texte) { return /^https:\/\//i.test(url || '') ? n('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, texte) : texte; };
    remplir($('credits'), [].concat.apply((C.credits || []).length ? [t('credits') + ' '] : [], (C.credits || []).map(function (c, i) {
      return [i ? ' · ' : '', lien(c.url, tr(c.quoi) || ''), ', ' + (tr(c.auteur) || '') + ', ', lien(c.urlLicence, tr(c.licence) || '')];
    })));
    remplir($('partners'), (C.partenaires || []).map(function (p) {
      var nom = tr(p.nom) || '';
      var dedans = p.logo ? n('img', { src: p.logo, alt: nom }) : nom;
      // Un lien de partenaire doit commencer par https:// ; sinon le nom s'affiche sans lien.
      return /^https:\/\//i.test(p.url || '') ? n('a', { href: p.url, rel: 'noopener noreferrer' }, dedans) : n('span', {}, dedans);
    }));
  }
  function contient(q, champs) { q = norm(q); return !q || champs.some(function (x) { return norm(x).indexOf(q) >= 0; }); }
  var listeCartes = C.cartes || [], retournees = {}, LOT = 24, cartesMontrees = LOT;
  function afficherCartes() {
    if (!$('cards')) return;
    var toutes = listeCartes.filter(function (c) { return c.consentement === true; });
    var q = $('cartes-q').value;
    $('cartes-q').hidden = toutes.length < 2;
    var cartes = toutes.filter(function (c) { return contient(q, [c.nom, c.province, c.dossard, terme(c.epreuve)]); });
    if ($('cartes-plus')) $('cartes-plus').hidden = cartes.length <= cartesMontrees;
    remplir($('cards'), !toutes.length ? n('p', { class: 'lead' }, t('cartes.bientot'))
      : !cartes.length ? n('p', { class: 'lead' }, t('cartes.aucune')) : cartes.slice(0, cartesMontrees).map(function (c) {
      var cle = c.dossard + '|' + c.nom, verso = retournees[cle] === true;
      function face(classe, src, legende, corps) {
        return n('div', { class: 'face ' + classe }, [n('div', { class: 'pic' }, [].concat(src ? n('img', { src: src, alt: '', loading: 'lazy' }) : [n('b', { class: String(c.dossard).length > 4 ? 'grand long' : 'grand', 'aria-hidden': 'true' }, c.dossard || '—'), n('span', { class: 'legende' }, legende)],
          c.dossard && src ? n('span', { class: 'num' }, c.dossard) : null)), n('div', { class: 'body' }, corps)]);
      }
      function ligne(nom, valeur) { return valeur ? [n('dt', {}, nom), n('dd', {}, valeur)] : []; }
      var bouton = n('button', { class: 'flip', type: 'button' });
      var carte = n('article', { class: 'card' }, [n('div', { class: 'inner' }, [
        face('recto', c.photo, t('cartes.photo'), [n('h3', {}, c.nom), n('p', {}, [n('span', { class: 'ep' }, terme(c.epreuve) || '—'), n('span', { class: 'tour' }, t('cartes.retourner'))])]),
        face('verso', c.photoVerso, t('cartes.photoVerso'), [n('h3', {}, c.nom), n('dl', {}, [].concat(
          ligne(t('cartes.province'), c.province), ligne(t('cartes.club'), c.club), ligne(t('cartes.epreuve'), terme(c.epreuve)), ligne(t('cartes.meilleur'), c.meilleur)))])
      ]), bouton]);
      function poser() {
        carte.classList.toggle('tournee', verso);
        bouton.setAttribute('aria-label', t(verso ? 'cartes.recto' : 'cartes.verso', { nom: c.nom }));
      }
      bouton.addEventListener('click', function () { verso = retournees[cle] = !verso; poser(); });
      poser();
      return carte;
    }));
  }

  if ($('cartes-plus')) $('cartes-plus').addEventListener('click', function () { cartesMontrees += LOT; afficherCartes(); });

  // Lit un CSV publié. Sans cookies (credentials: 'omit'), et jusqu'à 3 essais d'affilée : dans un navigateur,
  // Google redirige de temps en temps une lecture vers sa page de connexion, ce qui la fait échouer (environ 1 sur 10 mesurée).
  function lireCsv(url, essai) {
    essai = essai || 1;
    if (!/^https:\/\/docs\.google\.com\//.test(url) && /^[a-z]+:/i.test(url)) return Promise.reject(new Error('Adresse refusée'));
    // Au-delà de 15 s, la lecture est abandonnée : sans ça, un réseau figé arrêterait la synchronisation.
    var arret = new AbortController(), minuterie = setTimeout(function () { arret.abort(); }, 15000);
    return fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store', credentials: 'omit', signal: arret.signal })
      .then(function (rep) { if (!rep.ok) throw new Error('HTTP ' + rep.status); return rep.text(); })
      .then(function (texte) { clearTimeout(minuterie); return texte; }, function (e) {
        clearTimeout(minuterie);
        if (essai >= 3) throw e;
        return new Promise(function (ok) { setTimeout(ok, 800); }).then(function () { return lireCsv(url, essai + 1); });
      });
  }
  // Pendant environ 5 minutes après une modification, Google sert au hasard l'ancienne ou la nouvelle copie, sans dire laquelle.
  // Le 1er décembre, 100 participants apparaissaient et disparaissaient d'une lecture à l'autre. accepter() écarte les copies périmées :
  // 1. avec le titre de colonne « Version 1796143000 » que la feuille tamponne à chaque modification : une version plus petite est périmée ;
  // 2. sans version : une copie déjà vue puis remplacée est périmée.
  // Dans les deux cas, la même réponse obstinée finit par être acceptée (retour en arrière voulu dans la feuille).
  function nouvelleMemoire() { return { courant: null, version: 0, vues: [], suite: 0 }; }
  function versionDe(texte) { var m = /(?:^|,)"?Version (\d{9,11})"?(?:,|$)/i.exec(String(texte).replace(/^\uFEFF/, '').split(/[\r\n]/)[0]); return m ? Number(m[1]) : 0; }
  function accepter(mem, texte) {
    if (texte === mem.courant) { mem.suite = 0; return true; }
    var v = versionDe(texte), plusRecente = v > mem.version;
    var perimee = mem.courant !== null && !plusRecente && (v < mem.version || mem.vues.indexOf(texte) >= 0);
    if (perimee && ++mem.suite < (mem.version ? 12 : 6)) return false;
    if (mem.courant !== null) mem.vues = mem.vues.filter(function (x) { return x !== texte; }).concat(mem.courant).slice(-12);
    mem.courant = texte;
    mem.version = v;
    mem.suite = 0;
    return true;
  }
  // Lit un onglet tout de suite, puis en boucle, et aussi quand le visiteur revient sur la page ou retrouve le réseau.
  // reussi(texte, change) : change est faux si l'onglet est identique à la lecture précédente.
  var relances = [];
  function suivre(url, reussi, echec) {
    var minuterie, enCours = false, mem = nouvelleMemoire(), dernier = null, debut = 0, lectures = 0;
    function lire() {
      if (enCours) return;
      enCours = true;
      debut = Date.now();
      clearTimeout(minuterie);
      lireCsv(url)
        .then(function (texte) {
          // Copie périmée : on garde ce qui est affiché.
          if (!accepter(mem, texte)) { reussi(dernier, false); return; }
          // Une réponse illisible (page de connexion, feuille vide) fait échouer reussi() : elle n'entre pas dans la mémoire.
          var avant = dernier;
          try { reussi(texte, texte !== dernier); dernier = texte; } catch (e) { mem = nouvelleMemoire(); if (avant !== null) accepter(mem, avant); throw e; }
        })
        .catch(function () { echec(); })
        .finally(function () {
          var s = Number((C.resultats || {}).rafraichirSecondes);
          enCours = false;
          // Deux relectures rapides au départ : si la première copie était périmée, la bonne arrive vite.
          lectures++;
          minuterie = setTimeout(lire, lectures < 3 ? 6000 : (Number.isFinite(s) && s >= 15 ? s : 60) * 1000);
        });
    }
    // Au plus une relance par 10 s : une page qui alterne visible/masquée ne doit pas inonder Google.
    relances.push(function () { if (Date.now() - debut >= 10000) lire(); });
    lire();
  }
  function relancer() { if (!document.hidden) relances.forEach(function (f) { f(); }); }
  document.addEventListener('visibilitychange', relancer);
  window.addEventListener('online', relancer);
  // --- Résultats ---
  var R = C.resultats || {}, lignes = [], choisie = null, choixVisiteur = false, etat = 'exemple', derniereMaj = null;
  function afficherResultats() {
    if (!$('rows')) return;
    // Les épreuves prévues, puis celles de la feuille qui n'y sont pas.
    var epreuves = (C.epreuves || []).slice();
    lignes.forEach(function (r) { if (epreuves.indexOf(r.epreuve) < 0) epreuves.push(r.epreuve); });
    // Au départ : la première épreuve qui a des résultats. Ensuite, on respecte le choix du visiteur.
    if (!choixVisiteur || epreuves.indexOf(choisie) < 0) choisie = epreuves.filter(function (e) { return lignes.some(function (r) { return r.epreuve === e; }); })[0] || epreuves[0] || null;
    remplir($('chips'), epreuves.map(function (e) {
      var b = n('button', { class: 'chip', type: 'button', 'aria-pressed': String(e === choisie) }, terme(e));
      b.addEventListener('click', function () { choisie = e; choixVisiteur = true; afficherResultats(); if ($('res-liste')) $('res-liste').scrollTop = 0; });
      return b;
    }));
    var q = $('res-q').value;
    var tous = lignes.filter(function (r) { return r.epreuve === choisie; })
      .sort(function (a, b) { return nombre(b.total) - nombre(a.total) || 0; })
      .map(function (r, i) { return { r: r, rang: i + 1 }; });
    // Totaux égaux : même rang. Le site ne départage pas, la règle (série, mouches) appartient aux juges.
    tous.forEach(function (x, i) { if (i && nombre(x.r.total) === nombre(tous[i - 1].r.total)) x.rang = tous[i - 1].rang; });
    // Une colonne entièrement vide dans cette épreuve est cachée.
    function vide(f) { return tous.length > 0 && !tous.some(function (x) { return f(x.r); }); }
    var table = $('table-res');
    if (table) {
      table.classList.toggle('sans-series', vide(function (r) { return r.series.some(Boolean); }));
      table.classList.toggle('sans-club', vide(function (r) { return r.club; }));
      table.classList.toggle('sans-prov', vide(function (r) { return r.province; }));
    }
    var rangs = tous.filter(function (x) { return contient(q, [x.r.athlete, x.r.club, x.r.province]); });
    remplir($('rows'), rangs.length ? rangs.map(function (x) {
      var r = x.r, petites = r.series.filter(Boolean).join(' · ');
      return n('tr', {}, [n('td', { class: 'rank' }, x.rang), n('td', {}, [r.athlete, petites ? n('small', { class: 'series-sm' }, petites) : null]),
        n('td', { class: 'hide-sm club' }, r.club), n('td', { class: 'prov' }, r.province)]
        .concat(r.series.map(function (s) { return n('td', { class: 'serie' }, s); }), n('td', { class: 'score' }, r.total)));
    }) : n('tr', {}, n('td', { colspan: '11' }, t(tous.length ? 'res.aucun' : 'res.vide'))));
    afficherEtat();
  }
  function afficherEtat() {
    if (!$('updated')) return;
    $('updated').textContent = etat === 'ok' ? t('res.majA', { h: heure(derniereMaj) })
      : etat === 'perdu' ? t('res.perdu', { h: heure(derniereMaj) })
      : etat === 'indispo' ? t('res.indispo') : t('res.exemple');
  }
  function charger() {
    suivre(R.urlCsv, function (texte, change) {
      if (change) lignes = lignesDepuisCsv(texte);
      derniereMaj = new Date();
      etat = 'ok';
      // Rien de neuf : on ne redessine pas le tableau, seulement l'heure.
      if (change) afficherResultats(); else afficherEtat();
    }, function () {
      etat = derniereMaj ? 'perdu' : 'indispo';
      if (derniereMaj) afficherEtat(); else afficherResultats();
    });
  }

  // --- Photos : galerie ouverte à tous, affichée seulement si contenu.js l'autorise ---
  var PAR_PAGE = 24, montrees = PAR_PAGE, photosPretes = !C.photosCsv;
  var photos = (Array.isArray(C.photos) ? C.photos : []).map(function (x) { return image(x, 'assets/photos/'); }).filter(Boolean);
  function afficherPhotos() {
    if (!$('photo-grid')) return;
    var liste = galerieOuverte(C) ? photos : [];
    $('photo-etat').textContent = liste.length ? '' : galerieOuverte(C) && !photosPretes ? t('photos.indispo') : t('photos.apres');
    $('photo-etat').hidden = liste.length > 0;
    remplir($('photo-grid'), liste.slice(0, montrees).map(function (img, i) {
      // Une photo illisible (lien mort, partage Drive refusé) disparaît au lieu de montrer une image cassée.
      var im = n('img', { src: img.src, alt: '', loading: 'lazy' });
      var a = n('a', { href: img.lien, target: '_blank', rel: 'noopener noreferrer' }, [im, n('span', {}, t('photos.lien', { n: i + 1 }))]);
      im.addEventListener('error', function () { a.hidden = true; });
      return a;
    }));
    $('photo-plus').hidden = liste.length <= montrees;
  }
  if ($('photo-plus')) $('photo-plus').addEventListener('click', function () { montrees += PAR_PAGE; afficherPhotos(); });
  // Galerie fermée : l'onglet n'est même pas lu. En panne, on garde ce qui a été lu.
  if ($('photo-grid') && C.photosCsv && galerieOuverte(C)) {
    photos = [];
    suivre(C.photosCsv, function (texte, change) {
      if (!change) return;
      photos = photosDepuisCsv(texte);
      photosPretes = true;
      afficherPhotos();
    }, function () {});
  }

  // --- Changement de langue : tout est réaffiché, sans recharger la page ---
  if ($('res-q')) $('res-q').addEventListener('input', afficherResultats);
  if ($('cartes-q')) $('cartes-q').addEventListener('input', function () { cartesMontrees = LOT; afficherCartes(); });

  // --- Repère dans le menu : la section visible est soulignée ---
  if ('IntersectionObserver' in window && !document.querySelector('nav a[aria-current="page"]')) {
    var io = new IntersectionObserver(function (vus) {
      vus.forEach(function (v) {
        if (!v.isIntersecting) return;
        document.querySelectorAll('nav a').forEach(function (a) {
          if (a.getAttribute('href') === '#' + v.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (sec) { io.observe(sec); });
  }

  // --- Compte à rebours : caché si la date manque, est invalide ou est passée ---
  function compteARebours() {
    if (!$('compte')) return; // ancienne page encore en cache
    var reste = Date.parse(ev.debut) - Date.now();
    if (!Number.isFinite(reste) || reste <= 0) { $('compte').hidden = true; return; }
    var min = Math.floor(reste / 60000);
    $('c-j').textContent = Math.floor(min / 1440);
    $('c-h').textContent = String(Math.floor(min / 60) % 24).padStart(2, '0');
    $('c-m').textContent = String(min % 60).padStart(2, '0');
    $('compte').hidden = false;
    setTimeout(compteARebours, 30000);
  }
  compteARebours();

  function toutAfficher() { traduirePage(); afficherContenu(); afficherCartes(); afficherResultats(); afficherPhotos(); }
  $('lang').addEventListener('click', function () {
    langue = permises.filter(function (l) { return l !== langue; })[0] || langue;
    try { localStorage.setItem('langue', langue); } catch (e) { /* stockage bloqué : la langue ne sera pas retenue */ }
    try { var url = new URL(location.href); url.searchParams.set('lang', langue); history.replaceState(null, '', url); } catch (e) { /* file:// sur certains navigateurs */ }
    toutAfficher();
  });

  // Cartes lues dans le Google Sheet si cartesCsv est rempli. Rien ne s'affiche avant une première lecture réussie ;
  // ensuite, une panne garde la dernière liste lue.
  if ($('cards') && C.cartesCsv) {
    listeCartes = [];
    suivre(C.cartesCsv, function (texte, change) {
      if (!change) return;
      listeCartes = cartesDepuisCsv(texte);
      afficherCartes();
    }, function () {});
  }
  if ($('rows') && R.urlCsv) { traduirePage(); afficherContenu(); afficherCartes(); afficherPhotos(); charger(); }
  else { lignes = R.exemple || []; toutAfficher(); }

  window.SITE = { parseCsv: parseCsv, lignesDepuisCsv: lignesDepuisCsv, cartesDepuisCsv: cartesDepuisCsv, photosDepuisCsv: photosDepuisCsv, image: image, galerieOuverte: galerieOuverte, accepter: accepter, nouvelleMemoire: nouvelleMemoire, versionDe: versionDe, t: t };
})();
