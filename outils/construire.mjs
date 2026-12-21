// Construit le site statique dans _site/ à partir de contenu/.
// Usage : node outils/construire.mjs
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../gabarit/rendu.mjs';
import { chargerAmis } from './flux.mjs';

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SORTIE = path.join(RACINE, '_site');
// Photos renommées (contenu/images-renommees.json : ancien → nouveau) : les anciennes adresses encore présentes
// dans un contenu (brouillon publié plus tard, copie…) sont remplacées à la lecture, et restent servies (liens déjà envoyés).
const RENOMMEES = fs.existsSync(path.join(RACINE, 'contenu/images-renommees.json')) ? JSON.parse(fs.readFileSync(path.join(RACINE, 'contenu/images-renommees.json'), 'utf8')) : {};
const renommer = (t) => t.replace(/\/images\/[A-Za-z0-9._\/-]+\.(?:webp|jpe?g|png|gif|svg)/g, (m) => RENOMMEES[m] || m);
const lire = (f) => JSON.parse(renommer(fs.readFileSync(path.join(RACINE, f), 'utf8')));
const ecrire = (chemin, html) => {
  const f = path.join(SORTIE, chemin.endsWith('/') ? chemin + 'index.html' : chemin);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
};
const copier = (de, vers) => fs.cpSync(path.join(RACINE, de), path.join(SORTIE, vers), { recursive: true });

fs.rmSync(SORTIE, { recursive: true, force: true });
fs.mkdirSync(SORTIE, { recursive: true });

const existe = (f) => fs.existsSync(path.join(RACINE, f));
const dossierJson = (d) => (existe(d) ? fs.readdirSync(path.join(RACINE, d)).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), lire(d + '/' + f)]) : []);
const MAINTENANT = new Date();
// Visible maintenant ? (masquée, ou en dehors de ses dates de publication)
const visible = (x) => !x.masquee && !x.brouillon && (!x.publication || ((!x.publication.debut || new Date(x.publication.debut) <= MAINTENANT) && (!x.publication.fin || new Date(x.publication.fin) > MAINTENANT)));

const site = lire('contenu/site.json');
site.version = Date.now().toString(36);
const dims = lire('contenu/images.json');
const accueil = existe('contenu/accueil.json') ? lire('contenu/accueil.json') : {};
const photos = existe('contenu/phototheque.json') ? lire('contenu/phototheque.json') : {};
const reutilisables = Object.fromEntries(dossierJson('contenu/blocs'));
const sons = existe('contenu/sons.json') ? lire('contenu/sons.json') : { series: [] };
// podcasts amis : épisodes lus dans leur flux public (sans bloquer la construction si un flux ne répond pas)
sons.amisCharges = (sons.amis || []).length ? await chargerAmis(sons.amis) : [];
const toutesPages = Object.fromEntries(dossierJson('contenu/pages'));
const pages = Object.fromEntries(Object.entries(toutesPages).filter(([, p]) => visible(p)));
const tousArticles = dossierJson('contenu/articles').map(([slug, a]) => ({ slug, ...a }));
const articles = tousArticles.filter((a) => visible(a) && (!a.publication || !a.publication.debut || new Date(a.publication.debut) <= MAINTENANT))
  .sort((a, b) => (b.epingle ? 1 : 0) - (a.epingle ? 1 : 0) || b.date.localeCompare(a.date));
if (accueil.bandeau) site.bandeau = accueil.bandeau;

// Menu : les liens vers une page masquée ou hors de ses dates disparaissent
const pageDuLien = (l) => l.replace(/^\/|\/$/g, '');
for (const r of site.menu) for (const g of r.groupes) g.liens = g.liens.filter((l) => !toutesPages[pageDuLien(l.lien)] || pages[pageDuLien(l.lien)]);
for (const r of site.menu) r.groupes = r.groupes.filter((g) => g.liens.length);

// Nettoyage des blocs HTML repris de l'ancien site (polices Google : non, pour la vie privée)
const nettoyerHtml = (h) => h.replace(/<link[^>]+fonts\.googleapis\.com[^>]*>/g, '').replace(/@import\s+url\([^)]*fonts\.googleapis[^)]*\);?/g, '');
for (const p of Object.values(pages)) for (const b of p.blocs || []) if (b.type === 'html') b.html = nettoyerHtml(b.html);

const texteBrut = (h) => String(h || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const texteBlocs = (bl) => (bl || []).map((b) => b.type === 'texte' || b.type === 'encadre' ? texteBrut(b.html)
  : b.type === 'galerie' ? b.images.map((i) => [i.titre, i.texte].filter(Boolean).join(' ')).join(' ')
  : b.type === 'cartes' ? (b.cartes || []).map((i) => [i.titre, i.texte].filter(Boolean).join(' ')).join(' ')
  : b.type === 'colonnes' ? (b.colonnes || []).map((x) => texteBlocs(x.blocs)).join(' ')
  : b.type === 'faq' ? [b.titre].concat((b.questions || []).map((x) => x.q + ' ' + texteBrut(x.r))).join(' ')
  : b.type === 'contact' ? (b.personnes || []).map((p) => [p.nom, p.role].join(' ')).join(' ')
  : b.type === 'intertitre' ? b.texte || '' : b.type === 'fichier' ? b.titre || ''
  : b.type === 'audio' ? (() => { const x = sons.series.find((y) => y.id === b.serie); return x ? [b.titre, x.titre, x.description].concat(R.episodesVisibles(x).filter((e) => !b.episode || e.id === b.episode).map((e) => e.titre + ' ' + (e.description || ''))).filter(Boolean).join(' ') : ''; })()
  : b.type === 'boutons' ? b.boutons.map((x) => x.texte).join(' ') : '').join(' ').replace(/\s+/g, ' ').trim();
const resume = (t, n = 155) => t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n)) + '…';

const ctx = { enLigne: true, site, dims, pages, articles, accueil, photos, reutilisables, sons };
R.preparer(ctx);
const rendre = (chemin, fn) => { ctx.chemin = chemin; ecrire(chemin, fn()); plan.push(chemin); };
const plan = [];
const index = [];
const rubTitre = (id) => (site.menu.find((m) => m.id === id) || {}).titre || '';

// ---------- pages de contenu ----------
for (const [slug, p] of Object.entries(pages)) {
  const chemin = `/${slug}/`;
  const t = p.modele === 'suivre-la-messe' ? Object.values(p.textes).join(' ') + ' ' + p.moments.map((m) => m.titre + ' ' + m.commentaire).join(' ') : texteBlocs(p.blocs);
  p.descriptionAuto = resume(t);
  rendre(chemin, () => p.modele === 'suivre-la-messe' ? R.pageSuivreMesse(p, ctx) : R.pageStandard(p, ctx));
  index.push({ t: p.titre, u: chemin, r: rubTitre(p.rubrique), k: p.motsCles || '', x: resume(t, 170), c: t });
}

// ---------- pages nouvelles (à compléter dans l'éditeur) ----------
const SIMPLES = {
  textes: { titre: 'Textes de la messe du jour', rubrique: 'horaires', corps: `<p class="tx-date"><span data-textes-date></span><span class="tx-fete" data-textes-fete></span></p><div class="b-textes" data-textes-jour><p class="tx-info">Chargement…</p></div><p class="tx-source">Textes du missel et du bréviaire de 1962, d'après l'application Messe de la paroisse (Divinum Officium). <a href="/suivre-la-messe/">Apprendre à suivre la messe</a></p>` },
  'laudes-et-vepres': { titre: 'Laudes et Vêpres', rubrique: 'prier', corps: `<div class="b-texte prose"><h2>Laudes</h2><p>Mardi, mercredi et jeudi à 6h40</p><p>Vendredi, samedi et dimanche à 7h40</p><h2>Vêpres</h2><p>Mardi, mercredi, jeudi, vendredi et dimanche à 18h</p></div><p><a class="btn" href="/horaires/">Tous les horaires</a></p>` },
  annonces: { titre: 'Annonces de la paroisse', rubrique: 'paroisse', corps: `<p class="chapeau">Les annonces du secrétariat : rendez-vous, nouvelles et informations pratiques de la paroisse.</p><div class="b-annonces" data-annonces="tout" data-url="${R.esc(site.secretariat.script || '')}"><p class="ev-info">Chargement des annonces…</p></div>${R.blocs([{ type: 'formulaire', formulaire: 'lettre', titre: 'Recevoir les annonces chaque dimanche', intro: 'Inscrivez-vous à la lettre du dimanche : les annonces, les horaires et les rendez-vous à venir.' }], ctx)}` },
  lettre: { titre: 'La lettre du dimanche', rubrique: 'paroisse', corps: `<p class="chapeau">Chaque semaine, les annonces de la paroisse, les horaires et les rendez-vous à venir. Un e-mail par semaine, désinscription en un clic.</p>${R.blocs([{ type: 'formulaire', formulaire: 'lettre', titre: 'S\'inscrire à la lettre', intro: 'Indiquez votre adresse e-mail : la lettre arrive chaque dimanche.' }], ctx)}<div class="b-encadre prose"><p>Vous pouvez aussi rejoindre la <a href="${site.reseaux.find((r) => r.titre === 'WhatsApp').lien}" target="_blank" rel="noopener">communauté WhatsApp de la paroisse</a>.</p></div>` },
  'premiere-visite': { titre: 'Première visite ?', rubrique: 'paroisse', corps: `<div class="b-texte prose"><p>Soyez les bienvenus à l'église Saint-Louis-en-ville. ${R.esc(site.phrase)}.</p></div><div class="b-boutons"><a class="btn btn-plein" href="/suivre-la-messe/">Apprendre à suivre la messe</a><a class="btn" href="/horaires/">Horaires et agenda</a><a class="btn" href="/contact/">Nous écrire</a></div>` },
  'mentions-legales': { titre: 'Mentions légales', rubrique: '', corps: `<div class="b-texte prose"><h2>Éditeur</h2><p>Paroisse personnelle La Croix glorieuse<br>${R.esc(site.secretariat.adresse)}<br>${R.esc(site.secretariat.telephone)} · <a href="mailto:${site.secretariat.email}">${site.secretariat.email}</a></p><h2>Responsable de la publication</h2><p>Abbé Florent Molin, curé de la paroisse.</p><h2>Hébergement</h2><p>GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.</p><h2>Données personnelles</h2><p>Ce site ne dépose aucun cookie et n'utilise aucun outil de suivi publicitaire. Les informations envoyées par les formulaires sont transmises au secrétariat de la paroisse et ne servent qu'à répondre à votre demande. Pour exercer vos droits d'accès, de rectification ou de suppression, écrivez à <a href="mailto:${site.secretariat.email}">${site.secretariat.email}</a>.</p><h2>Contenus tiers</h2><p>Certaines pages affichent des vidéos YouTube (mode sans cookie) et l'agenda Google de la paroisse. Les inscriptions à la lettre du dimanche sont transmises à Brevo, le service qui envoie nos e-mails. Les dons, adhésions et achats se font sur HelloAsso, et quelques inscriptions sur Google Forms : ces services s'ouvrent dans un nouvel onglet.</p></div>` },
};
for (const [slug, p] of Object.entries(SIMPLES)) {
  if (pages[slug]) continue;
  rendre(`/${slug}/`, () => R.pageSimple({ ...p, description: p.titre + ' — ' + site.nom }, ctx));
  index.push({ t: p.titre, u: `/${slug}/`, r: rubTitre(p.rubrique), x: resume(texteBrut(p.corps), 170), c: texteBrut(p.corps) });
}

// ---------- audios : /audios/ et une page par série ----------
if (!pages.audios) {
  rendre('/audios/', () => R.pageAudios(ctx));
  index.push({ t: 'Audios', u: '/audios/', r: rubTitre('paroisse'), x: 'Podcasts, contes et enseignements de la paroisse à écouter.', c: 'audios podcasts contes ecouter ' + R.seriesVisibles(ctx).map((x) => x.titre).join(' ') });
  const idsSeries = new Set([...R.seriesVisibles(ctx), ...R.amisCharges(ctx)].map((x) => x.id));
  for (const t of R.themesAudio(ctx)) {
    if (idsSeries.has(t.id)) { console.warn(`Audios : le thème « ${t.id} » a le même identifiant qu'une série, page du thème non créée.`); continue; }
    rendre(R.adresseTheme(t.id), () => R.pageThemeAudio(t, ctx));
    index.push({ t: t.titre + ' (audios)', u: R.adresseTheme(t.id), r: 'Audios', x: t.description || t.titre, c: t.titre + ' ' + t.series.map((x) => x.titre).join(' ') });
  }
  for (const x of [...R.seriesVisibles(ctx), ...R.amisCharges(ctx)]) {
    rendre(R.adresseSerie(x), () => R.pageSerieAudio(x, ctx));
    const t = [x.description, x.auteurs].concat((x.ami ? x.episodes : R.episodesVisibles(x)).map((e) => e.titre + ' ' + (e.description || ''))).filter(Boolean).join(' ');
    index.push({ t: x.titre, u: R.adresseSerie(x), r: x.ami ? 'Audios · podcast ami' : 'Audios', x: resume(x.description || t, 170), c: x.titre + ' ' + t });
  }
}

// ---------- rubriques ----------
for (const r of site.menu) if (!pages[r.lien.replace(/\//g, '')]) rendre(r.lien, () => R.pageRubrique(r, ctx));

// ---------- articles ----------
rendre('/actualites/', () => R.pageActualites(articles, ctx));
for (const a of articles) {
  rendre(`/actualites/${a.slug}/`, () => R.pageArticle(a, ctx));
  const t = texteBlocs(a.blocs);
  index.push({ t: a.titre, u: `/actualites/${a.slug}/`, r: 'Actualités', x: a.extrait || resume(t, 170), c: t });
}

// ---------- accueil, recherche, 404 ----------
rendre('/', () => R.pageAccueil(ctx));
rendre('/recherche/', () => R.pageSimple({ titre: 'Rechercher', rubrique: '', description: 'Rechercher sur le site de la paroisse', corps: `<form class="rech-form" data-recherche role="search"><label class="vh" for="q">Rechercher</label><input id="q" name="q" type="search" placeholder="Baptême, confession, catéchisme…" autofocus><button class="btn btn-plein" type="submit">Chercher</button></form><p class="rech-info" aria-live="polite"></p><ul class="rech-res"></ul>` }, ctx));
ctx.chemin = '/404.html';
ecrire('/404.html', R.pageSimple({ titre: 'Page introuvable', rubrique: '', corps: `<p class="chapeau">Cette page n'existe pas ou a changé d'adresse depuis la refonte du site.</p><form class="rech-form" action="/recherche/" role="search"><label class="vh" for="q404">Rechercher</label><input id="q404" name="q" type="search" placeholder="Que cherchez-vous ?"><button class="btn btn-plein" type="submit">Chercher</button></form><p><a class="btn" href="/">Retour à l'accueil</a></p>` }, ctx));

const plat = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
for (const i of index) i.c = plat(i.c);
ecrire('/recherche/index.json', R.jetons(JSON.stringify(index)));

// ---------- redirections des anciennes adresses ----------
const redirections = {};
for (const [slug, p] of Object.entries(pages)) for (const a of p.ancien || []) redirections[a] = `/${slug}/`;
for (const a of articles) for (const x of a.ancien || []) redirections[x] = `/actualites/${a.slug}/`;
Object.assign(redirections, {
  '/home': '/', '/accueil': '/', '/blog': '/actualites/', '/sacrements': '/sacrements/', '/prier': '/prier/',
  '/se-former': '/se-former/', '/s-engager': '/s-engager/', '/la-paroisse': '/la-paroisse/',
});
let nRedir = 0;
for (const [ancien, nouveau] of Object.entries(redirections)) {
  const f = path.join(SORTIE, ancien.replace(/\/$/, ''), 'index.html');
  if (fs.existsSync(f)) continue;
  ecrire(ancien.replace(/\/?$/, '/'), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Redirection</title><link rel="canonical" href="${site.url}${nouveau}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${nouveau}"></head><body><p>Cette page a déménagé : <a href="${nouveau}">${nouveau}</a></p><script>location.replace(${JSON.stringify(nouveau)} + location.hash)</script></body></html>`);
  nRedir++;
}

// ---------- fichiers statiques ----------
copier('images', 'images');
for (const [ancien, nouveau] of Object.entries(RENOMMEES)) { const de = path.join(RACINE, nouveau), vers = path.join(SORTIE, ancien); if (fs.existsSync(de) && !fs.existsSync(vers)) { fs.mkdirSync(path.dirname(vers), { recursive: true }); fs.copyFileSync(de, vers); } }
copier('statique', 'statique');
fs.copyFileSync(path.join(RACINE, 'gabarit/style.css'), path.join(SORTIE, 'statique/style.css'));
fs.copyFileSync(path.join(RACINE, 'gabarit/site.js'), path.join(SORTIE, 'statique/site.js'));
fs.copyFileSync(path.join(RACINE, 'gabarit/lecteur.js'), path.join(SORTIE, 'statique/lecteur.js'));
fs.copyFileSync(path.join(RACINE, 'gabarit/liturgie.js'), path.join(SORTIE, 'statique/liturgie.js'));
fs.copyFileSync(path.join(RACINE, 'gabarit/quarante.js'), path.join(SORTIE, 'statique/quarante.js'));
fs.copyFileSync(path.join(RACINE, 'gabarit/rendu.mjs'), path.join(SORTIE, 'statique/rendu.mjs'));

// ---------- paquet de contenu pour l'éditeur (tuile « Site » du secrétariat) ----------
const corbeille = Object.fromEntries(dossierJson('contenu/corbeille'));
const paquet = {
  publie_le: MAINTENANT.toISOString(),
  site: lire('contenu/site.json'), accueil, images: dims, phototheque: photos,
  pages: toutesPages, articles: Object.fromEntries(tousArticles.map(({ slug, ...a }) => [slug, a])), blocs: reutilisables, corbeille, sons,
};
fs.mkdirSync(path.join(SORTIE, '_contenu'), { recursive: true });
fs.writeFileSync(path.join(SORTIE, '_contenu/tout.json'), JSON.stringify(paquet));
fs.writeFileSync(path.join(SORTIE, '.nojekyll'), '');
fs.writeFileSync(path.join(SORTIE, 'CNAME'), new URL(site.url).hostname + '\n');
fs.writeFileSync(path.join(SORTIE, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
fs.writeFileSync(path.join(SORTIE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${plan.map((c) => `<url><loc>${site.url}${encodeURI(c)}</loc></url>`).join('\n')}\n</urlset>\n`);

console.log(`${plan.length} pages, ${articles.length} article(s), ${nRedir} redirections → _site/`);
