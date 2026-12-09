/* La Croix glorieuse — scripts du site (sans dépendance) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bureau = () => matchMedia('(min-width:1141px)').matches;

  /* ---------- menu ---------- */
  const menu = $('#menu'), burger = $('.burger'), entete = $('.entete');
  const fermerPanneaux = (sauf) => $$('.m-btn').forEach((b) => { if (b !== sauf) { b.setAttribute('aria-expanded', 'false'); $('#' + b.getAttribute('aria-controls')).hidden = true; } });
  $$('.m-btn').forEach((b) => {
    const p = $('#' + b.getAttribute('aria-controls'));
    b.addEventListener('click', () => { const o = b.getAttribute('aria-expanded') !== 'true'; fermerPanneaux(b); b.setAttribute('aria-expanded', o); p.hidden = !o; });
    let t;
    const li = b.parentElement;
    li.addEventListener('mouseenter', () => { if (!bureau()) return; clearTimeout(t); t = setTimeout(() => { fermerPanneaux(b); b.setAttribute('aria-expanded', 'true'); p.hidden = false; }, 120); });
    li.addEventListener('mouseleave', () => { if (!bureau()) return; clearTimeout(t); t = setTimeout(() => { b.setAttribute('aria-expanded', 'false'); p.hidden = true; }, 220); });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const o = $('.m-btn[aria-expanded=true]'); fermerPanneaux(); if (o) o.focus(); if (menu.classList.contains('ouvert')) basculer(false); fermerVision(); } });
  document.addEventListener('click', (e) => { if (bureau() && !e.target.closest('.m-rub')) fermerPanneaux(); });
  const basculer = (o) => {
    menu.classList.toggle('ouvert', o); document.body.classList.toggle('menu-ouvert', o); burger.setAttribute('aria-expanded', o);
    if (o) menu.style.top = entete.getBoundingClientRect().bottom + 'px';
  };
  burger.addEventListener('click', () => basculer(!menu.classList.contains('ouvert')));
  addEventListener('resize', () => { if (bureau() && menu.classList.contains('ouvert')) basculer(false); });
  document.documentElement.style.setProperty('--haut-entete', entete.offsetHeight + 'px');

  /* ---------- galerie / visionneuse ---------- */
  let vision = null;
  const fermerVision = () => { if (vision) { vision.el.remove(); vision.retour?.focus(); vision = null; document.body.style.overflow = ''; } };
  const montrer = (imgs, n, retour) => {
    fermerVision();
    const el = document.createElement('div'); el.className = 'visionneuse'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photo agrandie');
    el.innerHTML = '<img alt=""><button class="v-fermer" aria-label="Fermer">×</button><button class="v-prec" aria-label="Photo précédente">‹</button><button class="v-suiv" aria-label="Photo suivante">›</button>';
    const img = $('img', el);
    const aller = (k) => { n = (k + imgs.length) % imgs.length; img.src = imgs[n].src; img.alt = imgs[n].alt; };
    $('.v-fermer', el).onclick = fermerVision; $('.v-prec', el).onclick = () => aller(n - 1); $('.v-suiv', el).onclick = () => aller(n + 1);
    el.addEventListener('click', (e) => { if (e.target === el) fermerVision(); });
    el.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') aller(n - 1); if (e.key === 'ArrowRight') aller(n + 1); });
    let x0; el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) aller(n + (d < 0 ? 1 : -1)); });
    if (imgs.length < 2) { $('.v-prec', el).hidden = true; $('.v-suiv', el).hidden = true; }
    document.body.append(el); document.body.style.overflow = 'hidden'; aller(n); $('.v-fermer', el).focus();
    vision = { el, retour };
  };
  $$('[data-galerie]').forEach((g) => {
    const imgs = $$('img', g);
    $$('.g-item', g).forEach((b) => b.addEventListener('click', () => montrer(imgs, +b.dataset.n, b)));
  });

  /* ---------- afficher plus / filtres articles ---------- */
  $$('[data-afficher-plus]').forEach((liste) => {
    const pas = +liste.dataset.afficherPlus, bouton = liste.nextElementSibling?.classList.contains('a-plus') ? liste.nextElementSibling : null;
    let rub = '', vus = pas;
    const maj = () => {
      const items = $$('.a-item', liste).filter((i) => !rub || i.dataset.rub === rub);
      $$('.a-item', liste).forEach((i) => { i.hidden = true; });
      items.forEach((i, k) => { i.hidden = k >= vus; });
      if (bouton) bouton.hidden = items.length <= vus;
    };
    bouton?.addEventListener('click', () => { vus += pas; maj(); });
    $$('.a-filtres .puce').forEach((p) => p.addEventListener('click', () => {
      $$('.a-filtres .puce').forEach((x) => x.classList.toggle('actif', x === p)); rub = p.dataset.rub; vus = pas; maj();
    }));
  });

  /* ---------- agenda (Google Agenda public de la paroisse) ---------- */
  const AGENDA = {
    calendrier: 'saintlouisenville67@gmail.com',
    cle: 'AIzaSyC3aFIwr-Gl8VKYl9KKxVPcSbIM_GB6cJY',
    anonymiser: [[/bapteme/, 'Baptême'], [/mariage/, 'Mariage'], [/funerailles|obseques|enterrement/, 'Funérailles']],
    reguliers: [/^laudes$/, /^vepres/, /^adoration$/, /^confessions?$/, /^pas de messe/, /^(grand'?\s?)?messe( anticipee)?( \(missel de paul vi\))?$/, /^catechisme$/, /^patronage$/, /^rosaire/, /^chapelet/, /^aumonerie/, /^preparation a la confirmation/, /bapteme/, /mariage/, /funerailles|obseques/],
  };
  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").trim();
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const cleJour = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const heure = (d) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(d).replace(':', 'h').replace(/h00$/, 'h');
  const plus = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const jourLong = (iso) => { const d = new Date(iso + 'T12:00:00'); return `${JOURS[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}`; };
  const auj = cleJour(new Date());
  const dateAj = $('[data-aj-date]'); if (dateAj) dateAj.textContent = jourLong(auj);
  const zonesAgenda = $('[data-aujourdhui]') || $('[data-avenir]') || $('[data-prochaines]');
  const chargerAgenda = (jours) => {
    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(AGENDA.calendrier)}/events?key=${AGENDA.cle}&singleEvents=true&orderBy=startTime&maxResults=600&timeZone=Europe/Paris&timeMin=${auj}T00:00:00Z&timeMax=${plus(auj, jours)}T00:00:00Z&fields=${encodeURIComponent('items(summary,location,description,start,end,status)')}`;
    return fetch(url).then((r) => r.ok ? r.json() : Promise.reject(r.status)).then((d) => (d.items || []).filter((e) => e.status !== 'cancelled' && e.summary).map((e) => {
      const t = norm(e.summary); let titre = e.summary.trim();
      AGENDA.anonymiser.forEach(([r, x]) => { if (r.test(t)) titre = x; });
      const debut = e.start.dateTime ? new Date(e.start.dateTime) : null;
      return { jour: debut ? cleJour(debut) : e.start.date, heure: debut ? heure(debut) : '', titre, lieu: e.location || '', description: e.description || '', recurrent: AGENDA.reguliers.some((r) => r.test(t)), journee: !debut };
    }));
  };
  if (zonesAgenda) {
    chargerAgenda(60).then((evts) => {
      const aj = $('[data-aujourdhui]');
      if (aj) {
        const du = evts.filter((e) => e.jour === auj);
        const fetes = du.filter((e) => e.journee), hr = du.filter((e) => !e.journee);
        $('.aj-attente', aj).outerHTML = (fetes.length ? `<p class="aj-fete">${fetes.map((e) => esc(e.titre)).join(' · ')}</p>` : '') + (hr.length
          ? `<ul class="aj-liste">${hr.map((e) => `<li><time>${e.heure}</time><span>${esc(e.titre)}</span></li>`).join('')}</ul>`
          : '<p class="aj-attente">Aucune célébration inscrite à l\'agenda aujourd\'hui.</p>');
      }
      const av = $('[data-avenir]');
      if (av) {
        const prochains = evts.filter((e) => e.jour > auj && !e.recurrent && !e.journee).slice(0, 6);
        if (prochains.length) {
          $('.avenir-grille', av).innerHTML = prochains.map((e) => `<div class="av-carte"><time>${jourLong(e.jour)}${e.heure ? ' · ' + e.heure : ''}</time><strong>${esc(e.titre)}</strong>${e.lieu ? `<p>${esc(e.lieu)}</p>` : ''}</div>`).join('');
          av.hidden = false;
        }
      }
      $$('[data-prochaines]').forEach((z) => {
        const mots = norm(z.dataset.prochaines).split(',').map((m) => m.trim()).filter(Boolean);
        const l = evts.filter((e) => !e.journee && (!mots.length || mots.some((m) => norm(e.titre + ' ' + e.description).includes(m)))).slice(0, 8);
        $('.pd-liste', z).innerHTML = l.length ? l.map((e) => `<li><time>${jourLong(e.jour)}${e.heure ? ' · ' + e.heure : ''}</time><span>${esc(e.titre)}</span></li>`).join('') : '<li class="pd-attente">Pas de date prévue pour le moment.</li>';
      });
    }).catch(() => {
      const a = $('[data-aujourdhui] .aj-attente'); if (a) a.textContent = 'Consultez les horaires et l\'agenda.';
      $$('[data-prochaines] .pd-liste').forEach((z) => { z.innerHTML = '<li class="pd-attente">Consultez l\'agenda de la paroisse.</li>'; });
    });
  }

  /* ---------- recherche ---------- */
  const rech = $('[data-recherche]');
  if (rech) {
    const champ = $('input', rech), res = $('.rech-res'), info = $('.rech-info');
    const plat = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
    let index = null;
    const chercher = () => {
      const q = plat(champ.value.trim());
      history.replaceState(null, '', q ? '?q=' + encodeURIComponent(champ.value.trim()) : location.pathname);
      if (!q) { res.innerHTML = ''; info.textContent = ''; return; }
      const mots = q.split(/\s+/).filter((m) => m.length > 1);
      const scores = index.map((p) => {
        let s = 0; const t = plat(p.t), c = p.c;
        for (const m of mots) { if (t.includes(m)) s += 10; if (p.k && plat(p.k).includes(m)) s += 6; const n = c.split(m).length - 1; if (!n && !t.includes(m)) return [p, 0]; s += Math.min(n, 5); }
        return [p, s];
      }).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 30);
      info.textContent = scores.length ? `${scores.length} résultat${scores.length > 1 ? 's' : ''}` : 'Aucun résultat. Essayez un autre mot, ou écrivez-nous.';
      res.innerHTML = scores.map(([p]) => `<li><small>${esc(p.r || '')}</small><br><a href="${p.u}">${esc(p.t)}</a><p>${esc(p.x)}</p></li>`).join('');
    };
    fetch('/recherche/index.json').then((r) => r.json()).then((d) => {
      index = d; const q = new URLSearchParams(location.search).get('q'); if (q) champ.value = q; chercher();
      let t; champ.addEventListener('input', () => { clearTimeout(t); t = setTimeout(chercher, 150); });
    });
    rech.addEventListener('submit', (e) => { e.preventDefault(); if (index) chercher(); });
  }

  /* ---------- Suivre la messe ---------- */
  const sm = $('[data-suivre-messe]');
  if (sm) {
    let choix = 'grande';
    try { choix = localStorage.getItem('messe') || 'grande'; } catch (e) { /* stockage indisponible */ }
    const appliquer = (c) => { choix = c; sm.dataset.messe = c; $$('[data-choix]', sm).forEach((b) => b.setAttribute('aria-pressed', b.dataset.choix === c)); try { localStorage.setItem('messe', c); } catch (e) { /* rien */ } };
    appliquer(choix);
    $$('[data-choix]', sm).forEach((b) => b.addEventListener('click', () => appliquer(b.dataset.choix)));
    const cartes = $('.sm-cartes', sm);
    $$('[data-frise]', sm).forEach((b) => b.addEventListener('click', () => cartes.scrollBy({ left: +b.dataset.frise * cartes.clientWidth * 0.85, behavior: 'smooth' })));
    const moments = $$('.sm-moment', sm), cat = $('#catechumenes'), fid = $('#fideles'), fin = $('#fin-deroule');
    const barre = { cat: $('[data-prog=cat]'), fid: $('[data-prog=fid]') }, nom = $('[data-prog-nom]');
    const prog = () => {
      const y = innerHeight * 0.35, pos = (el) => el.getBoundingClientRect().top;
      const pc = (a, b) => Math.max(0, Math.min(1, (y - pos(a)) / Math.max(1, pos(b) - pos(a))));
      barre.cat.style.width = pc(cat, fid) * 100 + '%'; barre.fid.style.width = pc(fid, fin) * 100 + '%';
      const vis = moments.filter((m) => m.offsetParent && pos(m) < y).pop();
      nom.textContent = vis ? $('h4', vis).textContent : '';
    };
    addEventListener('scroll', () => requestAnimationFrame(prog), { passive: true }); prog();
  }
})();
