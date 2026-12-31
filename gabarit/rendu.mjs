// Rendu HTML du site La Croix glorieuse.
// Module sans dépendance : utilisé par la construction (Node) et, plus tard, par l'aperçu de l'éditeur (navigateur).

const NB = ' ';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Espaces insécables du français, sans toucher aux balises
export const typo = (h) => String(h ?? '').replace(/(^|>)([^<]+)/g, (m, a, t) => a + t
  .replace(/ ([;:!?»])/g, NB + '$1').replace(/« /g, '«' + NB).replace(/([^\s>]) ?([;!?])(?=\s|$)/g, (x, p, q) => p + NB + q));
const inl = (s) => typo(esc(s));
const attr = (s) => esc(s);

const ICONES = {
  croix: '<path d="M12 3v18M7 8h10"/>',
  eau: '<path d="M12 3c3 4 5 6.5 5 9.5a5 5 0 0 1-10 0C7 9.5 9 7 12 3z"/>',
  anneaux: '<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
  maison: '<path d="M5 20V9l7-5 7 5v11M10 20v-5h4v5"/>',
  livre: '<path d="M4 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-7a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h7z"/>',
  coeur: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  loupe: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  fleche: '<path d="M9 6l6 6-6 6"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
  lieu: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  horloge: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  gens: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.8 6 5"/>',
  priere: '<path d="M12 3v4M10 5h4M8 21l1-8 3-3 3 3 1 8M9 13h6"/>',
  main: '<path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V11M16 11V8a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2-4a1.5 1.5 0 0 1 2.5-1.5L7 13"/>',
  etoile: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.4 9.3l6-.7z"/>',
  courrier: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  paiement: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  formulaire: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM8.5 12h7M8.5 16h5"/>',
  textes: '<path d="M4 4.5C4 3.7 4.7 3 5.5 3H11v16H5.5c-.8 0-1.5.4-1.5 1V4.5zM13 3h5.5c.8 0 1.5.7 1.5 1.5V20c0-.6-.7-1-1.5-1H13V3z"/>',
};
export const icone = (n, t = 22, extra = '') => `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICONES[n] || ''}</svg>`;

const estExterne = (l) => /^(https?:|mailto:|tel:)/.test(l || '') && !/^https?:\/\/(www\.|nouveau\.)?croix-glorieuse\.org/.test(l);
const lien = (href, contenu, cls = '', autres = '') => {
  href = jetons(href);
  const ext = estExterne(href) && !/^(mailto|tel):/.test(href);
  return `<a href="${attr(href || '#')}"${cls ? ` class="${cls}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}${autres ? ' ' + autres : ''}>${contenu}</a>`;
};

// ---------- image ----------
// Données communes à tout le rendu (dimensions des images, photothèque) : posées par preparer(ctx)
let DIMS = {}, PHOTOS = {}, PAGES = {};
// Valeurs écrites une seule fois (site.json → inscriptions) et reprises partout par des jetons :
// {{annee_inscriptions}} (ex. 2026-2027) et {{lien_inscription}} (formulaire d'inscription au catéchisme).
let JETONS = {};
// « Profession de foi » → ^professions? des? fois? (sans accents, singulier ou pluriel, en début de titre)
export const motifAgenda = (t) => { const n = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").trim(); return n ? '^' + n.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/s$/, '') + 's?').join('\\s+') : ''; };
export const jetons = (t) => String(t ?? '').replace(/\{\{(annee_inscriptions|lien_inscription)\}\}/g, (m) => (JETONS[m] !== undefined ? JETONS[m] : m));
export function preparer(ctx) {
  DIMS = ctx.dims || {}; PHOTOS = ctx.photos || {}; PAGES = ctx.pages || {};
  const ins = (ctx.site || {}).inscriptions || {};
  JETONS = { '{{annee_inscriptions}}': esc(ins.annee || ''), '{{lien_inscription}}': ins.lien || '#' };
}
/* ---------- Ouverture de l'église ---------- */
const JOURS_OUV = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const hOuv = (h) => String(h || '').replace(/^0/, '').replace(':00', ' h').replace(':', ' h ');
function plagesOuverture(b) {
  const net = (l) => (Array.isArray(l) ? l : []).filter((x) => x && JOURS_OUV.includes(x.jour) && /^\d{1,2}:\d{2}$/.test(x.debut || '') && /^\d{1,2}:\d{2}$/.test(x.fin || ''));
  if (net(b.plages).length) return net(b.plages);
  for (const p of Object.values(PAGES)) for (const x of (p.blocs || [])) if (x.type === 'ouverture' && net(x.plages).length) return net(x.plages);
  return [];
}
// Crédit d'une photo venue du web (photothèque : credit { auteur, licence, lien, source })
const texteCredit = (c) => `${c.auteur}${c.licence ? ' · ' + c.licence : ''}${c.source ? ' · ' + c.source : ''}`;
// Version courte, affichée : « © Auteur, CC BY-SA » (le détail est dans l'info-bulle et sur la page de la source)
const creditCourt = (c) => { const a = String(c.auteur || '').split(/[,(;]/)[0].trim(); return `© ${a.length > 28 ? a.slice(0, 27) + '…' : a}${c.licence ? ', ' + String(c.licence).replace(/\s*[\d.]+$/, '') : ''}`; };
const lienCredit = (c) => c.lien ? `<a href="${attr(c.lien)}" rel="noopener" target="_blank" title="${attr('Photo : ' + texteCredit(c))}">${esc(creditCourt(c))}</a>` : `<span title="${attr(texteCredit(c))}">${esc(creditCourt(c))}</span>`;
const CREDITS_VUS = new Set();   // crédits déjà affichés sous une photo de la page en cours
function credit(src) {
  const c = (PHOTOS[src] || {}).credit; if (!c) return '';
  CREDITS_VUS.add(src);
  return `<small class="credit">${lienCredit(c)}</small>`;
}
export function image(src, alt = '', { cls = '', lazy = true, dims } = {}) {
  if (!src) return '';
  const d = (dims || DIMS)[src], p = PHOTOS[src] || {};
  const a = alt || p.alt || '';
  const pos = p.point ? ` style="object-position:${Math.round(p.point[0])}% ${Math.round(p.point[1])}%"` : '';
  const cr = p.credit ? ` data-credit="${attr(creditCourt(p.credit))}"` : '';
  return `<img src="${attr(src)}" alt="${attr(a)}"${cr}${d ? ` width="${d[0]}" height="${d[1]}"` : ''}${lazy ? ' loading="lazy" decoding="async"' : ''}${cls ? ` class="${cls}"` : ''}${pos}>`;
}

// Ancres des intertitres (liens « vers un endroit de la page ») : même calcul que l'éditeur
export const ancre = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const texteBrutHtml = (h) => String(h).replace(/<[^>]+>/g, '').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').trim();
const ancrer = (h) => String(h || '').replace(/<(h[234])((?:(?!\bid=)[^>])*)>([\s\S]*?)<\/\1>/g, (m, t, a, c) => { const id = ancre(texteBrutHtml(c)); return id ? `<${t}${a} id="${id}">${c}</${t}>` : m; });

// ---------- blocs ----------
export function bloc(b, ctx) {
  const dims = ctx.dims;
  switch (b.type) {
    case 'texte':
      return `<div class="b-texte prose">${ancrer(typo(b.html))}</div>`;
    case 'image': {
      const img = image(b.src, b.alt, { dims });
      const corps = b.lien ? lien(b.lien, img) : img;
      return `<figure class="b-image">${corps}${b.legende ? `<figcaption>${inl(b.legende)}</figcaption>` : ''}${credit(b.src)}</figure>`;
    }
    case 'galerie': {
      const tuiles = b.images.some((i) => i.titre || i.lien);
      if (tuiles) {
        return `<div class="b-tuiles">${b.images.map((i) => {
          const c = `${image(i.src, i.alt || i.titre || '', { dims })}<span class="t-corps">${i.titre ? `<strong>${inl(i.titre)}</strong>` : ''}${i.texte ? `<span>${inl(i.texte)}</span>` : ''}</span>`;
          return i.lien ? lien(i.lien, c, 'tuile') : `<div class="tuile">${c}</div>`;
        }).join('')}</div>`;
      }
      return `<div class="b-galerie" data-galerie>${b.images.map((i, n) => `<button type="button" class="g-item" data-n="${n}" aria-label="Agrandir la photo ${n + 1}">${image(i.src, i.alt, { dims })}</button>`).join('')}</div>`;
    }
    case 'boutons':
      return `<div class="b-boutons">${b.boutons.map((x, n) => lien(x.lien, inl(x.texte), n === 0 && b.boutons.length > 1 ? 'btn btn-plein' : 'btn')).join('')}</div>`;
    case 'video': {
      const src = (b.src || '').replace('youtube.com/embed', 'youtube-nocookie.com/embed');
      return `<div class="b-video"><iframe src="${attr(src)}" title="${attr(b.titre || 'Vidéo')}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
    }
    case 'separateur':
      return '<hr class="b-sep">';
    case 'encadre':
      return `<aside class="b-encadre prose${b.couleur && b.couleur !== 'doux' ? ' e-' + attr(b.couleur) : ''}">${ancrer(typo(b.html))}</aside>`;
    case 'colonnes': {
      const cols = (b.colonnes || []).filter(Boolean);
      return `<div class="b-colonnes c${cols.length}${b.proportions && cols.length === 2 ? ' p-' + attr(b.proportions) : ''}">${cols.map((c) => `<div class="col">${blocs(c.blocs, ctx)}</div>`).join('')}</div>`;
    }
    case 'cartes':
      return `<div class="b-tuiles">${(b.cartes || []).map((i) => {
        const c = `${i.src ? image(i.src, i.alt || '') : ''}<span class="t-corps">${i.titre ? `<strong>${inl(i.titre)}</strong>` : ''}${i.texte ? `<span>${inl(i.texte)}</span>` : ''}</span>`;
        return i.lien ? lien(i.lien, c, 'tuile') : `<div class="tuile">${c}</div>`;
      }).join('')}</div>`;
    case 'faq':
      return `<div class="b-faq">${b.titre ? `<h2>${inl(b.titre)}</h2>` : ''}${(b.questions || []).map((x) => `<details><summary>${inl(x.q)}</summary><div class="prose">${typo(x.r)}</div></details>`).join('')}</div>`;
    case 'fichier': {
      const ext = (String(b.src || '').split('.').pop() || '').toUpperCase().slice(0, 4);
      return `<div class="b-fichier">${lien(b.src, `<span class="f-ic">${ext || 'FICHIER'}</span><span class="f-txt"><strong>${inl(b.titre || b.nom || 'Télécharger')}</strong><span>${b.taille ? esc(b.taille) + ' · ' : ''}Télécharger</span></span>`, 'f-lien', 'download')}</div>`;
    }
    case 'contact': {
      const pers = (b.personnes || []).map((p) => `<div class="ct-pers">${p.photo ? image(p.photo, p.nom, { cls: 'ct-photo' }) : ''}<div><strong>${inl(p.nom)}</strong>${p.role ? `<span class="ct-role">${inl(p.role)}</span>` : ''}${p.email ? lien('mailto:' + p.email, esc(p.email)) : ''}${p.telephone ? lien('tel:' + p.telephone.replace(/[^+\d]/g, ''), esc(p.telephone)) : ''}</div></div>`).join('');
      const l = b.lieu && (b.lieu.nom || b.lieu.adresse) ? `<div class="ct-lieu">${icone('lieu', 20)}<div><strong>${inl(b.lieu.nom || '')}</strong>${b.lieu.adresse ? `<span>${inl(b.lieu.adresse)}</span>` : ''}${lien('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([b.lieu.nom, b.lieu.adresse].filter(Boolean).join(', ')), 'Itinéraire →')}</div></div>` : '';
      return `<div class="b-contact">${b.titre ? `<h2>${inl(b.titre)}</h2>` : ''}<div class="ct-grille">${pers}${l}</div></div>`;
    }
    case 'integration': {
      const u = String(b.url || '');
      let src = '', h = 520, t = b.titre || 'Contenu intégré';
      const yt = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/), pl = u.match(/[?&]list=([\w-]+)/);
      if (yt || pl) return bloc({ type: 'video', src: pl && !/[?&]v=/.test(u) ? 'https://www.youtube.com/embed/videoseries?list=' + pl[1] : 'https://www.youtube.com/embed/' + yt[1], titre: b.titre }, ctx);
      if (/helloasso\.com/.test(u)) return appel({ lien: pageHelloAsso(u), titre: b.titre || 'Paiement en ligne', bouton: 'Ouvrir le formulaire' });
      else if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/.test(u)) { src = /\/embed/.test(u) ? u : 'https://maps.google.com/maps?q=' + encodeURIComponent(b.adresse || u) + '&output=embed'; h = 380; t = b.titre || 'Plan'; }
      else if (/^https:\/\//.test(u)) src = u;
      if (!src) return '';
      return `<div class="b-integration"><iframe src="${attr(src)}" title="${attr(t)}" loading="lazy" style="height:${+b.hauteur || h}px" allowfullscreen></iframe></div>`;
    }
    case 'reutilisable': {
      const r = (ctx.reutilisables || {})[b.ref];
      return r ? blocs(r.blocs, ctx) : '';
    }
    case 'intertitre':
      if (b.surtitre) return `<div class="b-section" id="${attr(b.ancre || ancre(b.texte))}"><span class="surtitre-s">${inl(b.surtitre)}</span><h2 class="b-intertitre">${inl(b.texte)}</h2></div>`;
      return `<h2 class="b-intertitre" id="${ancre(b.texte)}">${inl(b.texte)}</h2>`;
    case 'entete':
      return `<header class="b-entete"><div class="be-int"><div class="be-texte">${b.surtitre ? `<span class="surtitre-s">${inl(b.surtitre)}</span>` : ''}<h1>${inl(b.titre || ctx.titrePage || '')}</h1>${b.citation ? `<p class="be-citation">« ${inl(b.citation.replace(/^[«"\s]+|[»"\s]+$/g, ''))} »</p>${b.reference ? `<span class="be-ref">${inl(b.reference)}</span>` : ''}` : ''}${b.texte ? `<p class="be-chapeau">${inl(b.texte)}</p>` : ''}${(b.boutons || []).length ? `<p class="be-boutons">${b.boutons.map((x, n) => lien(x.lien, inl(x.texte), n === 0 ? 'btn btn-plein' : 'btn')).join('')}</p>` : ''}</div>${b.image ? `<div class="be-image">${image(b.image, b.alt || '', { lazy: false })}</div>` : ''}</div></header>`;
    case 'chiffre':
      return `<div class="b-chiffre"><b>${inl(b.valeur)}</b>${b.texte ? `<p>${inl(b.texte)}</p>` : ''}</div>`;
    case 'chiffres':
      return `<div class="b-chiffres n${Math.min((b.items || []).length, 4)}">${(b.items || []).map((x) => `<div><b>${inl(x.valeur)}</b><span>${inl(x.texte)}</span></div>`).join('')}</div>`;
    case 'etapes':
      return `<div class="b-etapes"><ol class="n${Math.min((b.items || []).length, 6)}">${(b.items || []).map((x, n) => `<li><span class="et-n">${inl((b.prefixe || 'Étape') + ' ' + (n + 1))}</span><strong>${inl(x.titre)}</strong>${x.texte ? `<span class="et-t">${inl(x.texte)}</span>` : ''}</li>`).join('')}</ol>${b.note ? `<p class="et-note">${inl(b.note)}</p>` : ''}</div>`;
    case 'programme': {
      // Frise de rencontres datées : la prochaine est mise en avant et les passées grisées (par site.js, à l'ouverture de la page).
      const it = (b.items || []).filter((x) => x && (x.date || x.titre)).slice().sort((a, c) => String(a.date || '').localeCompare(String(c.date || '')));
      if (!it.length) return '';
      const MOIS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
      // Frise historique (b.historique) : l'année en grand, rien n'est grisé ; la date peut être « 1989 », « 2021-09 » ou « 1989-04-16 ».
      const H = !!b.historique, MOISL = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
      const jour = (d) => {
        if (H) { const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(d || ''); return m ? `<span class="pg-j">${m[1]}</span><span class="pg-m">${m[3] ? (+m[3] === 1 ? '1er' : +m[3]) + ' ' : ''}${m[2] ? MOISL[+m[2] - 1] : ''}</span>` : ''; }
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? `<span class="pg-j">${+m[3]}</span><span class="pg-m">${MOIS[+m[2] - 1]} ${m[1]}</span>` : '';
      };
      const pts = (x) => (Array.isArray(x.points) ? x.points : String(x.points || '').split('\n')).map((t) => t.trim()).filter(Boolean);
      return `<div class="b-prog${H ? ' pg-hist' : ''}" data-programme${H ? '="histoire"' : ''}${b.ancre ? ` id="${attr(b.ancre)}"` : ''}><button type="button" class="pg-fl pg-g" aria-label="${H ? 'Étapes' : 'Rencontres'} précédentes" hidden>‹</button><ol class="pg-rail">${it.map((x, n) => `<li class="pg-c" data-date="${attr(x.date || '')}"><span class="pg-point" aria-hidden="true"></span><div class="pg-date">${jour(x.date)}</div><div class="pg-carte">${H && !b.prefixe ? '' : `<span class="pg-n">${inl((b.prefixe || 'Rencontre') + ' ' + (n + 1))}</span>`}${H ? '' : '<span class="pg-badge" hidden>Prochaine rencontre</span>'}<strong>${inl(x.titre || '')}</strong>${pts(x).length === 1 ? `<p class="pg-p">${inl(pts(x)[0])}</p>` : pts(x).length ? `<ul>${pts(x).map((t) => `<li>${inl(t)}</li>`).join('')}</ul>` : ''}</div></li>`).join('')}</ol><button type="button" class="pg-fl pg-d" aria-label="${H ? 'Étapes' : 'Rencontres'} suivantes" hidden>›</button>${b.note ? `<p class="pg-note">${inl(b.note)}</p>` : ''}</div>`;
    }
    case 'ouverture': {
      // Ouverture de l'église : plages assurées par les bénévoles (b.plages, sinon celles du bloc de la page Veille orante)
      // + offices lus dans l'agenda Google par liturgie.js. Modes : « grille » (semaine) ou « encart » (ouverte maintenant ?).
      const plages = plagesOuverture(b);
      const mode = b.mode === 'encart' ? 'encart' : 'grille';
      const donnees = attr(JSON.stringify({ mode, plages, lien: b.lien || '/horaires/#ouverture' }));
      const tableau = plages.length ? `<table><tbody>${JOURS_OUV.filter((j) => plages.some((x) => x.jour === j)).map((j) => `<tr><th>${j[0].toUpperCase() + j.slice(1)}</th><td>${plages.filter((x) => x.jour === j).map((x) => `${hOuv(x.debut)} – ${hOuv(x.fin)}`).join(' · ')}</td></tr>`).join('')}</tbody></table>` : '';
      if (mode === 'encart') return `<div class="b-ouv-encart" data-ouverture="${donnees}"${b.ancre ? ` id="${attr(b.ancre)}"` : ''} hidden></div>`;
      return `<section class="b-ouv" data-ouverture="${donnees}"${b.ancre ? ` id="${attr(b.ancre)}"` : ''}>${b.titre ? `<h2>${inl(b.titre)}</h2>` : ''}${b.texte ? `<p class="ouv-intro">${inl(b.texte)}</p>` : ''}<div class="ouv-legende"><span class="ouv-l ouv-l-off">Offices : messes, laudes, vêpres, adoration, chapelet, confessions</span><span class="ouv-l ouv-l-ben">Église ouverte grâce aux bénévoles</span></div><div class="ouv-nav"><button type="button" class="btn" data-ouv-prec aria-label="Semaine précédente">‹</button><strong class="ouv-semaine" aria-live="polite"></strong><button type="button" class="btn" data-ouv-suiv aria-label="Semaine suivante">›</button></div><div class="ouv-corps"><div class="prose ouv-repli"><p>Ouverture assurée par les bénévoles, en plus des offices :</p>${tableau}</div></div></section>`;
    }
    case 'pictos':
      return `<div class="b-pictos n${Math.min((b.items || []).length, 4)}">${(b.items || []).map((x) => `<div class="pc"><span class="pc-ic">${icone(x.icone || 'croix', 22)}</span>${x.titre ? `<h3>${inl(x.titre)}</h3>` : ''}${x.texte ? `<p>${inl(x.texte)}</p>` : ''}</div>`).join('')}</div>`;
    case 'citation':
      return `<figure class="b-citation"><blockquote>${inl(b.texte)}</blockquote>${b.auteur ? `<figcaption>${inl(b.auteur)}</figcaption>` : ''}</figure>`;
    case 'bandeau':
      return `<section class="b-bandeau"${b.ancre ? ` id="${attr(b.ancre)}"` : ''}><div class="bb-int">${b.surtitre ? `<span class="surtitre-s">${inl(b.surtitre)}</span>` : ''}${b.titre ? `<h2>${inl(b.titre)}</h2>` : ''}${b.texte ? `<p class="bb-texte">${inl(b.texte)}</p>` : ''}${(b.choix || []).length ? `<div class="bb-choix n${Math.min(b.choix.length, 3)}">${b.choix.map((x) => `<div class="bb-c">${x.titre ? `<h3>${inl(x.titre)}</h3>` : ''}${x.texte ? `<p>${inl(x.texte)}</p>` : ''}${x.bouton ? lien(x.lien || '#', inl(x.bouton), 'btn btn-or') : ''}</div>`).join('')}</div>` : ''}</div></section>`;
    case 'html':
      return `<div class="b-html">${b.css ? `<style>${String(b.css).replace(/<\/style/gi, '')}</style>` : ''}${b.html || ''}</div>`;
    case 'formulaire':
      return formulaire(b, ctx);
    case 'appel':
      return appel(b);
    case 'evenement': {
      // b.agenda / b.veille : titres de l'agenda en clair (éditeur) ; b.motif / b.annexe : expressions régulières.
      // Encart « prochaine date » lu dans l'agenda Google (liturgie.js) : premier événement dont le titre commence par b.motif ;
      // b.annexe : un second événement à signaler (ex. la retraite), cherché dans les 30 jours avant.
      const d = attr(JSON.stringify({ m: b.motif || motifAgenda(b.agenda), a: b.annexe || motifAgenda(b.veille), at: b.annexe_titre || b.veille || '' }));
      return `<section class="b-evt" data-evenement="${d}"${b.ancre ? ` id="${attr(b.ancre)}"` : ''}><span class="evt-ic">${icone(b.icone || 'horloge', 24)}</span><div class="evt-corps"><span class="surtitre-s">${inl(b.surtitre || 'Prochaine date')}</span><h3>${inl(b.titre || '')}</h3><p class="evt-date">${inl(b.sinon || 'Date annoncée prochainement')}</p><p class="evt-annexe" hidden></p></div></section>`;
    }
    case 'prochaines': {
      const q = b.recherche || (b.motifs || [])[0] || '';
      return `<section class="b-prochaines" data-prochaines="${attr(JSON.stringify(b.motifs || []))}" hidden aria-label="${attr(b.titre || 'Prochaines dates')}">${b.titre === '' ? '' : `<h2>${inl(b.titre || 'Prochaines dates')}</h2>`}${b.note ? `<p class="pd-note">${inl(b.note)}</p>` : ''}<div class="pd-jours"></div><div class="pd-pied"><button type="button" class="btn pd-plus" hidden>Afficher plus</button>${lien('/horaires/?q=' + encodeURIComponent(q.replace(/[\^$\\]|\\b/g, '')), 'Voir tout dans l\'agenda →')}</div></section>`;
    }
    case 'audio':
      return audio(b, ctx);
    case 'agenda':
      return '<div class="b-agenda" data-agenda><p class="ev-info">Chargement de l\'agenda…</p></div><noscript><p>L\'agenda a besoin de JavaScript.</p></noscript>';
    case 'articles':
      return '';
    default:
      return '';
  }
}
export const blocs = (liste, ctx) => (liste || []).map((b) => bloc(b, ctx)).join('\n');

// ---------- sons (podcasts, contes) : bloc « Audio » ; lu par le lecteur du site (statique/lecteur.js) ----------
export const dureeCourte = (s) => { s = Math.round(+s || 0); if (!s) return ''; const m = Math.round(s / 60); return m < 1 ? s + ' s' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''); };
/** Épisodes visibles d'une série, dans l'ordre de la série (numérotés : du premier au dernier ; sinon le plus récent d'abord). */
// Un épisode daté n'est visible qu'à partir de sa date (heure de Paris) et, s'il en a une, de son heure (« heure » : "23:59").
// Le site est reconstruit chaque heure (et aux heures prévues dans .github/workflows) : l'épisode apparaît à la première construction qui suit.
const maintenantParis = (d) => d.toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 16);   // « 2026-12-24 23:59 »
export function episodesVisibles(serie, maintenant = new Date()) {
  const ici = maintenantParis(maintenant);
  const l = (serie.episodes || []).map((e, n) => ({ ...e, n: n + 1 })).filter((e) => e.src && !e.masque && (!e.date || `${e.date} ${/^\d\d:\d\d$/.test(e.heure || '') ? e.heure : '00:00'}` <= ici));
  return serie.ordre === 'recent' ? l.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || b.n - a.n) : l;
}
export const adresseSerie = (serie) => `/audios/${serie.id}/`;
export const adresseEpisode = (serie, e) => adresseSerie(serie) + '#e-' + e.id;
const urlAbs = (ctx, img) => (img ? (/^https?:/.test(img) ? img : (ctx.site.url || '') + img) : '');
/** Séries qui ont au moins un épisode visible. */
export const seriesVisibles = (ctx) => ((ctx.sons || {}).series || []).filter((s) => episodesVisibles(s).length);
/** Podcasts amis (lus dans leur flux à la construction : outils/flux.mjs), puis toutes les séries. */
export const amisCharges = (ctx) => (ctx.sons || {}).amisCharges || [];
const toutesSeries = (ctx) => [...((ctx.sons || {}).series || []), ...amisCharges(ctx)];
const PLATEFORMES = [['spotify', 'Spotify'], ['apple', 'Apple Podcasts'], ['deezer', 'Deezer'], ['youtube', 'YouTube'], ['site', 'Site du podcast']];
const boutonsPlateformes = (a) => {
  const l = PLATEFORMES.map(([k, t]) => [(a.liens || {})[k] || (k === 'site' ? a.site : ''), t]).filter(([u]) => /^https:\/\//.test(u || ''));
  const ici = (a.episodes || []).length > 0;   // sans épisodes repris, on écoute chez eux : premier bouton mis en avant
  return l.length ? `<div class="au-plateformes"><span>${ici ? 'Aussi sur' : 'Écouter sur'}</span>${l.map(([u, t], i) => lien(u, esc(t), 'btn au-pf' + (!ici && i === 0 ? ' btn-plein' : ''))).join('')}</div>` : '';
};
const court = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };
const imgSerie = (src, cls) => (/^https?:/.test(src) ? `<img src="${attr(src)}" alt="" loading="lazy" decoding="async" class="${cls}">` : image(src, '', { cls }));
const paragraphes = (t) => String(t || '').split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join('');
const carteSerie = (s, ctx, court = false) => {
  const n = s.ami ? s.episodes.length : episodesVisibles(s).length;
  const img = s.image ? (/^https?:/.test(s.image) ? `<img src="${attr(s.image)}" alt="" loading="lazy" decoding="async" class="au-s-img">` : image(s.image, '', { cls: 'au-s-img' })) : '<span class="au-s-img au-s-vide" aria-hidden="true">✠</span>';
  const sur = s.ami ? 'Podcast ami' + (n ? ` · ${n} épisode${n > 1 ? 's' : ''}` : '') : `${n} épisode${n > 1 ? 's' : ''}`;
  return lien(adresseSerie(s), `${img}<span class="au-s-corps"><span class="au-sur">${sur}</span><strong>${inl(court ? String(s.titre).replace(/^Chemin de Croix — (?=\S)/, '') : s.titre)}</strong>${s.auteurs ? `<span class="au-s-aut">${esc(s.auteurs)}</span>` : ''}${s.description ? `<span class="au-s-desc">${esc(s.description)}</span>` : ''}</span>`, 'au-serie' + (s.ami ? ' au-ami' : ''));
};

// ---------- thèmes des séries (champ « theme » de chaque série, choisi dans l'éditeur) ----------
export const THEMES_AUDIO = [
  ['contes', 'Contes', 'Des histoires à écouter en famille, pour la veillée ou la route.'],
  ['chemins-de-croix', 'Chemins de croix', 'Suivre Jésus du prétoire au tombeau, station après station.'],
  ['neuvaines', 'Neuvaines', 'Neuf jours de prière, pour se préparer à une fête ou confier une intention.'],
  ['chapelets-et-rosaires', 'Chapelets et rosaires', 'Méditer les mystères de la vie du Christ avec Marie.'],
  ['avec-marie', 'Avec Marie', 'Lettres, méditations et prières pour vivre auprès de la Vierge Marie.'],
];
// Thème d'une série : son champ « theme », sinon deviné d'après son identifiant
export function themeSerie(s) {
  if (s.theme && THEMES_AUDIO.some(([k]) => k === s.theme)) return s.theme;
  const id = s.id || '';
  if (/^chemin-de-croix/.test(id)) return 'chemins-de-croix';
  if (/^neuvaine/.test(id)) return 'neuvaines';
  if (/^(rosaire|chapelet)/.test(id)) return 'chapelets-et-rosaires';
  if (/^(lettres-a-marie|un-mois-avec)/.test(id)) return 'avec-marie';
  if (/noel|conte/.test(id)) return 'contes';
  return 'autres';
}
export const adresseTheme = (k) => `/audios/${k}/`;
export function themesAudio(ctx) {
  const series = seriesVisibles(ctx);
  const l = THEMES_AUDIO.map(([k, t, d]) => ({ id: k, titre: t, description: d, series: series.filter((s) => themeSerie(s) === k) }));
  l.push({ id: 'autres-series', titre: 'Autres séries', description: '', series: series.filter((s) => themeSerie(s) === 'autres') });
  return l.filter((x) => x.series.length);
}

// ---------- « À écouter en ce moment » : séries ou thèmes mis en avant selon la date ----------
// Chaque règle : [série ou « theme:… », priorité (0 = d'abord), (année, Pâques, 1er dimanche de l'Avent) → [début, fin]]
const J = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const plus = (d, n) => new Date(d.getTime() + n * 864e5);
function paques(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
  return J(y, mois, jour);
}
const avent = (y) => { const n = J(y, 12, 25); return plus(n, -(n.getUTCDay() || 7) - 21); };
const fixe = (m1, d1, m2, d2) => (y) => [J(y, m1, d1), J(y, m2, d2)];
const UNE = [
  ['neuvaine-saint-joseph', 0, fixe(3, 10, 3, 19)],
  ['neuvaine-saint-joseph-artisan-de-paix', 0, fixe(4, 22, 5, 1)],
  ['neuvaine-misericorde-divine', 0, (y, P) => [plus(P, -2), plus(P, 7)]],
  ['chapelet-de-la-misericorde', 1, (y, P) => [plus(P, -2), plus(P, 7)]],
  ['neuvaine-sainte-marie-madeleine', 0, fixe(7, 13, 7, 22)],
  ['neuvaine-assomption', 0, fixe(8, 6, 8, 15)],
  ['le-noel-de-saint-louis', 0, (y, P, A) => [A, J(y + 1, 1, 6)]],
  ['rosaire-avent', 1, (y, P, A) => [A, J(y, 12, 24)]],
  ['rosaire-sainte-odile', 1, fixe(12, 6, 12, 13)],
  ['rosaire-notre-dame-de-pontmain', 1, fixe(1, 10, 1, 17)],
  ['rosaire-notre-dame-de-lourdes', 1, fixe(2, 1, 2, 11)],
  ['rosaire-careme', 1, (y, P) => [plus(P, -46), plus(P, -1)]],
  ['theme:chemins-de-croix', 1, (y, P) => [plus(P, -46), plus(P, -1)]],
  ['rosaire-avec-saint-joseph', 2, fixe(3, 10, 3, 19)],
  ['rosaire-misericorde', 2, (y, P) => [plus(P, -2), plus(P, 7)]],
  ['theme:avec-marie', 2, fixe(5, 1, 5, 31)],
  ['un-mois-avec-le-je-vous-salue-marie', 1, fixe(5, 1, 5, 31)],
  ['rosaire-doux-coeur-de-marie', 1, (y, P) => [plus(P, 62), plus(P, 69)]],
  ['rosaire-perpetuel-secours', 1, fixe(6, 20, 6, 27)],
  ['rosaire-sainte-marie-madeleine', 2, fixe(7, 13, 7, 22)],
  ['rosaire-notre-dame-des-douleurs', 1, fixe(9, 8, 9, 15)],
  ['rosaire-notre-dame-de-la-salette', 1, fixe(9, 12, 9, 19)],
  ['chapelet-de-saint-michel', 1, fixe(9, 22, 9, 29)],
  ['theme:chapelets-et-rosaires', 2, fixe(10, 1, 10, 31)],
  ['rosaire-saint-carlo-acutis', 1, fixe(10, 5, 10, 12)],
  ['rosaire-medaille-miraculeuse', 1, fixe(11, 20, 11, 27)],
  ['rosaire-saint-charles-de-foucauld', 1, fixe(11, 24, 12, 1)],
  ['rosaire-christ-roi', 1, (y, P, A) => [plus(A, -13), plus(A, -7)]],
];
function blocUne(ctx) {
  const series = seriesVisibles(ctx), themes = themesAudio(ctx), an = new Date().getFullYear(), iso = (d) => d.toISOString().slice(0, 10);
  const cartes = UNE.map(([cle, prio, f]) => {
    const per = [];
    for (let y = an - 1; y <= an + 12; y++) { const [a, b] = f(y, paques(y), avent(y)); per.push(iso(a) + ':' + iso(b)); }
    let h = '';
    if (cle.startsWith('theme:')) {
      const t = themes.find((x) => x.id === cle.slice(6)); if (!t) return '';
      h = lien(adresseTheme(t.id), `${imgSerie(t.series[0].image, 'au-une-img')}<span><span class="au-sur">${t.series.length} séries</span><strong>${inl(t.titre)}</strong></span>`, 'au-une-c');
    } else {
      const s = series.find((x) => x.id === cle); if (!s) return '';
      const n = episodesVisibles(s).length;
      h = lien(adresseSerie(s), `${s.image ? imgSerie(s.image, 'au-une-img') : '<span class="au-une-img au-s-vide">✠</span>'}<span><span class="au-sur">${n} épisode${n > 1 ? 's' : ''}</span><strong>${inl(s.titre)}</strong></span>`, 'au-une-c');
    }
    return h.replace(/^<a /, `<a data-periodes="${per.join(',')}" data-prio="${prio}" hidden `);
  }).filter(Boolean);
  if (!cartes.length) return '';
  return `<section class="au-une" data-une hidden aria-labelledby="t-une"><h2 id="t-une" class="au-h">À écouter en ce moment</h2><div class="au-une-l">${cartes.join('')}</div></section>`;
}

// ---------- rayon défilant ----------
const FLECHES = (id) => `<span class="au-fl"><button type="button" class="au-fl-b" data-defile="-1" aria-controls="${id}" aria-label="Précédents"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="au-fl-b" data-defile="1" aria-controls="${id}" aria-label="Suivants"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></span>`;
function rayon(id, titre, liste, ctx, { tout, intro } = {}) {
  return `<section class="au-ray" aria-labelledby="t-${id}"><div class="au-ray-t"><h2 id="t-${id}" class="au-h">${inl(titre)} <span class="au-nb">${liste.length}</span></h2>${tout ? lien(tout, 'Tout voir <span aria-hidden="true">→</span>', 'au-tout') : ''}${liste.length > 2 ? FLECHES('r-' + id) : ''}</div>${intro ? `<p class="au-amis-intro">${inl(intro)}</p>` : ''}<div class="au-rayon" id="r-${id}" data-rayon>${liste.map((s) => carteSerie(s, ctx, true)).join('')}</div></section>`;
}

// ---------- page /audios/ : en ce moment, derniers épisodes, puis un rayon par thème ----------
export function pageAudios(ctx) {
  const series = seriesVisibles(ctx), P = (ctx.sons || {}).page || {};
  ctx.titrePage = P.titre || 'Audios';
  const derniers = series.flatMap((s) => episodesVisibles(s).map((e) => ({ s, e }))).filter((x) => x.e.date)
    .sort((a, b) => String(b.e.date).localeCompare(String(a.e.date)) || b.e.n - a.e.n)
    .filter((x, i, l) => l.findIndex((y) => y.s.id === x.s.id) === i).slice(0, 5);   // un seul épisode par série
  const IC = '<svg class="au-ic-j" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><svg class="au-ic-p" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
  const pistes = derniers.map(({ s, e }) => ({ id: e.id, t: e.titre, s: s.titre, src: e.src, d: Math.round(+e.duree || 0), img: urlAbs(ctx, s.image) }));
  const blocDerniers = derniers.length ? `<section class="b-audio au-derniers" data-sons="${attr(JSON.stringify({ pistes }))}" aria-labelledby="t-derniers">
<h2 id="t-derniers" class="au-h">Dernières parutions</h2>
<ol class="au-liste">${derniers.map(({ s, e }, i) => `<li class="au-ep"><button type="button" class="au-jouer" data-i="${i}" aria-label="Écouter « ${attr(e.titre)} »">${IC}</button><div class="au-ep-t"><strong>${inl(e.titre)}</strong><span class="au-meta">${lien(adresseSerie(s), inl(s.titre))} · ${esc([dureeCourte(e.duree), dateLongue(e.date)].filter(Boolean).join(' · '))}</span><span class="au-prog" aria-hidden="true"><i></i></span></div><button type="button" class="au-partager" data-url="${attr((ctx.site.url || '') + adresseEpisode(s, e))}" data-titre="${attr(e.titre)}" aria-label="Partager « ${attr(e.titre)} »" title="Partager"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg></button></li>`).join('')}</ol></section>` : '';
  const amis = amisCharges(ctx);
  const themes = themesAudio(ctx);
  const rayons = (themes.length ? themes.map((t) => rayon(t.id, t.titre, t.series, ctx, { tout: t.series.length > 4 ? adresseTheme(t.id) : '' })).join('') : amis.length ? '' : '<p class="ev-info">Les premiers enregistrements arrivent bientôt.</p>')
    + (amis.length ? `<div class="au-amis">${rayon('amis', P.titreAmis || 'Podcasts amis', amis, ctx, { intro: P.introAmis || 'Des podcasts que nous aimons et que nous vous recommandons.' })}</div>` : '');
  const sommaire = themes.length > 1 ? `<nav class="au-themes" aria-label="Thèmes">${themes.map((t) => lien(adresseTheme(t.id), `${inl(t.titre)} <span>${t.series.length}</span>`, 'au-theme')).join('')}${amis.length ? lien('#t-amis', `${inl(P.titreAmis || 'Podcasts amis')} <span>${amis.length}</span>`, 'au-theme') : ''}</nav>` : '';
  const corps = `<div class="conteneur">${filAriane(ctx.site, 'paroisse', P.titre || 'Audios')}<h1>${inl(P.titre || 'Audios')}</h1><p class="chapeau">${inl(P.chapeau || 'Podcasts, contes et enseignements de la paroisse, à écouter ici ou sur votre téléphone, même écran éteint.')}</p>${sommaire}<div class="au-haut">${blocUne(ctx)}<div class="au-derniers-l">${P.derniers === false ? '' : blocDerniers}</div></div>${rayons}</div>`;
  return gabarit({ site: ctx.site, titre: P.titre || 'Audios', description: P.chapeau || 'Podcasts, contes et enseignements de la paroisse La Croix glorieuse à écouter en ligne.', chemin: ctx.chemin, corps, actif: 'paroisse' });
}

// ---------- page d'un thème : /audios/<thème>/ ----------
export function pageThemeAudio(t, ctx) {
  ctx.titrePage = t.titre;
  const r = ctx.site.menu.find((m) => m.id === 'paroisse');
  const ariane = `<nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a>${r ? ` › ${lien(r.lien, inl(r.titre))}` : ''} › <a href="/audios/">Audios</a> › <span aria-current="page">${inl(t.titre)}</span></nav>`;
  const corps = `<div class="conteneur">${ariane}<h1>${inl(t.titre)}</h1>${t.description ? `<p class="chapeau">${inl(t.description)}</p>` : ''}<div class="au-series">${t.series.map((s) => carteSerie(s, ctx, true)).join('')}</div><p><a class="btn" href="/audios/">Tous les audios</a></p></div>`;
  return gabarit({ site: ctx.site, titre: t.titre + ' · Audios', description: `${t.titre} à écouter : ${t.series.length} séries — ${ctx.site.nom}`, chemin: ctx.chemin, corps, actif: 'paroisse', image: t.series[0].image });
}

// ---------- page d'une série : /audios/<série>/ ----------
export function pageSerieAudio(serie, ctx) {
  ctx.titrePage = serie.titre;
  if (serie.ami) return pageAmi(serie, ctx);
  const r = ctx.site.menu.find((m) => m.id === 'paroisse');
  const ariane = `<nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a>${r ? ` › ${lien(r.lien, inl(r.titre))}` : ''} › <a href="/audios/">Audios</a> › <span aria-current="page">${inl(serie.titre)}</span></nav>`;
  const corps = `<div class="conteneur etroit">${ariane}<h1>${inl(serie.titre)}</h1>${audio({ type: 'audio', serie: serie.id, titre: '', nombre: 1000 }, ctx)}<p><a class="btn" href="/audios/">Toutes les séries</a></p></div>`;
  return gabarit({ site: ctx.site, titre: serie.titre, description: serie.description || `${serie.titre} : épisodes à écouter — ${ctx.site.nom}`, chemin: ctx.chemin, corps, actif: 'paroisse', image: serie.image });
}

// ---------- page d'un podcast ami : /audios/<podcast>/ ----------
function pageAmi(a, ctx) {
  const r = ctx.site.menu.find((m) => m.id === 'paroisse');
  const ariane = `<nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a>${r ? ` › ${lien(r.lien, inl(r.titre))}` : ''} › <a href="/audios/">Audios</a> › <span aria-current="page">${inl(a.titre)}</span></nav>`;
  const img = a.image ? (/^https?:/.test(a.image) ? `<img src="${attr(a.image)}" alt="" class="au-ami-img">` : image(a.image, '', { cls: 'au-ami-img', lazy: false })) : '';
  const tete = `<header class="au-ami-tete">${img}<div><span class="au-sur">Podcast ami</span><h1>${inl(a.titre)}</h1>${a.auteurs ? `<p class="au-ami-aut">par ${esc(a.auteurs)}</p>` : ''}${boutonsPlateformes(a)}</div></header>`;
  const desc = a.description ? `<div class="au-ami-desc">${paragraphes(a.description)}</div>` : '';
  // sans flux public : lecteur Spotify, chargé seulement au clic (pas de cookie Spotify avant)
  const sp = String((a.liens || {}).spotify || '').match(/open\.spotify\.com\/(show|episode)\/([A-Za-z0-9]+)/);
  const eps = a.episodes.length ? audio({ type: 'audio', serie: a.id, titre: '', nombre: 10, sansTete: true }, ctx)
    : sp ? `<div class="au-embed" data-embed="https://open.spotify.com/embed/${sp[1]}/${sp[2]}?utm_source=generator" data-titre="${attr(a.titre)}">
<div class="au-embed-voile"><svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M9.5 7.8v8.4l7-4.2z" fill="#fff"/></svg>
<strong>Écouter « ${esc(a.titre)} » ici</strong><span>Tous les épisodes, dans le lecteur de Spotify, sans compte.</span>
<button type="button" class="btn btn-plein au-embed-ok">Afficher le lecteur</button>
<label class="au-embed-retenir"><input type="checkbox"> Toujours afficher les lecteurs Spotify sur ce site</label>
<small>En l'affichant, vous acceptez que Spotify dépose ses propres cookies.</small></div></div>` : '';
  const credit = a.episodes.length ? `<p class="au-credit">Épisodes repris du flux public du podcast « ${esc(a.titre)} »${a.auteurs ? ', de ' + esc(a.auteurs) : ''}. Tous droits réservés à leurs auteurs.</p>` : '';
  const corps = `<div class="conteneur etroit">${ariane}${tete}${a.episodes.length ? desc + eps : eps + desc}${credit}<p><a class="btn" href="/audios/">Tous les audios</a></p></div>`;
  return gabarit({ site: ctx.site, titre: a.titre, description: (a.description || '').slice(0, 160) || `${a.titre} : podcast ami de la paroisse`, chemin: ctx.chemin, corps, actif: 'paroisse', image: /^https?:/.test(a.image || '') ? '' : a.image });
}

function audio(b, ctx) {
  const serie = toutesSeries(ctx).find((x) => x.id === b.serie);
  if (!serie) return '';
  const tous = serie.ami ? serie.episodes : episodesVisibles(serie), num = serie.ordre !== 'recent';
  const liste = b.episode ? tous.filter((e) => e.id === b.episode) : tous;
  if (!liste.length) return '';
  const img = b.image || serie.image || '';
  const descEp = (e) => (serie.ami ? esc(court(e.description, 220)) : inl(e.description));
  const piste = (e) => ({ id: e.id, t: e.titre, s: serie.titre, src: e.src, d: Math.round(+e.duree || 0), img: urlAbs(ctx, img) });
  const donnees = attr(JSON.stringify({ serie: serie.id, pistes: liste.map(piste) }));
  const meta = (e) => [num && !b.episode ? 'Épisode ' + e.n : '', dureeCourte(e.duree), e.date && !num ? dateLongue(e.date) : ''].filter(Boolean).join(' · ');
  const ic = '<svg class="au-ic-j" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><svg class="au-ic-p" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
  const IC_PART = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>';
  const partager = (e) => `<button type="button" class="au-partager" data-url="${attr((ctx.site.url || '') + adresseEpisode(serie, e))}" data-titre="${attr(e.titre)}" aria-label="Partager « ${attr(e.titre)} »" title="Partager">${IC_PART}</button>`;
  const secours = `<noscript>${liste.map((e) => `<p><a href="${attr(e.src)}">${inl(e.titre)}</a></p>`).join('')}</noscript>`;
  if (liste.length === 1) {
    const e = liste[0];
    return `<div class="b-audio au-seul" id="e-${attr(e.id)}" data-sons="${donnees}"><button type="button" class="au-jouer au-grand" data-i="0" aria-label="Écouter « ${attr(e.titre)} »">${ic}</button>${img ? imgSerie(img, 'au-img') : ''}<div class="au-ep-t"><span class="au-sur">${inl(serie.titre)}</span><strong>${inl(b.titre || e.titre)}</strong><span class="au-meta">${esc(meta(e))}</span>${e.description ? `<p>${descEp(e)}</p>` : ''}<span class="au-prog" aria-hidden="true"><i></i></span></div>${partager(e)}${secours}</div>`;
  }
  const max = Math.max(1, +b.nombre || 10), Tag = b.titre === '' ? '' : 'h2';
  return `<section class="b-audio" data-sons="${donnees}" aria-label="${attr(b.titre || serie.titre)}">
<div class="au-tete${b.sansTete ? ' au-tete-court' : ''}">${img && !b.sansTete ? imgSerie(img, 'au-img') : ''}<div class="au-info"><span class="au-sur">${num ? 'Série' : 'Podcast'} · ${liste.length} épisode${liste.length > 1 ? 's' : ''}</span>${Tag ? `<h2 class="au-titre">${inl(b.titre || serie.titre)}</h2>` : ''}${serie.description && !b.sansTete ? `<p class="au-desc">${serie.ami ? esc(court(serie.description, 260)) : inl(serie.description)}</p>` : ''}<button type="button" class="btn btn-plein au-lancer" data-i="0"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><span>${num ? 'Écouter depuis le début' : 'Écouter le dernier épisode'}</span></button></div></div>
<ol class="au-liste">${liste.map((e, i) => `<li class="au-ep" id="e-${attr(e.id)}"${i >= max ? ' hidden' : ''}><button type="button" class="au-jouer" data-i="${i}" aria-label="Écouter « ${attr(e.titre)} »">${ic}</button><div class="au-ep-t"><strong>${inl(e.titre)}</strong><span class="au-meta">${esc(meta(e))}</span>${e.description ? `<p>${descEp(e)}</p>` : ''}<span class="au-prog" aria-hidden="true"><i></i></span></div>${partager(e)}</li>`).join('')}</ol>
${liste.length > max ? `<button type="button" class="btn au-plus">${liste.length - max === 1 ? 'Afficher l\'autre épisode' : `Afficher les ${liste.length - max} autres épisodes`}</button>` : ''}${secours}
</section>`;
}

// ---------- bandeau d'avis (toutes les pages) ----------
function bandeau(site) {
  const b = site.bandeau;
  if (!b || !b.actif || !b.texte) return '<div class="bandeau" data-bandeau hidden></div>';
  const t = inl(b.texte);
  return `<div class="bandeau" data-bandeau${b.debut ? ` data-debut="${attr(b.debut)}"` : ''}${b.fin ? ` data-fin="${attr(b.fin)}"` : ''} hidden>${b.lien ? lien(b.lien, t) : t}</div>`;
}

// ---------- en-tête ----------
function entete(site, actif) {
  const nav = site.menu.map((r) => `
<li class="m-rub${actif === r.id ? ' actif' : ''}">
<button type="button" class="m-btn" aria-expanded="false" aria-controls="p-${r.id}">${inl(r.titre)}${icone('chevron', 14)}</button>
<div class="m-panneau" id="p-${r.id}" hidden>
<div class="m-int">
<div class="m-intro"><p class="m-titre">${inl(r.titre)}</p><p>${inl(r.description)}</p>${lien(r.lien, 'Voir toute la rubrique →', 'm-tout')}</div>
<div class="m-groupes">${r.groupes.map((g) => `<div class="m-groupe"><p class="m-gt">${inl(g.titre)}</p><ul>${g.liens.map((l) => `<li>${lien(l.lien, inl(l.titre))}</li>`).join('')}</ul></div>`).join('')}</div>
</div>
</div>
</li>`).join('');
  return `<a class="evitement" href="#contenu">Aller au contenu</a>
${bandeau(site)}
<header class="entete">
<div class="e-int">
<a class="logo" href="/">${image('/statique/logo.png', 'Accueil — La Croix glorieuse', { lazy: false })}<span><span class="l-nom">${inl(site.nom)}</span><span class="l-sous">${inl(site.sousTitre)}</span></span></a>
<nav class="menu" aria-label="Menu principal" id="menu">
<div class="m-mobile-haut">
<form class="m-recherche" action="/recherche/" role="search"><label class="vh" for="q-menu">Rechercher</label>${icone('loupe', 20)}<input id="q-menu" name="q" type="search" placeholder="Baptême, confession…"></form>
<div class="m-boutons">${site.boutons.map((b, i) => lien(b.lien, inl(b.titre), i ? 'btn btn-plein' : 'btn')).join('')}</div>
</div>
<ul class="m-liste">${nav}</ul>
</nav>
<div class="e-actions">
${lien('/recherche/', icone('loupe', 20) + '<span class="vh">Rechercher</span>', 'rond', 'aria-label="Rechercher"')}
${site.boutons.map((b, i) => lien(b.lien, inl(b.titre), i ? 'btn btn-plein e-bouton' : 'btn e-bouton')).join('')}
<button type="button" class="rond burger" aria-controls="menu" aria-expanded="false"><span class="b-ouvrir">${icone('menu', 22)}</span><span class="b-fermer">${icone('fermer', 22)}</span><span class="vh">Menu</span></button>
</div>
</div>
</header>`;
}


// ---------- formulaires ----------
// Brevo (lettre, CEA) : formulaire du site qui envoie à Brevo. Contact : message vers l'appli du secrétariat.
// Demandes (baptême, mariage, communion…) : l'essentiel seulement ; le secrétariat envoie ensuite le formulaire complet.
export const FORMULAIRES = {
  lettre: { nom: 'Lettre du dimanche', genre: 'brevo', optin: true, icone: 'courrier', titre: 'Recevoir la lettre du dimanche',
    intro: 'Chaque semaine, les annonces de la paroisse, les horaires et les rendez-vous à venir.', bouton: 'S\'inscrire',
    consentement: 'J\'accepte de recevoir les e-mails de la paroisse et j\'ai pris connaissance de la politique de confidentialité.',
    merci: 'Merci ! Votre inscription est confirmée : vous recevrez la prochaine lettre du dimanche.' },
  cea: { nom: 'Catéchisme élémentaire pour adultes (CEA)', genre: 'brevo', icone: 'livre', titre: 'S\'inscrire au catéchisme élémentaire pour adultes',
    intro: 'Laissez votre adresse e-mail : vous recevrez les informations et les dates du CEA.', bouton: 'S\'inscrire',
    consentement: 'J\'accepte que la paroisse utilise mon adresse e-mail pour m\'envoyer les informations du CEA.',
    merci: 'Merci ! Votre inscription au catéchisme élémentaire pour adultes est confirmée.' },
  question: { nom: 'Question à un prêtre', genre: 'question', icone: 'courrier', titre: 'Votre question',
    intro: 'Un prêtre de la paroisse vous répond personnellement, en général sous quelques jours.' },
  contact: { nom: 'Écrire au secrétariat', genre: 'contact', icone: 'courrier', titre: 'Écrire au secrétariat',
    intro: 'Le secrétariat vous répond par e-mail, en général sous quelques jours.' },
  bapteme: { nom: 'Baptême d\'un enfant', genre: 'demande', icone: 'eau', concerne: 'Prénom de l\'enfant', date: true, paroissien: true,
    titre: 'Demander le baptême de votre enfant', intro: 'Laissez-nous vos coordonnées : le secrétariat vous enverra par e-mail le formulaire complet.' },
  catechumene: { nom: 'Baptême d\'un adulte', genre: 'demande', icone: 'eau',
    titre: 'Demander le baptême', intro: 'Laissez-nous vos coordonnées : le secrétariat vous enverra par e-mail le formulaire complet, puis un prêtre vous recontactera.' },
  // fiances : prénom et nom de chacun (quatre cases) à la place de « Prénoms des fiancés » et de « Votre nom »
  mariage: { nom: 'Mariage', genre: 'demande', icone: 'anneaux', fiances: true, date: true, paroissien: true,
    titre: 'Demander le mariage', intro: 'Laissez-nous vos coordonnées : la paroisse vous recontactera, puis vous recevrez par e-mail un lien pour compléter votre dossier.' },
  premiere_communion: { nom: 'Première communion', genre: 'demande', icone: 'croix', concerne: 'Prénom de l\'enfant',
    titre: 'Inscrire votre enfant à la première communion', intro: 'Laissez-nous vos coordonnées : le secrétariat vous enverra par e-mail le formulaire d\'inscription.' },
  profession_foi: { nom: 'Profession de foi', genre: 'demande', icone: 'croix', concerne: 'Prénom de l\'enfant',
    titre: 'Inscrire votre enfant à la profession de foi', intro: 'Laissez-nous vos coordonnées : le secrétariat vous enverra par e-mail le formulaire d\'inscription.' },
  confirmation_jeune: { nom: 'Confirmation (jeunes)', genre: 'demande', icone: 'croix', concerne: 'Prénom du jeune', paroissien: true,
    reserve: 'La confirmation des jeunes est réservée aux paroissiens de La Croix glorieuse. Pour toute question, écrivez au secrétariat.',
    titre: 'Inscrire un jeune à la confirmation', intro: 'Laissez-nous vos coordonnées : le secrétariat vous enverra par e-mail le formulaire d\'inscription.' },
  cor_unum: { nom: 'Cor Unum', genre: 'demande', icone: 'coeur', cor: true,
    titre: 'S\'inscrire à Cor Unum', intro: 'Laissez-nous vos coordonnées : nous vous proposerons une fraternité.' },
  quarante_heures: { nom: 'Les 40 Heures', genre: 'quarante', icone: 'croix', titre: '', intro: '' },
  confirmand: { nom: 'Confirmation (adultes)', genre: 'demande', icone: 'croix', paroissien: true,
    titre: 'Demander la confirmation', intro: 'Laissez-nous vos coordonnées : le secrétariat vous enverra par e-mail le formulaire complet.' },
};
const PROFILS_COR = ['Catéchumène', 'Confirmand', 'Néophyte', 'Nouveau à la paroisse', 'Recommençant', 'Paroissien'];
export const OBJETS_CONTACT = ['Faire célébrer une messe', 'Baptême, mariage, sacrements', 'Catéchisme', 'Rendez-vous avec un prêtre', 'Musique sacrée', 'Autre'];
const PIEGE = (nom) => `<div class="fs-piege" aria-hidden="true"><label>Ne pas remplir<input name="${nom}" tabindex="-1" autocomplete="off"></label></div>`;
let nFs = 0;
function formulaireBrevo(f, b, site, pied) {
  const conf = (site.formulaires || {})[b.formulaire] || {};
  if (!conf.brevo) return '';
  const id = 'fs' + (++nFs);
  const titre = b.titre ?? f.titre, intro = b.intro ?? f.intro;
  if (pied) return `<form class="fs fs-brevo fs-pied" data-fs="brevo" data-action="${attr(conf.brevo)}"${f.optin ? ' data-optin' : ''} data-merci="${attr(f.merci)}" novalidate>
<p class="fs-pied-t"><strong>${inl(titre)}</strong>${inl(intro)}</p>
<div class="fs-ligne"><label class="vh" for="${id}">Adresse e-mail</label><input id="${id}" type="email" name="EMAIL" placeholder="Votre adresse e-mail" autocomplete="email" required><button class="btn btn-or" type="submit">${inl(f.bouton)}</button></div>
<label class="fs-case"><input type="checkbox" name="accord" required> <span>${inl(f.consentement)}</span></label>
${PIEGE('email_address_check')}<p class="fs-msg" role="status" hidden></p></form>`;
  return `<form class="fs fs-brevo" data-fs="brevo" data-action="${attr(conf.brevo)}"${f.optin ? ' data-optin' : ''} data-merci="${attr(b.merci || f.merci)}" novalidate>
<div class="fs-tete">${icone(f.icone, 26)}<div>${titre ? `<h2>${inl(titre)}</h2>` : ''}${intro ? `<p class="fs-intro">${inl(intro)}</p>` : ''}</div></div>
<div class="fs-champs"><div class="fs-ligne"><label class="vh" for="${id}">Adresse e-mail</label><input id="${id}" type="email" name="EMAIL" placeholder="Votre adresse e-mail" autocomplete="email" required><button class="btn btn-plein" type="submit">${inl(b.bouton || f.bouton)}</button></div>
<label class="fs-case"><input type="checkbox" name="accord" required> <span>${inl(f.consentement)}</span></label>
<p class="fs-note">Désinscription en un clic à tout moment. Votre adresse est transmise à Brevo, le service qui envoie nos e-mails.</p></div>
${PIEGE('email_address_check')}<p class="fs-msg" role="status" hidden></p></form>`;
}
const VEILLE_JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const VEILLE_MOMENTS = [['matin', 'Matin', 8 * 60, 12 * 60], ['apres-midi', 'Après-midi', 14 * 60, 18 * 60 + 30]];
const VEILLE_FREQ = ['Chaque semaine', 'Toutes les deux semaines', 'Une fois par mois', 'Ponctuellement'];
// Grille « Mes créneaux de veille » : une demi-journée où l'église est ouverte moins d'1 h est signalée « Besoin ».
function grilleVeille(b) {
  const min = (h) => { const [a, c] = h.split(':').map(Number); return a * 60 + c; };
  const plages = plagesOuverture({});
  const besoin = (j, d, fi) => plages.filter((x) => x.jour === j).reduce((t, x) => t + Math.max(0, Math.min(fi, min(x.fin)) - Math.max(d, min(x.debut))), 0) < 60;
  const cap = (j) => j[0].toUpperCase() + j.slice(1);
  let n = 0;
  const cases = VEILLE_MOMENTS.map(([k, l, d, fi]) => `<tr><th scope="row">${l}</th>${VEILLE_JOURS.map((j) => { const bz = besoin(j, d, fi); if (bz) n++; return `<td><label class="vg-case${bz ? ' vg-besoin' : ''}"><input type="checkbox" name="creneau" value="${cap(j)} ${l.toLowerCase()}"><span class="vg-sr">${cap(j)} ${l.toLowerCase()}</span>${bz ? '<em>Besoin</em>' : ''}</label></td>`; }).join('')}</tr>`).join('');
  return `<fieldset class="fs-large fs-veille"><legend>Mes créneaux de veille <span class="fs-req">*</span></legend>
<p class="fs-aide">Cochez les demi-journées où vous pourriez veiller (matin : 8 h – 12 h ; après-midi : 14 h – 18 h 30).${n ? ' Les cases marquées <strong>Besoin</strong> sont celles où l’église est aujourd’hui fermée.' : ''}</p>
<div class="vg-defile"><table class="vg"><thead><tr><td></td>${VEILLE_JOURS.map((j) => `<th scope="col"><span class="vg-long">${cap(j)}</span><span class="vg-court">${cap(j).slice(0, 3)}.</span></th>`).join('')}</tr></thead><tbody>${cases}</tbody></table></div></fieldset>
<fieldset class="fs-large fs-choix fs-freq"><legend>À quelle fréquence ? <span class="fs-req">*</span></legend>${VEILLE_FREQ.map((x) => `<label><input type="radio" name="frequence" value="${x}"> <span><strong>${x}</strong></span></label>`).join('')}</fieldset>`;
}
function formulaireContact(f, b, site) {
  const id = 'fs' + (++nFs), objet = b.objet || '';
  const objets = OBJETS_CONTACT.includes(objet) || !objet ? OBJETS_CONTACT : [objet, ...OBJETS_CONTACT];
  const titre = b.titre ?? f.titre, intro = b.intro ?? f.intro;
  return `<form class="fs fs-contact" data-fs="contact"${b.veille ? ' data-veille' : ''} data-url="${attr((site.secretariat || {}).script || '')}" novalidate>
<div class="fs-tete">${icone(f.icone, 26)}<div>${titre ? `<h2>${inl(titre)}</h2>` : ''}${intro ? `<p class="fs-intro">${inl(intro)}</p>` : ''}</div></div>
<div class="fs-champs"><div class="fs-grille">
<div><label for="${id}n">Nom et prénom <span class="fs-req">*</span></label><input id="${id}n" name="nom" autocomplete="name" required></div>
<div><label for="${id}e">E-mail <span class="fs-req">*</span></label><input id="${id}e" type="email" name="email" autocomplete="email" required></div>
<div><label for="${id}t">Téléphone <span class="fs-opt">(facultatif)</span></label><input id="${id}t" type="tel" name="telephone" autocomplete="tel"></div>
<div><label for="${id}o">Objet <span class="fs-req">*</span></label><select id="${id}o" name="objet" required><option value="">Choisir…</option>${objets.map((o) => `<option${o === objet ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></div>
${b.veille ? grilleVeille(b) : ''}<div class="fs-large"><label for="${id}m">Message ${b.veille ? '<span class="fs-opt">(facultatif)</span>' : '<span class="fs-req">*</span>'}</label><textarea id="${id}m" name="message" rows="${b.veille ? 4 : 6}"${b.veille ? '' : ' required'}></textarea></div>
</div>
<label class="fs-case"><input type="checkbox" name="consentement" required> <span>J'accepte que la paroisse La Croix glorieuse utilise ces informations uniquement pour répondre à mon message. <span class="fs-req">*</span></span></label>
${PIEGE('site_web')}<button class="btn btn-plein fs-envoyer" type="submit">Envoyer le message</button></div>
<p class="fs-msg" role="status" hidden></p></form>`;
}
function formulaireDemande(f, b, site) {
  const id = 'fs' + (++nFs);
  const titre = b.titre ?? f.titre, intro = b.intro ?? f.intro;
  return `<form class="fs fs-demande" data-fs="demande" data-formulaire="${attr(b.formulaire)}"${f.reserve ? ` data-reserve="${attr(f.reserve)}"` : ''} data-url="${attr((site.secretariat || {}).script || '')}" novalidate>
<div class="fs-tete">${icone(f.icone || 'formulaire', 26)}<div>${titre ? `<h2>${inl(titre)}</h2>` : ''}${intro ? `<p class="fs-intro">${inl(intro)}</p>` : ''}</div></div>
<div class="fs-champs"><div class="fs-grille">
${f.cor ? `<fieldset class="fs-large fs-choix"><legend>Je souhaite <span class="fs-req">*</span></legend><label><input type="radio" name="role" value="membre" checked> <span><strong>Rejoindre une fraternité</strong>comme membre</span></label><label><input type="radio" name="role" value="chef"> <span><strong>Être chef de fraternité</strong>accueillir et accompagner une fraternité</span></label></fieldset>
<div><label for="${id}p">Prénom <span class="fs-req">*</span></label><input id="${id}p" name="prenoms" autocomplete="given-name" required></div>
<div><label for="${id}n">Nom <span class="fs-req">*</span></label><input id="${id}n" name="nom" autocomplete="family-name" required></div>
<div><label for="${id}t">Téléphone <span class="fs-req">*</span></label><input id="${id}t" type="tel" name="telephone" autocomplete="tel" required></div>
<div><label for="${id}e">E-mail <span class="fs-req">*</span></label><input id="${id}e" type="email" name="email" autocomplete="email" required></div>
<div><label for="${id}r">Je suis <span class="fs-opt">(facultatif)</span></label><select id="${id}r" name="profil"><option value="">Choisir…</option>${PROFILS_COR.map((x) => `<option>${esc(x)}</option>`).join('')}</select></div>
<div><label for="${id}s">Situation <span class="fs-opt">(facultatif)</span></label><select id="${id}s" name="situation"><option value="">Choisir…</option><option>Seul(e)</option><option>En couple</option><option>En famille</option></select></div>` : `${f.fiances ? `<div><label for="${id}fp">Prénom du fiancé <span class="fs-req">*</span></label><input id="${id}fp" name="fiance_prenoms" required></div>
<div><label for="${id}fn">Nom du fiancé <span class="fs-req">*</span></label><input id="${id}fn" name="fiance_nom" required></div>
<div><label for="${id}ep">Prénom de la fiancée <span class="fs-req">*</span></label><input id="${id}ep" name="fiancee_prenoms" required></div>
<div><label for="${id}en">Nom de la fiancée <span class="fs-req">*</span></label><input id="${id}en" name="fiancee_nom" required></div>
<fieldset class="fs-large fs-choix"><legend>Qui remplit cette demande ? <span class="fs-req">*</span></legend><label><input type="radio" name="qui" value="fiance" required> <span><strong>Le fiancé</strong></span></label><label><input type="radio" name="qui" value="fiancee"> <span><strong>La fiancée</strong></span></label></fieldset>` : `${f.concerne ? `<div class="fs-large"><label for="${id}c">${inl(f.concerne)} <span class="fs-req">*</span></label><input id="${id}c" name="concerne" required></div>` : ''}
<div><label for="${id}n">Votre nom et prénom <span class="fs-req">*</span></label><input id="${id}n" name="nom" autocomplete="name" required></div>`}
<div><label for="${id}t">Téléphone <span class="fs-req">*</span></label><input id="${id}t" type="tel" name="telephone" autocomplete="tel" required></div>
<div${f.date ? '' : ' class="fs-large"'}><label for="${id}e">E-mail <span class="fs-req">*</span></label><input id="${id}e" type="email" name="email" autocomplete="email" required></div>
${f.date ? `<div><label for="${id}d">Date souhaitée <span class="fs-opt">(même approximative)</span></label><input id="${id}d" name="date_souhaitee" placeholder="Ex. : printemps 2027"></div>` : ''}`}
${f.paroissien ? `<fieldset class="fs-large fs-choix fs-paroissien"><legend>Êtes-vous paroissiens de La Croix glorieuse ? <span class="fs-req">*</span></legend><label><input type="radio" name="paroissien" value="Oui" required> <span><strong>Oui</strong></span></label><label><input type="radio" name="paroissien" value="Non"> <span><strong>Non</strong></span></label></fieldset>` : ''}
<div class="fs-large"><label for="${id}m">Message <span class="fs-opt">(facultatif)</span></label><textarea id="${id}m" name="message" rows="3"></textarea></div>
</div>
<label class="fs-case"><input type="checkbox" name="consentement" required> <span>J'accepte que la paroisse La Croix glorieuse utilise ces informations uniquement pour traiter ma demande. <span class="fs-req">*</span></span></label>
${PIEGE('site_web')}<button class="btn btn-plein fs-envoyer" type="submit">${f.cor ? 'Envoyer mon inscription' : 'Envoyer ma demande'}</button></div>
<p class="fs-msg" role="status" hidden></p></form>`;
}
const THEMES_QUESTION = ['Revenir à l\'Église', 'Confession', 'La messe', 'Sacrements pour adultes', 'Se former', 'Autre'];
function formulaireQuestion(f, b, site) {
  const id = 'fs' + (++nFs);
  const titre = b.titre ?? f.titre, intro = b.intro ?? f.intro;
  return `<form class="fs fs-contact fs-question" data-fs="question" data-url="${attr((site.secretariat || {}).script || '')}" novalidate>
<div class="fs-tete">${icone(f.icone, 26)}<div>${titre ? `<h2>${inl(titre)}</h2>` : ''}${intro ? `<p class="fs-intro">${inl(intro)}</p>` : ''}</div></div>
<div class="fs-champs"><div class="fs-grille">
<div><label for="${id}n">Votre prénom <span class="fs-req">*</span></label><input id="${id}n" name="nom" autocomplete="given-name" required></div>
<div><label for="${id}e">E-mail <span class="fs-req">*</span></label><input id="${id}e" type="email" name="email" autocomplete="email" required></div>
<div class="fs-large"><label for="${id}o">Votre question porte sur… <span class="fs-opt">(facultatif)</span></label><select id="${id}o" name="objet"><option value="">Choisir…</option>${THEMES_QUESTION.map((o) => `<option>${esc(o)}</option>`).join('')}</select></div>
<div class="fs-large"><label for="${id}m">Votre question <span class="fs-req">*</span></label><textarea id="${id}m" name="message" rows="5" required placeholder="Écrivez librement : il n'y a pas de question bête."></textarea></div>
<fieldset class="fs-large fs-choix"><legend>Comment souhaitez-vous la réponse ?</legend><label><input type="radio" name="reponse" value="email" checked> <span><strong>Par e-mail</strong>un prêtre vous écrit</span></label><label><input type="radio" name="reponse" value="telephone"> <span><strong>Par téléphone</strong>un prêtre vous rappelle</span></label></fieldset>
<div class="fs-large fs-tel" hidden><label for="${id}t">Votre numéro de téléphone <span class="fs-req">*</span></label><input id="${id}t" type="tel" name="telephone" autocomplete="tel"></div>
</div>
<label class="fs-case"><input type="checkbox" name="consentement" required> <span>J'accepte que la paroisse utilise ces informations uniquement pour répondre à ma question. <span class="fs-req">*</span></span></label>
${PIEGE('site_web')}<button class="btn btn-plein fs-envoyer" type="submit">Envoyer ma question</button></div>
<p class="fs-msg" role="status" hidden></p></form>`;
}
function formulaire(b, ctx) {
  const cle = b.formulaire || (b.champs ? 'contact' : '');
  const f = FORMULAIRES[cle];
  if (!f) return '';
  let h = '';
  if (f.genre === 'quarante') return `<div class="b-quarante"${b.ancre ? ` id="${attr(b.ancre)}"` : ''} data-quarante data-url="${attr((ctx.site.secretariat || {}).script || '')}"><p class="ev-info">Chargement des heures d'adoration…</p></div>`;
  if (f.genre === 'brevo') h = formulaireBrevo(f, { ...b, formulaire: cle }, ctx.site);
  else if (f.genre === 'contact') h = formulaireContact(f, b, ctx.site);
  else if (f.genre === 'question') h = formulaireQuestion(f, b, ctx.site);
  else if (f.genre === 'demande') h = formulaireDemande(f, { ...b, formulaire: cle }, ctx.site);
  if (!h) return '';
  const ancre = b.ancre ? ` id="${attr(b.ancre)}"` : '';
  if (b.replie) return `<details class="b-formulaire fs-replie"${ancre}><summary><span class="fs-r-icone">${icone(f.icone || 'formulaire', 22)}</span><span class="fs-r-t"><strong>${inl(b.titre_replie || b.titre || f.titre || f.nom)}</strong>${b.texte_replie ? `<span>${inl(b.texte_replie)}</span>` : ''}</span><span class="btn btn-plein fs-r-btn">Remplir le formulaire</span></summary>${h}</details>`;
  return `<div class="b-formulaire"${ancre}>${h}</div>`;
}
// Carte qui ouvre un service extérieur (HelloAsso, Google Forms…) : un bouton au style du site.
function appel(b) {
  const u = String(b.lien || '');
  const ha = /helloasso\.com/.test(u), gf = /docs\.google\.com\/forms|forms\.gle/.test(u);
  const note = b.note ?? (ha ? 'Paiement sécurisé sur HelloAsso' : gf ? 'Formulaire Google : s\'ouvre dans un nouvel onglet' : '');
  return `<div class="b-appel"${b.ancre ? ` id="${attr(b.ancre)}"` : ''}><span class="ap-icone">${icone(b.icone || (ha ? 'paiement' : 'formulaire'), 26)}</span><div class="ap-corps">${b.titre ? `<h3>${inl(b.titre)}</h3>` : ''}${b.texte ? `<p>${inl(b.texte)}</p>` : ''}<p class="ap-action">${lien(u, inl(b.bouton || 'Ouvrir'), 'btn btn-plein')}${note ? `<span class="ap-note">${inl(note)}</span>` : ''}</p></div></div>`;
}
/** Adresse publique d'un formulaire HelloAsso (sans /widget). */
export const pageHelloAsso = (u) => String(u || '').replace(/\/widget(-bouton|-vignette)?\/?(\?.*)?$/, '');

// ---------- pied de page ----------
function pied(site, sansLettre) {
  return `<footer class="pied">
<div class="p-plan">
${site.menu.map((r, i) => `<nav aria-label="${attr(r.titre)}"><p class="p-rub">${lien(r.lien, inl(r.titre))}<button type="button" class="p-ouvrir" aria-expanded="false" aria-controls="p-l${i}"><span class="vh">Afficher les pages de ${esc(r.titre)}</span></button></p><div class="p-liens" id="p-l${i}">${r.groupes.map((g) => `<ul>${g.liens.map((l) => `<li>${lien(l.lien, inl(l.titre))}</li>`).join('')}</ul>`).join('')}</div></nav>`).join('')}
</div>
${(site.formulaires || {}).lettre && !sansLettre ? `<div class="p-lettre">${formulaireBrevo(FORMULAIRES.lettre, { formulaire: 'lettre' }, site, true)}</div>` : ''}
<div class="p-bas">
<div><strong class="p-nom">${inl(site.nom)}</strong><p>${inl(site.eglise.nom)}<br>${inl(site.eglise.adresse)}</p></div>
<div><strong>Secrétariat</strong><p>${inl(site.secretariat.adresse)}<br>${lien('/contact/', 'Écrire au secrétariat →')}</p></div>
<div><strong>Suivre la paroisse</strong><p>${site.reseaux.map((r) => lien(r.lien, inl(r.titre))).join('<br>')}<br>${lien('/lettre/', 'La lettre du dimanche')}</p></div>
<div><strong>Le site</strong><p>${lien('/contact/', 'Contact')}<br>${lien('/mentions-legales/', 'Mentions légales')}<br>${lien('/recherche/', 'Rechercher')}</p></div>
</div>
</footer>`;
}

// ---------- gabarit général ----------
export function gabarit(o) {
  // Crédits des photos du web utilisées sur la page sans crédit sous la photo (bandeaux, cartes, galeries…)
  const autres = [...new Set(String(o.corps || '').match(/\/images\/[A-Za-z0-9._\/-]+\.(?:webp|jpe?g|png)/g) || [])].filter((s) => (PHOTOS[s] || {}).credit && !CREDITS_VUS.has(s));
  CREDITS_VUS.clear();
  if (autres.length) o = { ...o, corps: o.corps + `<p class="conteneur credits-photos">Photos : ${autres.map((s) => lienCredit(PHOTOS[s].credit)).join(' · ')}</p>` };
  return jetons(gabaritBrut(o));
}
function gabaritBrut({ site, titre, description, chemin, corps, actif, image: og, classe = '', scripts = '' }) {
  const t = chemin === '/' ? `${site.nom} — Paroisse personnelle à Strasbourg` : `${titre} — ${site.nom}`;
  const url = site.url + chemin;
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${attr(description || site.phrase)}">
<link rel="canonical" href="${attr(url)}">
<meta property="og:title" content="${attr(titre || site.nom)}">
<meta property="og:description" content="${attr(description || site.phrase)}">
<meta property="og:url" content="${attr(url)}">
<meta property="og:type" content="website">
${og ? `<meta property="og:image" content="${attr(site.url + og)}">` : ''}
<meta name="theme-color" content="#551a25">
<link rel="icon" href="/statique/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/statique/apple-touch-icon.png">
<link rel="preload" href="/statique/polices/manrope-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/statique/polices/cormorant-garamond-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/statique/style.css?v=${site.version || 1}">
<script src="/statique/lecteur.js?v=${site.version || 1}" defer></script>
<script src="/statique/site.js?v=${site.version || 1}" defer></script>
${/data-(aujourdhui|agenda|textes-jour|prochaines|ouverture|evenement)/.test(corps) ? `<script src="/statique/liturgie.js?v=${site.version || 1}" defer></script>` : ''}
${/data-quarante/.test(corps) ? `<script src="/statique/quarante.js?v=${site.version || 1}" defer></script>` : ''}
${scripts}
</head>
<body class="${classe}">
${entete(site, actif)}
<main id="contenu">
${corps}
</main>
${pied(site, chemin === '/' || /data-fs="brevo"[^>]*data-action="[^"]*"[^>]*data-optin/.test(corps) || /\/lettre\/|\/annonces\//.test(chemin))}
</body>
</html>`;
}

const filAriane = (site, rub, titre) => {
  const r = site.menu.find((m) => m.id === rub);
  return `<nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a>${r && r.titre !== titre ? ` › ${lien(r.lien, inl(r.titre))}` : ''} › <span aria-current="page">${inl(titre)}</span></nav>`;
};

// ---------- page standard ----------
export function pageStandard(p, ctx) {
  const large = (p.blocs || []).some((b) => b.type === 'agenda');
  const avecEntete = (p.blocs || [])[0] && p.blocs[0].type === 'entete';
  ctx.titrePage = p.titre;
  const corps = avecEntete ? `<div class="conteneur">${filAriane(ctx.site, p.rubrique, p.titre)}</div>
${bloc(p.blocs[0], ctx)}
<div class="conteneur page-pres">
${blocs(p.blocs.slice(1), ctx)}
</div>` : `<div class="conteneur${large ? '' : ' etroit'}">
${filAriane(ctx.site, p.rubrique, p.titre)}
<h1>${inl(p.titre)}</h1>
${p.chapeau ? `<p class="chapeau">${inl(p.chapeau)}</p>` : ''}
${blocs(p.blocs, ctx)}
</div>`;
  return gabarit({ site: ctx.site, titre: p.titre, description: (p.seo && p.seo.description) || p.description || p.descriptionAuto, chemin: ctx.chemin, corps, actif: p.rubrique, image: (p.seo && p.seo.image) || p.image });
}

// ---------- page de rubrique ----------
export function pageRubrique(r, ctx) {
  const vignette = (l) => {
    const p = ctx.pages[l.lien.replace(/^\/|\/$/g, '')];
    // Photo de la carte : celle choisie dans les réglages de la page, sinon la première photo de la page (même dans une colonne), sinon la photo de partage
    const img = p && (p.image || (p.blocs || []).flatMap((b) => b.type === 'image' ? [b.src] : b.type === 'galerie' ? [b.images[0].src] : [])[0] || (JSON.stringify(p.blocs || []).match(/\/images\/[A-Za-z0-9._-]+\.(?:webp|jpe?g|png)/) || [])[0] || (p.seo && p.seo.image)) || (p && p.images && p.images.hero);
    return lien(l.lien, `${img ? image(img, '', { dims: ctx.dims }) : `<span class="r-sans">${icone('croix', 34)}</span>`}<span class="r-corps"><strong>${inl(l.titre)}</strong>${p && p.description ? `<span>${inl(p.description)}</span>` : ''}</span>`, 'r-carte');
  };
  const corps = `<div class="conteneur">
<nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <span aria-current="page">${inl(r.titre)}</span></nav>
<h1>${inl(r.titre)}</h1>
<p class="chapeau">${inl(r.description)}</p>
${r.groupes.map((g) => `<section class="r-groupe"><h2>${inl(g.titre)}</h2><div class="r-grille">${g.liens.map(vignette).join('')}</div></section>`).join('')}
</div>`;
  return gabarit({ site: ctx.site, titre: r.titre, description: r.description, chemin: ctx.chemin, corps, actif: r.id });
}

// ---------- articles ----------
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateLongue = (iso) => { const [a, m, j] = iso.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };

const evenementTexte = (e) => e && e.date ? `${dateLongue(e.date)}${e.heure ? ' à ' + e.heure.replace(':', 'h').replace(/h00$/, 'h') : ''}${e.lieu ? ' · ' + e.lieu : ''}` : '';
export function carteArticle(a, ctx) {
  return lien(`/actualites/${a.slug}/`, `${a.image ? image(a.image, '') : '<span class="a-sans"></span>'}<span class="a-corps"><span class="a-meta">${a.epingle ? '<span class="a-epingle">À la une</span> ' : ''}<time datetime="${a.date}">${dateLongue(a.date)}</time>${a.rubrique ? ` · ${inl(a.rubrique)}` : ''}</span><strong>${inl(a.titre)}</strong>${a.evenement && a.evenement.date ? `<span class="a-evt">${icone('horloge', 15)} ${inl(evenementTexte(a.evenement))}</span>` : ''}${a.extrait ? `<span class="a-extrait">${inl(a.extrait)}</span>` : ''}</span>`, 'a-carte');
}
export function listeArticles(liste, ctx, { parPage = 10 } = {}) {
  if (!liste.length) return '<p class="vide">Aucun article pour le moment.</p>';
  return `<div class="a-liste" data-afficher-plus="${parPage}">${liste.map((a, i) => `<div class="a-item" data-rub="${attr(a.rubrique || '')}"${i >= parPage ? ' hidden' : ''}>${carteArticle(a, ctx)}</div>`).join('')}</div>${liste.length > parPage ? '<button type="button" class="btn a-plus">Afficher plus</button>' : ''}`;
}
export function pageActualites(liste, ctx) {
  const rubs = ['Enseignements', 'Vie de la paroisse', 'Saints et dévotions'];
  const corps = `<div class="conteneur">
<nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › ${lien('/la-paroisse/', 'La paroisse')} › <span aria-current="page">Actualités</span></nav>
<h1>Actualités</h1>
<div class="a-filtres" role="group" aria-label="Rubriques"><button type="button" class="puce actif" data-rub="">Tout</button>${rubs.map((r) => `<button type="button" class="puce" data-rub="${attr(r)}">${inl(r)}</button>`).join('')}</div>
${listeArticles(liste, ctx, { parPage: 12 })}
</div>`;
  return gabarit({ site: ctx.site, titre: 'Actualités', description: 'Les articles de la paroisse La Croix glorieuse : enseignements, vie de la paroisse, saints et dévotions.', chemin: ctx.chemin, corps, actif: 'paroisse' });
}
export function pageArticle(a, ctx) {
  const corps = `<article class="conteneur etroit" data-visionneuse>
<nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › ${lien('/actualites/', 'Actualités')} › <span aria-current="page">${inl(a.titre)}</span></nav>
<p class="a-meta">${a.rubrique ? `<span class="puce">${inl(a.rubrique)}</span> ` : ''}<time datetime="${a.date}">${dateLongue(a.date)}</time>${a.auteur ? ` · ${inl(a.auteur)}` : ''}</p>
<h1>${inl(a.titre)}</h1>
${a.evenement && a.evenement.date ? `<p class="a-evt-grand">${icone('horloge', 18)} ${inl(evenementTexte(a.evenement))}</p>` : ''}
${a.image && !(a.blocs || []).some((b) => b.type === 'image' && b.src === a.image) ? `<figure class="b-image a-tete">${image(a.image, a.titre, { lazy: false })}${credit(a.image)}</figure>` : ''}
${blocs(a.blocs, ctx)}
<p class="retour">${lien('/actualites/', '← Tous les articles')}</p>
</article>`;
  return gabarit({ site: ctx.site, titre: a.titre, description: (a.seo && a.seo.description) || a.extrait, chemin: ctx.chemin, corps, actif: 'paroisse', image: (a.seo && a.seo.image) || a.image });
}

// ---------- accueil ----------
export const ACCUEIL_DEFAUT = {
  hero: { image: '/images/notre-histoire-1.webp', surtitre: 'Église Saint-Louis-en-ville · Strasbourg', titre: 'La beauté de la liturgie, au cœur de Strasbourg', phrase: '',
    raccourcis: [{ texte: 'Se confesser', lien: '/confession/' }, { texte: 'Baptême', lien: '/bapteme/' }, { texte: 'Mariage', lien: '/mariage/' }, { texte: 'Catéchisme', lien: '/catechisme/' }] },
  actions: [
    { icone: 'croix', titre: 'Faire célébrer une messe', texte: 'Choisir une date en ligne', lien: '/faire-celebrer-une-messe/' },
    { icone: 'eau', titre: 'Demander un baptême', texte: 'Enfant ou adulte · formulaire en ligne', lien: '/bapteme/' },
    { icone: 'anneaux', titre: 'Préparer son mariage', texte: 'Prendre contact au moins un an avant', lien: '/mariage/' },
    { icone: 'maison', titre: 'Se confesser', texte: 'Voir les horaires des confessions', lien: '/confession/' },
    { icone: 'livre', titre: 'Inscrire mon enfant', texte: 'Catéchisme et aumônerie 2026-2027', lien: '/inscriptions/' },
    { icone: 'coeur', titre: 'Soutenir la paroisse', texte: 'Don en ligne', lien: '/nous-aider/' },
  ],
  blocs: { haut: [], apresActions: [], apresVisite: [], apresActualites: [] },
  popup: null,
};
export const ICONES_ACTIONS = ['croix', 'eau', 'anneaux', 'maison', 'livre', 'coeur', 'horloge', 'lieu', 'tel', 'textes', 'loupe'];

/* Fenêtre d'accueil en HTML collé : le code vit dans un cadre isolé (ses styles et scripts ne touchent pas la page).
   Sur le site en ligne (ctx.enLigne, posé par la construction), le cadre a les droits dont les services extérieurs ont besoin ;
   ailleurs (aperçu de l'éditeur, dans l'appli du secrétariat), il n'a accès ni à la page ni à la session. */
const POPUP_TAILLES = ['petite', 'moyenne', 'grande', 'plein'];
const POPUP_SCRIPT = `(function(){
var dire=function(m){m.popup=1;parent.postMessage(m,'*')};
var mesurer=function(){var b=document.body;if(!b)return;var m=parseFloat(getComputedStyle(b).marginBottom)||0;dire({hauteur:Math.ceil(Math.max(b.scrollHeight,b.getBoundingClientRect().bottom+m+scrollY))})};
addEventListener('load',function(){mesurer();if(window.ResizeObserver)new ResizeObserver(mesurer).observe(document.body)});
addEventListener('keydown',function(e){if(e.key==='Escape')dire({fermer:1})});
document.addEventListener('click',function(e){
if(!e.target.closest)return;
if(e.target.closest('[data-fermer],a[href="#fermer"]')){e.preventDefault();dire({fermer:1});return}
var a=e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href');
if(h.charAt(0)==='#'){e.preventDefault();var c=h.length>1&&document.getElementById(decodeURIComponent(h.slice(1)));if(c)c.scrollIntoView({behavior:'smooth'});return}
dire({vu:1});
if(!a.target&&/^https?:/.test(h)&&!/^https?:\\/\\/(www\\.|nouveau\\.)?croix-glorieuse\\.org/.test(h)){a.target='_blank';a.rel='noopener'}
})})();`;
function popupHtml(p, ctx) {
  const code = String(p.html).trim().replace(/^```[a-z]*\s*\n/i, '').replace(/\n```$/, '').replace(/^\s*<!doctype[^>]*>/i, '');
  const page = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_top"><style>body{margin:0}</style><script>${POPUP_SCRIPT}</script>${code}`;
  const droits = 'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox' + (ctx && ctx.enLigne ? ' allow-same-origin allow-top-navigation-by-user-activation' : '');
  const taille = POPUP_TAILLES.includes(p.taille) ? p.taille : 'moyenne';
  return `<div class="popup popup-html popup-${taille}" data-popup="${attr(p.id || 'p')}"${p.debut ? ` data-debut="${attr(p.debut)}"` : ''}${p.fin ? ` data-fin="${attr(p.fin)}"` : ''} hidden role="dialog" aria-modal="true" aria-label="Annonce de la paroisse">
<div class="popup-boite">
<button type="button" class="popup-fermer rond" aria-label="Fermer">${icone('fermer', 20)}</button>
<iframe title="Annonce de la paroisse" sandbox="${droits}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" data-code="${attr(page)}"></iframe>
</div></div>`;
}
function popup(p, ctx) {
  if (p && p.actif && p.mode === 'html') return String(p.html || '').trim() ? popupHtml(p, ctx) : '';
  if (!p || !p.actif || !(p.titre || p.texte)) return '';
  return `<div class="popup" data-popup="${attr(p.id || 'p')}"${p.debut ? ` data-debut="${attr(p.debut)}"` : ''}${p.fin ? ` data-fin="${attr(p.fin)}"` : ''} hidden role="dialog" aria-modal="true" aria-labelledby="popup-titre">
<div class="popup-boite">
<button type="button" class="popup-fermer rond" aria-label="Fermer">${icone('fermer', 20)}</button>
${p.image ? image(p.image, '', { cls: 'popup-img', lazy: false }) : ''}
<div class="popup-corps"><h2 id="popup-titre">${inl(p.titre || '')}</h2>${p.texte ? `<div class="prose">${typo(p.texte)}</div>` : ''}${p.bouton && p.bouton.texte && p.bouton.lien ? `<p>${lien(p.bouton.lien, inl(p.bouton.texte), 'btn btn-plein popup-btn')}</p>` : ''}</div>
</div></div>`;
}

/** Sections de l'accueil, dans l'ordre. Les anciens accueils (zones de blocs fixes) sont convertis. */
export const SECTIONS_ACCUEIL = {
  actions: { nom: 'Les actions', titre: 'Que souhaitez-vous faire ?' },
  annonces: { nom: 'Annonces du secrétariat', titre: 'Annonces de la paroisse', lienTexte: 'Toutes les annonces →' },
  avenir: { nom: 'À venir (agenda)', titre: 'À venir', lienTexte: 'Horaires et agenda complets →' },
  visite: { nom: 'Première visite et Nous trouver', titre: 'Première visite ?', texte: 'Vous découvrez la messe selon le missel traditionnel ? Apprenez à utiliser le missel, à comprendre les gestes et à répondre en latin.', boutons: [{ texte: 'Apprendre à suivre la messe', lien: '/suivre-la-messe/' }, { texte: 'Se faire connaître', lien: '/premiere-visite/' }], lieuTitre: 'Nous trouver', lieuNom: '', lieuAdresse: '', lieuBouton: 'Itinéraire' },
  actualites: { nom: 'Actualités', titre: 'Actualités', lienTexte: 'Tous les articles →', nombre: 10 },
  lettre: { nom: 'Lettre du dimanche', titre: 'La lettre du dimanche', texte: 'Un e-mail par semaine. Désinscription en un clic.', bouton: 'Recevoir la lettre', whatsapp: true },
  blocs: { nom: 'Blocs libres', titre: '' },
};
export function sectionsAccueil(A) {
  if (Array.isArray(A.sections) && A.sections.length) return A.sections;
  const B = { ...ACCUEIL_DEFAUT.blocs, ...(A.blocs || {}) }, z = (k) => (B[k] && B[k].length ? [{ type: 'blocs', blocs: B[k] }] : []);
  return [...z('haut'), { type: 'actions' }, { type: 'annonces' }, ...z('apresActions'), { type: 'avenir' }, { type: 'visite' }, ...z('apresVisite'), { type: 'actualites' }, ...z('apresActualites'), { type: 'lettre' }];
}
/** Carte d'action. Avec 2 ou 3 « choix » (texte + lien), la carte ne mène nulle part elle-même :
 *  au survol (ordinateur) ou au toucher (téléphone), le sous-titre laisse place aux choix. */
export const choixAction = (a) => (Array.isArray(a.choix) ? a.choix : []).filter((c) => c && c.texte && c.lien).slice(0, 3);
function carteAction(a, cle) {
  const ic = `<span class="t-ic">${icone(a.icone || 'croix', 24)}</span>`, fl = icone('fleche', 20, 'class="t-fl"'), ch = choixAction(a);
  if (ch.length < 2) return lien(a.lien, `${ic}<span class="t-txt"><strong>${inl(a.titre)}</strong><span>${inl(a.texte || '')}</span></span>${fl}`, 'tache');
  const idc = 'tc-' + cle;
  return `<div class="tache t-choix">${ic}<span class="t-txt"><strong>${inl(a.titre)}</strong><span class="t-pile"><span class="t-sous">${inl(a.texte || '')}</span><span class="t-opts" id="${idc}">${ch.map((c) => lien(c.lien, `${inl(c.texte)} ${icone('fleche', 14)}`, 't-opt')).join('')}</span></span></span>${fl}<button type="button" class="t-ouvrir" aria-expanded="false" aria-controls="${idc}"><span class="vh">${inl(a.titre)} : afficher les choix</span></button></div>`;
}
const titreLigne = (id, titre, lienUrl, lienTexte) => `<div class="titre-ligne">${titre ? `<h2 id="${id}">${inl(titre)}</h2>` : '<span></span>'}${lienTexte ? lien(lienUrl, inl(lienTexte)) : ''}</div>`;
function sectionAccueil(x, A, ctx, n) {
  const { site } = ctx, d = SECTIONS_ACCUEIL[x.type] || {}, S = { ...d, ...x }, id = 't-' + x.type + (n ? '-' + n : '');
  switch (x.type) {
    case 'actions': {
      const actions = x.actions || A.actions || [];
      return `<section class="conteneur bloc-accueil"${S.titre ? ` aria-labelledby="${id}"` : ''}>
${S.titre ? `<h2 id="${id}">${inl(S.titre)}</h2>` : ''}
<div class="taches">${actions.map((a, i) => carteAction(a, id + '-' + i)).join('')}</div>
</section>`;
    }
    case 'annonces':
      return `<section class="conteneur bloc-accueil" aria-labelledby="${id}" data-annonces="bande" data-url="${attr((site.secretariat || {}).script || '')}" hidden>
${titreLigne(id, S.titre, '/annonces/', S.lienTexte)}
<div class="an-liste"></div>
</section>`;
    case 'avenir':
      return `<section class="conteneur bloc-accueil" aria-labelledby="${id}" data-avenir hidden>
${titreLigne(id, S.titre, '/horaires/', S.lienTexte)}
<div class="avenir-grille"></div>
</section>`;
    case 'visite': {
      const nom = S.lieuNom || site.eglise.nom, adr = S.lieuAdresse || site.eglise.adresse;
      return `<section class="conteneur bloc-accueil deux" id="venir">
<div class="carte">
${S.titre ? `<h2>${inl(S.titre)}</h2>` : ''}
${S.texte ? `<p>${inl(S.texte)}</p>` : ''}
${(S.boutons || []).filter((b) => b.texte && b.lien).length ? `<p class="boutons">${S.boutons.filter((b) => b.texte && b.lien).map((b, i) => lien(b.lien, inl(b.texte), i ? 'btn' : 'btn btn-plein')).join('')}</p>` : ''}
</div>
<div class="carte carte-lieu">
<div>${S.lieuTitre ? `<h2>${inl(S.lieuTitre)}</h2>` : ''}<p><strong>${inl(nom)}</strong><br>${inl(adr)}</p></div>
${S.lieuBouton ? lien('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(nom + ', ' + adr), icone('lieu', 18) + ' ' + inl(S.lieuBouton), 'btn btn-plein') : ''}
</div>
</section>`;
    }
    case 'actualites':
      return `<section class="conteneur bloc-accueil"${S.titre ? ` aria-labelledby="${id}"` : ''}>
${titreLigne(id, S.titre, '/actualites/', S.lienTexte)}
${listeArticles(ctx.articles, ctx, { parPage: Math.max(1, +S.nombre || 10) })}
</section>`;
    case 'lettre':
      return `<section class="conteneur bloc-accueil">
${lettre(site, S)}
</section>`;
    case 'blocs':
      return x.blocs && x.blocs.length ? `<section class="conteneur etroit bloc-accueil bloc-libre">${S.titre ? `<h2>${inl(S.titre)}</h2>` : ''}${blocs(x.blocs, ctx)}</section>` : '';
    default: return '';
  }
}

export function pageAccueil(ctx) {
  const { site } = ctx;
  const A = { ...ACCUEIL_DEFAUT, ...(ctx.accueil || {}) };
  const H = { ...ACCUEIL_DEFAUT.hero, ...(A.hero || {}) };
  const vus = {};
  const sections = sectionsAccueil(A).filter((x) => !x.masque).map((x) => { vus[x.type] = (vus[x.type] || 0) + 1; return sectionAccueil(x, A, ctx, vus[x.type] - 1); }).join('\n');
  const recherche = H.recherche !== false, aujourdhui = H.aujourdhui !== false;
  const corps = `
<section class="h-hero${aujourdhui ? '' : ' h-seul'}">
${image(H.image, '', { lazy: false, cls: 'h-fond' })}
<div class="h-int">
<div class="h-texte">
${H.surtitre ? `<span class="surtitre">${inl(H.surtitre)}</span>` : ''}
<h1>${inl(H.titre)}</h1>
${(H.phrase || site.phrase) ? `<p class="h-phrase">${inl(H.phrase || site.phrase)}</p>` : ''}
${recherche ? `<form class="h-recherche" action="/recherche/" role="search">
<label for="q-accueil">${inl(H.rechercheTitre || 'Que cherchez-vous ?')}</label>
<div><input id="q-accueil" name="q" type="search" placeholder="${attr(H.rechercheExemple || 'Baptême, confession…')}"><button type="submit" class="btn-or">Chercher</button></div>
<p class="h-raccourcis">${(H.raccourcis || []).map((x) => lien(x.lien, inl(x.texte))).join('')}</p>
</form>` : (H.raccourcis || []).length ? `<p class="h-raccourcis">${H.raccourcis.map((x) => lien(x.lien, inl(x.texte))).join('')}</p>` : ''}
</div>
${aujourdhui ? `<div class="h-aujourdhui" data-aujourdhui><span class="surtitre">${inl(H.aujourdhuiTitre || "Aujourd'hui")}</span><p class="ev-info">Chargement de l'agenda…</p><p>${lien(H.aujourdhuiLien || '/horaires/', inl(H.aujourdhuiBouton || 'Horaires et agenda'), 'btn btn-plein')}</p></div>` : ''}
</div>
</section>
${sections}
${popup(A.popup, ctx)}`;
  return gabarit({ site, titre: site.nom, description: site.phrase, chemin: '/', corps, classe: 'accueil', image: H.image });
}

export function lettre(site, o = {}) {
  const wa = (site.reseaux || []).find((r) => r.titre === 'WhatsApp');
  return `<div class="lettre">
<div><h2>${inl(o.titre ?? 'La lettre du dimanche')}</h2>${(o.texte ?? 'Un e-mail par semaine. Désinscription en un clic.') ? `<p>${inl(o.texte ?? 'Un e-mail par semaine. Désinscription en un clic.')}</p>` : ''}</div>
<div class="l-actions">${lien('/lettre/', inl(o.bouton || 'Recevoir la lettre'), 'btn-or')}${o.whatsapp !== false && wa ? lien(wa.lien, 'Rejoindre la communauté WhatsApp', 'l-wa') : ''}</div>
</div>`;
}

// ---------- Suivre la messe ----------
const ATT = {
  debout: '<circle cx="15" cy="5" r="3" fill="currentColor" stroke="none"/><path d="M15 9v10M15 19l-3 9M15 19l3 9M10 13l5-2 5 2"/>',
  assis: '<circle cx="11" cy="5" r="3" fill="currentColor" stroke="none"/><path d="M11 9v10h9v9M11 13l6 2M6 19h3M6 19v9"/>',
  genoux: '<circle cx="14" cy="5" r="3" fill="currentColor" stroke="none"/><path d="M14 9v10l3 8M17 27H7M14 12l5 4 2-3M4 28h22"/>',
};
const pictogramme = (v) => {
  const s = (v || '').trim().toLowerCase();
  const k = s.startsWith('debout') ? 'debout' : s.startsWith('assis') ? 'assis' : /^(à|a) genoux/.test(s) ? 'genoux' : '';
  return k ? `<svg aria-hidden="true" width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${ATT[k]}</svg>` : '';
};
const fmt = (s) => String(s || '').split(/\n\s*\n/).map((para) => {
  const out = []; let buf = [], lst = [];
  const flush = () => { if (buf.length) { out.push('<p>' + buf.map(md).join('<br>') + '</p>'); buf = []; } if (lst.length) { out.push('<ul>' + lst.map((x) => `<li>${md(x)}</li>`).join('') + '</ul>'); lst = []; } };
  for (const l of para.split('\n')) { if (/^\s*-\s+/.test(l)) { if (buf.length) { out.push('<p>' + buf.map(md).join('<br>') + '</p>'); buf = []; } lst.push(l.replace(/^\s*-\s+/, '')); } else if (l.trim()) { if (lst.length) flush(); buf.push(l); } }
  flush(); return out.join('');
}).join('');
const md = (s) => inl(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(secretariat@croix-glorieuse\.org)/g, '<a href="mailto:$1">$1</a>');

export function pageSuivreMesse(p, ctx) {
  const T = p.textes, I = p.images;
  const att = (label, v, forme) => `<div class="sm-att" data-forme="${forme}">${pictogramme(v)}<span><small>${label}</small><strong>${inl(v)}</strong></span></div>`;
  const rep = (r) => {
    const inner = r.pretre === ''
      ? `<p class="sm-fr sm-pre">${inl(r.traduction)}</p><p class="sm-la sm-pre">${inl(r.reponse)}</p>`
      : `<p class="sm-fr">${inl(r.traduction)}</p><p class="sm-la sm-p">${inl(r.pretre)}</p><p class="sm-la sm-r"><strong>℟.</strong>${NB}${inl(r.reponse)}</p>`;
    const long = r.titre || r.reponse.length > 160;
    return long ? `<details class="sm-dep"><summary>${inl(r.titre || r.pretre.replace(/^\(|\)$/g, ''))} — afficher le texte</summary>${inner}</details>` : `<div class="sm-rep">${inner}</div>`;
  };
  const chant = (c) => `<details class="sm-chant"><summary>Chant : ${inl(c.nom)}</summary><div class="sm-2col"><p class="sm-fr sm-pre">${inl(c.francais)}</p><p class="sm-la sm-pre">${inl(c.latin)}</p></div></details>`;
  const communion = () => `<div class="sm-communion" id="communion"><h4>${inl(T.communion_titre)}</h4>${fmt(T.communion)}<div class="sm-dom">${fmt(T.dom_intro)}<p class="sm-la">${inl(T.dom_la)}</p><p class="sm-fr"><em>${inl(T.dom_fr)}</em></p></div>${image(I.communion, 'La communion à la table de communion', { dims: ctx.dims })}</div>`;
  const moment = (m) => {
    const rs = p.reponses.filter((r) => r.moment === m.id), cs = p.chants.filter((c) => c.moment === m.id);
    const atts = m.seulement === 'grande' ? `<p class="sm-seul">Le dimanche, à la grand'messe</p>${att("Grand'messe", m.grande, 'grande')}` : `${att('Messe basse', m.basse, 'basse')}${att("Grand'messe", m.grande, 'grande')}`;
    return `<article class="sm-moment" id="m-${m.id}"${m.seulement ? ` data-seulement="${m.seulement}"` : ''}>${image(m.image, 'Illustration : ' + m.titre, { dims: ctx.dims })}<div class="sm-corps"><h4>${inl(m.titre)}</h4>${atts}${m.commentaire ? `<p>${inl(m.commentaire)}</p>` : ''}${rs.length ? `<div class="sm-reps">${rs.map(rep).join('')}</div>` : ''}${cs.map(chant).join('')}${m.id === 'g14' ? communion() : ''}</div></article>`;
  };
  const partie = (k, ancre) => `<div class="sm-partie" id="${ancre}"><h3>${inl(T[k + '_titre'])}</h3><p>${inl(T[k + '_sous'])}</p></div>${p.moments.filter((m) => m.partie === k).map(moment).join('')}`;
  let n = 0;
  const cartes = p.moments.map((m) => { n++; return `<a class="sm-carte" href="#m-${m.id}"${m.seulement ? ` data-seulement="${m.seulement}"` : ''}>${image(m.image, '', { dims: ctx.dims })}<span class="sm-cc"><span class="sm-num">${n}</span><strong>${inl(m.titre)}</strong><span>${inl(m.resume)}</span></span></a>`; }).join('');
  const corps = `<div class="conteneur etroit sm" data-suivre-messe>
${filAriane(ctx.site, 'prier', p.titre)}
<h1>${inl(T.titre)}</h1>
<div class="chapeau">${fmt(T.intro)}</div>
${image(I.hero, "Une messe à l'église Saint-Louis-en-ville", { cls: 'sm-hero', lazy: false, dims: ctx.dims })}
<section class="sm-frise" aria-labelledby="t-frise"><h2 id="t-frise">${inl(T.frise_titre)}</h2><p class="sm-sous">${inl(T.frise_intro)}</p>
<div class="sm-cartes" tabindex="0">${cartes}</div>
<div class="sm-nav"><button type="button" class="rond" data-frise="-1" aria-label="Étapes précédentes">←</button><button type="button" class="rond" data-frise="1" aria-label="Étapes suivantes">→</button></div></section>
<nav class="sm-bandeau" aria-label="Sur cette page">
<div class="sm-puces"><a href="#missel" class="puce">Le missel</a><a href="#catechumenes" class="puce">Messe des catéchumènes</a><a href="#fideles" class="puce">Messe des fidèles</a><a href="#communion" class="puce">La communion</a></div>
<div class="sm-ligne"><div class="sm-choix" role="group" aria-label="Quelle messe ?"><button type="button" data-choix="basse" aria-pressed="false">Messe basse</button><button type="button" data-choix="grande" aria-pressed="true">Grand'messe</button></div>
<div class="sm-prog" aria-hidden="true"><div><small>Catéchumènes</small><span><i data-prog="cat"></i></span></div><div><small>Fidèles</small><span><i data-prog="fid"></i></span></div><b data-prog-nom></b></div></div>
</nav>
<section id="missel" class="sm-section"><h2>Le missel</h2><div class="prose">${fmt(T.missel_intro)}</div>${image(I.missel, 'Un missel ouvert', { dims: ctx.dims })}
<div class="sm-barroux">${image(I.barroux, 'Le Missel du Barroux', { dims: ctx.dims })}<div class="prose">${fmt(T.missel_barroux)}</div></div>
<div class="prose">${fmt(T.missel_tel)}</div><p>${lien('/textes/', 'Textes de la messe du jour', 'btn btn-plein')}</p></section>
<section id="deroule" class="sm-section"><h2>${inl(T.deroule_titre)}</h2><div class="prose">${fmt(T.gestes_intro)}${fmt(T.latin_intro)}${fmt(T.parties_intro)}</div>
${partie('cat', 'catechumenes')}${partie('fid', 'fideles')}<div id="fin-deroule"></div></section>
<section class="carte"><h2>${inl(T.fin_titre)}</h2><div class="prose">${fmt(T.fin)}</div><p>${lien('/premiere-visite/', 'Se faire connaître', 'btn btn-plein')}</p></section>
</div>`;
  return gabarit({ site: ctx.site, titre: p.titre, description: p.description, chemin: ctx.chemin, corps, actif: 'prier', image: I.hero });
}

// ---------- pages simples ----------
export function pageSimple({ titre, rubrique, corps, description }, ctx) {
  return gabarit({ site: ctx.site, titre, description, chemin: ctx.chemin, actif: rubrique, corps: `<div class="conteneur etroit">${filAriane(ctx.site, rubrique, titre)}<h1>${inl(titre)}</h1>${corps}</div>` });
}
