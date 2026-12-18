/* La Croix glorieuse — lecteur de sons du site (podcasts, contes), sans dépendance.
 *
 * - Les blocs « Audio » (rendu.mjs : [data-sons]) donnent la liste des épisodes ; un clic lance la lecture.
 * - Le lecteur reste en bas de l'écran et CONTINUE quand on change de page : tant qu'un son est chargé,
 *   les liens internes sont suivis sans recharger la page (la page est lue puis remplacée, le lecteur reste).
 * - Commandes du téléphone (écran verrouillé, casque, montre) : Media Session.
 * - Reprise : la position de chaque épisode est gardée sur l'appareil ; épisodes écoutés jusqu'au bout cochés.
 */
(() => {
  if (window.__lecteurCG) return;
  window.__lecteurCG = true;

  // ---------- écouteurs et minuteries propres à chaque page (défaits quand la page est remplacée) ----------
  const W_ADD = window.addEventListener.bind(window), D_ADD = document.addEventListener.bind(document);
  const S_INT = window.setInterval.bind(window);
  let page = new AbortController(), minuteries = [];
  const avecPage = (orig) => function (type, fn, o) {
    if (o && typeof o === 'object' && o.signal) return orig(type, fn, o);
    const opts = typeof o === 'boolean' ? { capture: o } : Object.assign({}, o || {});
    opts.signal = page.signal;
    return orig(type, fn, opts);
  };
  window.addEventListener = avecPage(W_ADD);
  document.addEventListener = avecPage(D_ADD);
  window.setInterval = function () { const id = S_INT.apply(window, arguments); minuteries.push(id); return id; };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lireJ = (st, k, d) => { try { return JSON.parse(st.getItem(k)) ?? d; } catch (e) { return d; } };
  const ecrireJ = (st, k, v) => { try { st.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } };
  const temps = (s) => {
    s = Math.max(0, Math.floor(+s || 0));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
  };

  // ---------- état ----------
  const VITESSES = [1, 1.25, 1.5, 1.75, 0.75];
  let file = [], n = -1, vitesse = 1;
  const positions = lireJ(localStorage, 'sons-positions', {});   // id → secondes
  const finis = lireJ(localStorage, 'sons-finis', {});            // id → 1
  const garderPositions = () => { ecrireJ(localStorage, 'sons-positions', positions); ecrireJ(localStorage, 'sons-finis', finis); };
  const son = new Audio();
  son.preload = 'metadata';
  const piste = () => file[n];

  // ---------- barre du lecteur ----------
  const IC = {
    jouer: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
    recul: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><text x="12" y="15.2" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">15</text>',
    avance: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4h-4"/><text x="12" y="15.2" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">30</text>',
    suivant: '<path d="M6 5.5v13l9-6.5z" fill="currentColor" stroke="none"/><path d="M18 5v14"/>',
    liste: '<path d="M4 7h11M4 12h11M4 17h7M18 14v6M15 17h6"/>',
    fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const ic = (k, t = 22) => `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const barre = document.createElement('div');
  barre.id = 'lecteur'; barre.className = 'lecteur'; barre.hidden = true;
  barre.setAttribute('role', 'region'); barre.setAttribute('aria-label', 'Lecteur audio');
  barre.innerHTML = `<div class="lc-panneau" id="lc-panneau" hidden>
<div class="lc-p-tete"><strong>À écouter ensuite</strong><span class="lc-p-cmd"><button type="button" class="lc-b lc-recul2" aria-label="Reculer de 15 secondes">${ic('recul')}</button><button type="button" class="lc-b lc-vit2" aria-label="Vitesse de lecture">1×</button><button type="button" class="lc-b lc-suiv2" aria-label="Épisode suivant">${ic('suivant')}</button></span></div>
<ol class="lc-file"></ol></div>
<input type="range" class="lc-curseur" min="0" max="1000" step="1" value="0" aria-label="Position dans l'épisode">
<div class="lc-corps">
<img class="lc-img" alt="" hidden>
<div class="lc-txt"><strong class="lc-t"></strong><span class="lc-s"></span></div>
<span class="lc-temps" aria-live="off">0:00</span>
<div class="lc-cmd">
<button type="button" class="lc-b lc-recul" aria-label="Reculer de 15 secondes">${ic('recul')}</button>
<button type="button" class="lc-b lc-jouer" aria-label="Lecture">${ic('jouer', 26)}</button>
<button type="button" class="lc-b lc-avance" aria-label="Avancer de 30 secondes">${ic('avance')}</button>
<button type="button" class="lc-b lc-suiv" aria-label="Épisode suivant">${ic('suivant')}</button>
<button type="button" class="lc-b lc-vit" aria-label="Vitesse de lecture">1×</button>
<button type="button" class="lc-b lc-liste" aria-label="Liste des épisodes" aria-expanded="false" aria-controls="lc-panneau">${ic('liste')}</button>
<button type="button" class="lc-b lc-fermer" aria-label="Fermer le lecteur">${ic('fermer', 20)}</button>
</div></div>`;
  const B = (c) => $(c, barre);
  const curseur = B('.lc-curseur'), bJouer = B('.lc-jouer'), panneau = B('.lc-panneau');
  let glisse = false;

  const afficherBarre = (o) => {
    barre.hidden = !o;
    document.body.classList.toggle('avec-lecteur', o);
    if (o) document.documentElement.style.setProperty('--h-lecteur', barre.offsetHeight + 'px');
  };
  const majBarre = () => {
    const p = piste(); if (!p) return;
    B('.lc-t').textContent = p.t; B('.lc-s').textContent = p.s || '';
    const img = B('.lc-img'); if (p.img) { img.src = p.img; img.hidden = false; } else img.hidden = true;
    const sv = n < file.length - 1;
    B('.lc-suiv').disabled = !sv; B('.lc-suiv2').disabled = !sv;
    B('.lc-file').innerHTML = file.map((x, i) => `<li${i === n ? ' class="lc-ici" aria-current="true"' : ''}><button type="button" data-k="${i}">${finis[x.id] ? '<span class="lc-vu" aria-label="écouté">✓</span>' : ''}<span>${esc(x.t)}</span><small>${x.d ? temps(x.d) : ''}</small></button></li>`).join('');
  };
  const majTemps = () => {
    const d = son.duration || (piste() && piste().d) || 0, t = son.currentTime || 0;
    if (!glisse) curseur.value = d ? Math.round((t / d) * 1000) : 0;
    curseur.style.setProperty('--pc', (d ? (t / d) * 100 : 0) + '%');
    curseur.setAttribute('aria-valuetext', temps(t) + ' sur ' + temps(d));
    B('.lc-temps').textContent = temps(t) + (d ? ' / ' + temps(d) : '');
  };
  const majEtat = () => {
    const lit = !son.paused;
    bJouer.innerHTML = ic(lit ? 'pause' : 'jouer', 26);
    bJouer.setAttribute('aria-label', lit ? 'Pause' : 'Lecture');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = lit ? 'playing' : 'paused';
    majBlocs();
  };
  const majVitesse = () => { son.playbackRate = vitesse; B('.lc-vit').textContent = B('.lc-vit2').textContent = String(vitesse).replace('.', ',') + '×'; };

  // ---------- lecture ----------
  function charger(i, { jouer = true, depuis } = {}) {
    if (!file[i]) return;
    n = i;
    const p = piste();
    son.src = p.src;
    const reprise = depuis != null ? depuis : (positions[p.id] || 0);
    const poser = () => { if (reprise > 3 && (!son.duration || reprise < son.duration - 10)) son.currentTime = reprise; majTemps(); };
    if (son.readyState >= 1) poser(); else son.addEventListener('loadedmetadata', poser, { once: true });
    majVitesse(); majBarre(); afficherBarre(true); majTemps(); majSession();
    if (jouer) son.play().catch(() => majEtat());
    majEtat(); sauver();
  }
  function lancer(pistes, i) {
    const cle = (l) => l.map((x) => x.id).join('|');
    if (file.length && cle(file) === cle(pistes) && n === i) { basculer(); return; }
    if (piste() && pistes[i] && piste().id === pistes[i].id) { file = pistes; n = i; majBarre(); basculer(); return; }
    file = pistes; charger(i);
  }
  const basculer = () => { if (son.paused) son.play().catch(() => {}); else son.pause(); };
  const deplacer = (d) => { son.currentTime = Math.max(0, Math.min((son.duration || 1e9) - 0.5, son.currentTime + d)); majTemps(); };
  const suivant = () => { if (n < file.length - 1) charger(n + 1); };
  const precedent = () => { if (son.currentTime > 5 || n === 0) { son.currentTime = 0; return; } charger(n - 1); };
  function fermer() {
    son.pause(); son.removeAttribute('src'); son.load();
    file = []; n = -1; afficherBarre(false); panneau.hidden = true; B('.lc-liste').setAttribute('aria-expanded', 'false');
    try { sessionStorage.removeItem('lecteur'); } catch (e) { /* rien */ }
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    majBlocs();
  }

  let dernier = 0;
  son.addEventListener('timeupdate', () => {
    majTemps();
    const p = piste(); if (!p) return;
    const now = Date.now();
    if (now - dernier > 4000) {
      dernier = now;
      if (son.currentTime > 3) positions[p.id] = Math.floor(son.currentTime);
      garderPositions(); sauver(); majSessionPos(); majBlocsProg();
    }
  });
  son.addEventListener('play', majEtat);
  son.addEventListener('pause', () => { const p = piste(); if (p && son.currentTime > 3) { positions[p.id] = Math.floor(son.currentTime); garderPositions(); } sauver(); majEtat(); });
  son.addEventListener('loadedmetadata', () => { majTemps(); majSessionPos(); });
  son.addEventListener('ended', () => {
    const p = piste(); if (p) { delete positions[p.id]; finis[p.id] = 1; garderPositions(); }
    if (n < file.length - 1) charger(n + 1); else { majEtat(); majBarre(); majBlocsProg(); }
  });
  son.addEventListener('error', () => { if (son.getAttribute('src')) { B('.lc-temps').textContent = 'Lecture impossible'; majEtat(); } });

  bJouer.addEventListener('click', basculer);
  B('.lc-recul').addEventListener('click', () => deplacer(-15)); B('.lc-recul2').addEventListener('click', () => deplacer(-15));
  B('.lc-avance').addEventListener('click', () => deplacer(30));
  B('.lc-suiv').addEventListener('click', suivant); B('.lc-suiv2').addEventListener('click', suivant);
  const changerVitesse = () => { vitesse = VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length]; majVitesse(); sauver(); };
  B('.lc-vit').addEventListener('click', changerVitesse); B('.lc-vit2').addEventListener('click', changerVitesse);
  B('.lc-fermer').addEventListener('click', fermer);
  B('.lc-liste').addEventListener('click', () => { const o = panneau.hidden; panneau.hidden = !o; B('.lc-liste').setAttribute('aria-expanded', o); if (o) { const ici = $('.lc-ici', panneau); if (ici) ici.scrollIntoView({ block: 'nearest' }); } });
  B('.lc-file').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) charger(+b.dataset.k); });
  curseur.addEventListener('input', () => { glisse = true; const d = son.duration || 0; B('.lc-temps').textContent = temps((curseur.value / 1000) * d) + ' / ' + temps(d); curseur.style.setProperty('--pc', curseur.value / 10 + '%'); });
  curseur.addEventListener('change', () => { glisse = false; if (son.duration) son.currentTime = (curseur.value / 1000) * son.duration; });
  barre.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panneau.hidden) { panneau.hidden = true; B('.lc-liste').setAttribute('aria-expanded', 'false'); B('.lc-liste').focus(); } });

  // ---------- commandes du téléphone ----------
  function majSession() {
    if (!('mediaSession' in navigator) || !piste()) return;
    const p = piste();
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: p.t, artist: p.s || 'La Croix glorieuse', album: 'La Croix glorieuse', artwork: p.img ? [{ src: p.img, sizes: '512x512' }] : [{ src: location.origin + '/statique/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] });
    } catch (e) { /* navigateur ancien */ }
  }
  function majSessionPos() {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState || !son.duration || !isFinite(son.duration)) return;
    try { navigator.mediaSession.setPositionState({ duration: son.duration, playbackRate: son.playbackRate, position: Math.min(son.currentTime, son.duration) }); } catch (e) { /* rien */ }
  }
  if ('mediaSession' in navigator) {
    const A = [['play', () => son.play()], ['pause', () => son.pause()], ['seekbackward', (d) => deplacer(-((d && d.seekOffset) || 15))], ['seekforward', (d) => deplacer((d && d.seekOffset) || 30)],
      ['previoustrack', precedent], ['nexttrack', suivant], ['seekto', (d) => { son.currentTime = d.seekTime; majTemps(); }], ['stop', fermer]];
    for (const [a, f] of A) { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) { /* action non prise en charge */ } }
  }

  // ---------- mémoire de l'onglet (rechargement complet d'une page : le lecteur revient, en pause) ----------
  function sauver() {
    if (!piste()) return;
    ecrireJ(sessionStorage, 'lecteur', { file, n, t: Math.floor(son.currentTime || 0), v: vitesse, lit: !son.paused });
  }
  W_ADD('pagehide', sauver);

  // ---------- blocs « Audio » de la page ----------
  const pistesDe = (bloc) => { try { return JSON.parse(bloc.dataset.sons).pistes || []; } catch (e) { return []; } };
  function majBlocsProg() {
    $$('[data-sons]').forEach((bloc) => {
      const l = pistesDe(bloc);
      $$('[data-i]', bloc).forEach((b) => {
        const x = l[+b.dataset.i]; if (!x || b.classList.contains('au-lancer')) return;
        const li = b.closest('.au-ep, .au-seul'), barreP = li && $('.au-prog i', li);
        const pos = x.id === (piste() || {}).id ? son.currentTime : positions[x.id];
        if (barreP) barreP.style.width = finis[x.id] ? '100%' : x.d && pos ? Math.min(100, (pos / x.d) * 100) + '%' : '0';
        if (li) li.classList.toggle('au-fini', !!finis[x.id]);
      });
      const go = $('.au-lancer span', bloc);
      if (go) {
        const enCours = l.findIndex((x) => positions[x.id] > 3 && !finis[x.id]);
        const k = l.findIndex((x) => x.id === (piste() || {}).id);
        const cible = k >= 0 ? k : enCours >= 0 ? enCours : 0;
        $('.au-lancer', bloc).dataset.i = cible;
        if (!go.dataset.base) go.dataset.base = go.textContent;
        go.textContent = k >= 0 ? (son.paused ? 'Reprendre' : 'En cours de lecture') : enCours >= 0 ? 'Reprendre : ' + l[enCours].t : go.dataset.base;
      }
    });
  }
  function majBlocs() {
    const id = (piste() || {}).id, lit = !son.paused;
    $$('[data-sons]').forEach((bloc) => {
      const l = pistesDe(bloc);
      $$('.au-jouer', bloc).forEach((b) => {
        const x = l[+b.dataset.i], ici = x && x.id === id;
        b.classList.toggle('au-lit', ici && lit);
        const li = b.closest('.au-ep, .au-seul'); if (li) li.classList.toggle('au-ici', !!ici);
        b.setAttribute('aria-label', (ici && lit ? 'Mettre en pause « ' : 'Écouter « ') + (x ? x.t : '') + ' »');
      });
    });
    majBlocsProg();
  }
  function lierBlocs() {
    $$('[data-sons]').forEach((bloc) => {
      if (bloc.dataset.lie) return; bloc.dataset.lie = '1';
      bloc.addEventListener('click', (e) => {
        const part = e.target.closest('.au-partager');
        if (part) { partager(part); return; }
        const b = e.target.closest('[data-i]');
        if (b) { lancer(pistesDe(bloc), +b.dataset.i); return; }
        const plus = e.target.closest('.au-plus');
        if (plus) { $$('.au-ep[hidden]', bloc).forEach((x) => { x.hidden = false; }); plus.remove(); }
      });
    });
    majBlocs();
  }

  // ---------- partage d'un épisode, lien direct vers un épisode (#e-…) ----------
  async function partager(b) {
    const url = b.dataset.url, titre = b.dataset.titre;
    if (navigator.share) { try { await navigator.share({ title: titre, text: titre + ' — La Croix glorieuse', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { /* presse-papiers refusé */ }
    if (!ok) { window.prompt('Lien de l\'épisode à copier :', url); return; }
    const bulle = document.createElement('span'); bulle.className = 'au-copie'; bulle.setAttribute('role', 'status'); bulle.textContent = 'Lien copié';
    b.after(bulle); setTimeout(() => bulle.remove(), 2200);
  }
  function viserEpisode() {
    const m = location.hash.match(/^#e-([\w-]+)$/); if (!m) return;
    const li = document.getElementById('e-' + m[1]); if (!li) return;
    li.hidden = false; li.classList.add('au-vise');
    setTimeout(() => li.scrollIntoView({ block: 'center' }), 50);
    // l'épisode partagé est prêt dans le lecteur (le navigateur demande un clic pour lancer le son)
    if (!piste()) {
      const bloc = li.closest('[data-sons]'), b = li.querySelector('[data-i]');
      if (bloc && b) { file = pistesDe(bloc); charger(+b.dataset.i, { jouer: false }); }
    }
  }
  W_ADD('hashchange', viserEpisode);

  // ---------- lecteur Spotify des podcasts amis sans flux : chargé seulement au clic ----------
  function ouvrirEmbed(b, retenir) {
    if (retenir) { try { localStorage.setItem('spotify-ok', '1'); } catch (e) { /* rien */ } }
    const f = document.createElement('iframe');
    f.src = b.dataset.embed; f.title = 'Lecteur Spotify : ' + (b.dataset.titre || 'podcast');
    f.width = '100%'; f.height = '352'; f.loading = 'lazy'; f.setAttribute('frameborder', '0');
    f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    b.replaceChildren(f); b.classList.add('au-embed-ouvert');
    if (piste() && !son.paused) son.pause();   // pas deux sons en même temps
  }
  function lierEmbeds() {
    let ok = false; try { ok = localStorage.getItem('spotify-ok') === '1'; } catch (e) { /* rien */ }
    $$('.au-embed').forEach((b) => {
      if (b.dataset.lie) return; b.dataset.lie = '1';
      if (ok) { ouvrirEmbed(b, false); return; }
      const bt = $('.au-embed-ok', b);
      if (bt) bt.addEventListener('click', () => ouvrirEmbed(b, !!($('.au-embed-retenir input', b) || {}).checked));
    });
  }

  // ---------- navigation sans coupure ----------
  let pageCourante = location.pathname + location.search, dejaDoux = false;
  const FICHIER = /\.(?!html?$)[a-z0-9]{2,5}$/i;
  D_ADD('click', (e) => {
    if (!piste() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self') || a.closest('#lecteur')) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || FICHIER.test(u.pathname) || /^\/(statique|images|fichiers|_contenu)\//.test(u.pathname)) return;
    if (u.pathname + u.search === pageCourante && u.hash) return;   // ancre dans la même page
    e.preventDefault();
    aller(u.href, true);
  });
  W_ADD('popstate', () => {
    if (!dejaDoux) return;
    if (location.pathname + location.search === pageCourante) return;
    aller(location.href, false);
  });

  const executer = (ancien) => new Promise((ok) => {
    const s = document.createElement('script');
    for (const at of ancien.attributes) if (at.name !== 'defer' && at.name !== 'async') s.setAttribute(at.name, at.value);
    if (ancien.src) { s.async = false; s.onload = s.onerror = ok; } else s.textContent = ancien.textContent;
    ancien.replaceWith(s);
    if (!ancien.src) ok();
  });
  async function aller(url, pousser) {
    let r, html;
    try {
      r = await fetch(url, { headers: { Accept: 'text/html' }, credentials: 'same-origin' });
      if (!/text\/html/.test(r.headers.get('content-type') || '') || (r.status >= 400 && r.status !== 404)) throw 0;
      html = await r.text();
    } catch (e) { sauver(); location.href = url; return; }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (doc.querySelector('meta[http-equiv="refresh"]')) { sauver(); location.href = url; return; }
    const cible = new URL(r.url || url, location.href); cible.hash = new URL(url, location.href).hash;
    if (pousser) { try { history.replaceState(Object.assign({}, history.state, { y: scrollY }), ''); } catch (e) { /* rien */ } history.pushState({ doux: 1 }, '', cible.href); }
    dejaDoux = true; pageCourante = cible.pathname + cible.search;

    // ce que la page précédente avait lancé
    page.abort(); page = new AbortController(); minuteries.forEach(clearInterval); minuteries = [];
    document.body.style.overflow = '';

    // en-tête : titre, description, adresse canonique, styles
    document.title = doc.title;
    for (const sel of ['meta[name="description"]', 'link[rel="canonical"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:url"]']) {
      const a = $(sel), b = $(sel, doc.head); if (a && b) a.replaceWith(b.cloneNode(true));
    }
    $$('link[rel="stylesheet"]', doc.head).forEach((l) => { if (!$(`link[rel="stylesheet"][href="${l.getAttribute('href')}"]`)) document.head.append(l.cloneNode(true)); });
    $$('head style', doc).forEach((s) => document.head.append(s.cloneNode(true)));

    // corps : tout est remplacé, sauf le lecteur
    for (const x of [...document.body.childNodes]) if (x !== barre) x.remove();
    document.body.className = doc.body.className;
    for (const x of [...doc.body.childNodes]) document.body.insertBefore(document.adoptNode(x), barre);
    afficherBarre(!!piste());

    // scripts : ceux du corps, puis ceux de l'en-tête (dans l'ordre), sauf le lecteur
    for (const s of $$('script', document.body).filter((s) => !barre.contains(s))) await executer(s);
    const tete = $$('script[src]', doc.head).filter((s) => !/\/lecteur\.js/.test(s.getAttribute('src')));
    for (const s of tete) {
      const n2 = document.createElement('script'); n2.src = s.getAttribute('src'); n2.async = false;
      await new Promise((ok) => { n2.onload = n2.onerror = ok; document.body.append(n2); });
      n2.remove();
    }

    // position
    const h = cible.hash && document.getElementById(decodeURIComponent(cible.hash.slice(1)));
    const y = !pousser && history.state && history.state.y;
    if (h) h.scrollIntoView(); else scrollTo(0, y || 0);
    const main = $('#contenu');
    if (main && pousser) { main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); }
    lierBlocs(); viserEpisode(); lierEmbeds();
  }

  // ---------- démarrage ----------
  const demarrer = () => {
    document.body.append(barre);
    const g = lireJ(sessionStorage, 'lecteur', null);
    if (g && Array.isArray(g.file) && g.file[g.n]) {
      file = g.file; vitesse = g.v || 1;
      charger(g.n, { jouer: false, depuis: g.t });
      if (g.lit) son.play().catch(() => majEtat());   // souvent refusé par le navigateur : le lecteur attend un clic
    }
    lierBlocs(); viserEpisode(); lierEmbeds();
    W_ADD('resize', () => { if (!barre.hidden) document.documentElement.style.setProperty('--h-lecteur', barre.offsetHeight + 'px'); });
  };
  if (document.readyState === 'loading') D_ADD('DOMContentLoaded', demarrer); else demarrer();
})();
