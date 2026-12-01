// CONTENU DU SITE : c'est le seul fichier à modifier quand le client répond.
// Règle : une valeur inconnue reste null. La page affiche alors « [À confirmer] ».
// Langues : un texte simple vaut pour toutes les langues. Pour le traduire, écrire { fr: "…", en: "…" }.
// Une langue absente de { fr, en } s'affiche comme « [À confirmer] » dans cette langue.
// Voir decouverte-client/correspondance.md pour savoir quelle question remplit quel champ.

window.CONTENU = {
  // true = bande « Prototype : données fictives » en haut. Mettre false seulement quand tout est réel.
  demo: true,

  evenement: {
    nom: { fr: "Championnat national junior canadien de tir", en: "Canadian Junior National Shooting Championships" },
    sigle: "CNJC 2027", // déduit du nom donné par le client le 1er décembre : à confirmer
    dates: { fr: "25 au 28 mars 2027", en: "March 25–28, 2027" }, // confirmé par le client (Q3)
    lieu: { fr: "Québec", en: "Québec City" }, // ville confirmée par le client ; l'adresse reste à venir
    // Début du compte à rebours de l'accueil. L'heure de la première épreuve est à confirmer : minuit en attendant.
    // Format : année-mois-jourTheure:minute:00-04:00 (heure de Québec en mars). null = pas de compte à rebours.
    debut: "2027-03-25T00:00:00-04:00",
    courriel: null,       // courriel public du comité
    langues: null         // Q2 : "fr" ou "en" = une seule langue, bouton caché. null ou "fr-en" = bouton FR/EN.
  },

  // Horaire, un bloc par jour. moments vide = « [À confirmer] ».
  // Exemple : moments: [{ heure: "9 h", quoi: { fr: "Carabine à air homme", en: "Men's air rifle" } }]
  horaire: [
    { jour: { fr: "Jeudi 25 mars", en: "Thursday, March 25" }, moments: [] },
    { jour: { fr: "Vendredi 26 mars", en: "Friday, March 26" }, moments: [] },
    { jour: { fr: "Samedi 27 mars", en: "Saturday, March 27" }, moments: [] },
    { jour: { fr: "Dimanche 28 mars", en: "Sunday, March 28" }, moments: [] }
  ],

  // Q4 : le client a coché Horaire (section à part, plus haut), Hébergement, Règlements et Contacts (pas Lieu ni Inscription).
  // texte null = « [À confirmer] ». Retirer une ligne si le client n'en veut pas.
  infos: [
    { titre: { fr: "Hébergement", en: "Accommodation" }, texte: null, aide: { fr: "Hôtels partenaires et repas.", en: "Partner hotels and meals." } },
    { titre: { fr: "Règlements", en: "Rules" }, texte: null, aide: { fr: "Catégories, disciplines et équipement.", en: "Categories, disciplines and equipment." } },
    { titre: { fr: "Contacts", en: "Contacts" }, texte: null, aide: { fr: "Comité organisateur.", en: "Organizing committee." } }
  ],

  // Les six épreuves, dans l'ordre d'affichage. Écrire exactement les mêmes noms dans le Google Sheet.
  epreuves: ["Carabine à air homme", "Carabine à air femme", "Pistolet à air homme", "Pistolet à air femme",
    "Carabine à air en équipe", "Pistolet à air en équipe"],

  // Noms d'épreuves tels qu'écrits dans le Google Sheet et les cartes -> traduction affichée.
  termes: {
    "Carabine à air homme": { en: "Men's air rifle" },
    "Carabine à air femme": { en: "Women's air rifle" },
    "Pistolet à air homme": { en: "Men's air pistol" },
    "Pistolet à air femme": { en: "Women's air pistol" },
    "Carabine à air en équipe": { en: "Team air rifle" },
    "Pistolet à air en équipe": { en: "Team air pistol" },
    "Carabine à air": { en: "Air rifle" },
    "Pistolet à air": { en: "Air pistol" }
  },

  resultats: {
    // Q8 : lien CSV du Google Sheet (Fichier > Partager > Publier sur le Web > feuille > CSV).
    // Colonnes lues sur la 1re ligne : Épreuve, Athlète, Club, Province, Série 1 à Série 6, Total
    urlCsv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSGMdOzxPoHOnswoEg5BPBAbXfNQe6PRRpFlmfJS5pCmQlpDt09MBBPHtpws22Gl89ANoskDnjLQi4M/pub?gid=0&single=true&output=csv",
    rafraichirSecondes: 30, // Q7 : à ajuster selon la fréquence des mises à jour
    // Utilisé seulement tant que urlCsv est null.
    exemple: [
      { epreuve: "Carabine à air homme", athlete: "Athlète A", club: "Club Exemple 1", province: "QC", series: ["98", "97", "99", "96", "98", "97"], total: "585" },
      { epreuve: "Carabine à air homme", athlete: "Athlète B", club: "", province: "ON", series: ["96", "97", "95", "98", "96", "97"], total: "579" },
      { epreuve: "Pistolet à air femme", athlete: "Athlète F", club: "Club Exemple 6", province: "ON", series: ["95", "94", "96", "95", "97", "94"], total: "571" }
    ]
  },

  // Galerie ouverte à tous (demande du client, 1er décembre) : les photos ne sont plus liées à un dossard,
  // donc le site ne sait plus qui est dessus. Mettre true SEULEMENT quand le client confirme avoir l'autorisation
  // de toutes les personnes photographiées (parents pour les mineurs). Tant que c'est false, aucune photo ne s'affiche.
  photosAutorisees: false,

  // Lien CSV publié de l'onglet « Photos ». Seule la colonne Photo est lue, une ligne par photo :
  // lien de partage Google Drive (« Tous les utilisateurs disposant du lien »), lien https direct vers l'image,
  // ou nom d'un fichier déposé dans assets/photos/.
  photosCsv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSGMdOzxPoHOnswoEg5BPBAbXfNQe6PRRpFlmfJS5pCmQlpDt09MBBPHtpws22Gl89ANoskDnjLQi4M/pub?gid=679254536&single=true&output=csv",

  // Photos écrites à la main, utilisées seulement tant que photosCsv est null.
  photos: [], // ["assets/photos/01.jpg", "assets/photos/02.jpg"]

  // Q17 : le client ajoute les cartes lui-même dans l'onglet « Athlètes » du Google Sheet.
  // Coller ici le lien CSV publié de cet onglet. Colonnes : Nom, Dossard, Province, Club, Épreuve, Meilleur, Photo (recto, en action), Photo verso (profil), Consentement
  // Une carte s'affiche SEULEMENT si la colonne Consentement contient « oui » (autorisation parentale reçue et conservée).
  // Photo : nom d'un fichier déposé dans assets/athletes/ (ex. 047.jpg) ou lien https direct vers l'image. Vide = case grise.
  cartesCsv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSGMdOzxPoHOnswoEg5BPBAbXfNQe6PRRpFlmfJS5pCmQlpDt09MBBPHtpws22Gl89ANoskDnjLQi4M/pub?gid=2082639901&single=true&output=csv",

  // Cartes d'exemple, utilisées seulement tant que cartesCsv est null.
  cartes: [
    { nom: "Athlète A", dossard: "047", province: "QC", epreuve: "Carabine à air homme", meilleur: "585", photo: null, consentement: true },
    { nom: "Athlète B", dossard: "112", province: "ON", epreuve: "Carabine à air homme", meilleur: "579", photo: null, consentement: true },
    { nom: "Athlète F", dossard: "023", province: "ON", epreuve: "Pistolet à air femme", meilleur: "571", photo: null, consentement: true }
  ],

  // Photos de décor (assets/decor/). Ce ne sont pas des photos du championnat. Les licences CC BY et CC BY-SA
  // obligent à garder l'auteur, la licence et la mention des modifications : ne pas retirer une ligne tant que sa photo est utilisée.
  credits: [
    { quoi: { fr: "Château Frontenac", en: "Château Frontenac" }, auteur: "Wilfredor", licence: "CC0", urlLicence: "https://creativecommons.org/publicdomain/zero/1.0/", url: "https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_Frontenac_at_blue_hour_in_winter,_Quebec_City.jpg" },
    { quoi: { fr: "Québec le soir (recadrée)", en: "Québec City at dusk (cropped)" }, auteur: "Quintin Soloviev", licence: "CC BY 4.0", urlLicence: "https://creativecommons.org/licenses/by/4.0/", url: "https://commons.wikimedia.org/wiki/File:Quebec_City_winter_sunset.jpg" },
    { quoi: { fr: "champ de tir 10 m (recadrée, même licence)", en: "10 m range (cropped, same licence)" }, auteur: "Hemmers", licence: "CC BY-SA 4.0", urlLicence: "https://creativecommons.org/licenses/by-sa/4.0/", url: "https://commons.wikimedia.org/wiki/File:2022_European_Commonwealth_Shooting_Championships_10_metre_firing_point.jpg" },
    { quoi: { fr: "pistolet (recadrée, couleurs changées)", en: "pistol (cropped, recoloured)" }, auteur: "U.S. Army", licence: "CC BY 2.0", urlLicence: "https://creativecommons.org/licenses/by/2.0/", url: "https://commons.wikimedia.org/wiki/File:SSG_Uptagrafft_10m_air_pistol_at_Tokyo_2020_Summer_Olympics_(51348333585).jpg" },
    { quoi: { fr: "carabine (recadrée, couleurs changées)", en: "rifle (cropped, recoloured)" }, auteur: "U.S. Army, Kulani Lakanaria", licence: { fr: "domaine public", en: "public domain" }, urlLicence: null, url: "https://commons.wikimedia.org/wiki/File:Sgt_Sagen_Maddalena_takes_fourth_in_women%27s_10-meter_Air_Rifle_finals_(8557093).jpg" }
  ],

  // Q19, Q20 : logo = fichier dans assets/logos/, ou null pour afficher le nom.
  // N'ajouter un logo que si la permission de l'utiliser est obtenue.
  partenaires: [
    { nom: { fr: "Fédération (à confirmer)", en: "Federation (to be confirmed)" }, logo: null, url: null },
    { nom: { fr: "Commanditaire", en: "Sponsor" }, logo: null, url: null }
  ]
};
