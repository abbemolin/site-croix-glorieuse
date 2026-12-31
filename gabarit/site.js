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
  const majHaut = () => document.documentElement.style.setProperty('--haut-entete', entete.offsetHeight + 'px');
  majHaut(); addEventListener('resize', majHaut);

  /* ---------- cartes d'action à plusieurs choix (ex. baptême enfant / adulte) ---------- */
  const fermerChoix = (sauf) => $$('.t-choix.ouvert').forEach((c) => { if (c !== sauf) { c.classList.remove('ouvert'); $('.t-ouvrir', c).setAttribute('aria-expanded', 'false'); } });
  $$('.t-choix').forEach((c) => {
    const b = $('.t-ouvrir', c);
    b.addEventListener('click', () => { const o = !c.classList.contains('ouvert'); fermerChoix(c); c.classList.toggle('ouvert', o); b.setAttribute('aria-expanded', o); });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.t-choix')) fermerChoix(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerChoix(); });

  /* ---------- frise de rencontres (bloc « programme ») ---------- */
  $$('[data-programme]').forEach((z) => {
    const auj = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const rail = $('.pg-rail', z), g = $('.pg-g', z), d = $('.pg-d', z), cartes = $$('.pg-c', z);
    const hist = z.dataset.programme === 'histoire';
    const proch = hist ? null : cartes.find((c) => c.dataset.date && c.dataset.date >= auj);
    if (!hist) cartes.forEach((c) => { if (c.dataset.date && c.dataset.date < auj) c.classList.add('passee'); });
    if (proch) { proch.classList.add('prochaine'); $('.pg-badge', proch).hidden = false; }
    const cible = proch || (!hist && cartes.length && cartes.every((c) => c.classList.contains('passee')) ? cartes[cartes.length - 1] : null);
    if (cible) rail.scrollLeft = Math.max(0, cible.offsetLeft - rail.offsetLeft - (cible.previousElementSibling ? cible.offsetWidth * 0.35 : 0));
    const maj = () => { g.hidden = rail.scrollLeft < 8; d.hidden = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8; };
    g.addEventListener('click', () => rail.scrollBy({ left: -rail.clientWidth * 0.8, behavior: 'smooth' }));
    d.addEventListener('click', () => rail.scrollBy({ left: rail.clientWidth * 0.8, behavior: 'smooth' }));
    rail.addEventListener('scroll', () => requestAnimationFrame(maj), { passive: true }); addEventListener('resize', maj); maj();
  });

  /* ---------- bandeau d'avis et fenêtre d'accueil (selon leurs dates) ---------- */
  const dansLesDates = (el) => { const n = Date.now(), d = el.dataset.debut, f = el.dataset.fin; return (!d || new Date(d) <= n) && (!f || new Date(f) > n); };
  const bd = $('[data-bandeau]'); if (bd && bd.textContent.trim() && dansLesDates(bd)) bd.hidden = false;
  const pop = $('[data-popup]');
  if (pop && dansLesDates(pop)) {
    const cle = 'popup-vu-' + pop.dataset.popup;
    let vu = false; try { vu = localStorage.getItem(cle) === '1'; } catch (e) { /* rien */ }
    if (!vu) {
      const fermerPop = () => { pop.hidden = true; document.body.style.overflow = ''; try { localStorage.setItem(cle, '1'); } catch (e) { /* rien */ } };
      const ouvrirPop = () => { pop.hidden = false; document.body.style.overflow = 'hidden'; $('.popup-fermer', pop).focus(); };
      const cadre = $('iframe[data-code]', pop);
      if (!cadre) setTimeout(ouvrirPop, 600);
      else {
        // HTML collé : chargé seulement si la fenêtre doit s'afficher, montré une fois sa hauteur connue (4 s au plus)
        let ouvert = false, h = 0;
        const montrerPop = () => { if (ouvert) return; ouvert = true; pop.classList.remove('popup-attend'); ouvrirPop(); };
        addEventListener('message', (e) => {
          const m = e.data; if (e.source !== cadre.contentWindow || !m || !m.popup) return;
          if (m.fermer) fermerPop();
          if (m.vu) { try { localStorage.setItem(cle, '1'); } catch (x) { /* rien */ } }
          // Après la première mesure, la hauteur ne fait que grandir (pas de va-et-vient avec les hauteurs en « vh »)
          if (m.hauteur > 0) { if (m.hauteur > h) { h = m.hauteur; cadre.style.height = h + 'px'; } montrerPop(); }
        });
        setTimeout(() => { pop.classList.add('popup-attend'); pop.hidden = false; cadre.srcdoc = cadre.dataset.code; setTimeout(montrerPop, 4000); }, 600);
      }
      $('.popup-fermer', pop).addEventListener('click', fermerPop);
      pop.addEventListener('click', (e) => { if (e.target === pop) fermerPop(); });
      $$('.popup-btn', pop).forEach((b) => b.addEventListener('click', () => { try { localStorage.setItem(cle, '1'); } catch (e) { /* rien */ } }));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) fermerPop(); });
    }
  }

  /* ---------- galerie / visionneuse ---------- */
  // Plein écran, flèches, glisser du doigt, compteur et légende ; pas de téléchargement (clic droit, glisser, appui long bloqués)
  let vision = null;
  const fermerVision = () => {
    if (!vision) return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    vision.el.remove(); vision.retour?.focus(); vision = null; document.body.style.overflow = '';
  };
  const montrer = (imgs, n, retour) => {
    fermerVision();
    const el = document.createElement('div'); el.className = 'visionneuse'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photo agrandie'); el.tabIndex = -1;
    el.innerHTML = '<figure class="v-cadre"><img alt="" draggable="false"><span class="v-voile" aria-hidden="true"></span></figure><p class="v-legende" aria-live="polite"></p><span class="v-compte"></span>'
      + '<button class="v-ecran" aria-label="Plein écran" title="Plein écran"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>'
      + '<button class="v-fermer" aria-label="Fermer" title="Fermer (Échap)">×</button><button class="v-prec" aria-label="Photo précédente">‹</button><button class="v-suiv" aria-label="Photo suivante">›</button>';
    const img = $('img', el), leg = $('.v-legende', el), cpt = $('.v-compte', el);
    const legende = (i) => [i.closest('figure')?.querySelector('figcaption')?.textContent.trim() || i.alt || '', i.dataset.credit || ''].filter(Boolean).join(' — ');
    const aller = (k) => {
      n = (k + imgs.length) % imgs.length; const i = imgs[n];
      img.classList.remove('v-pret'); img.src = i.currentSrc || i.src; img.alt = i.alt;
      leg.textContent = legende(i); leg.hidden = !leg.textContent; cpt.textContent = imgs.length > 1 ? (n + 1) + ' / ' + imgs.length : '';
      [n + 1, n - 1].forEach((j) => { const x = imgs[(j + imgs.length) % imgs.length]; if (x) new Image().src = x.currentSrc || x.src; });   // préchargement
    };
    img.addEventListener('load', () => img.classList.add('v-pret'));
    $('.v-fermer', el).onclick = fermerVision; $('.v-prec', el).onclick = () => aller(n - 1); $('.v-suiv', el).onclick = () => aller(n + 1);
    const ecran = $('.v-ecran', el);
    if (!el.requestFullscreen) ecran.hidden = true;
    ecran.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => {});
    el.addEventListener('click', (e) => { if (e.target === el || e.target.classList.contains('v-cadre')) fermerVision(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('dragstart', (e) => e.preventDefault());
    el.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') aller(n - 1); if (e.key === 'ArrowRight') aller(n + 1); if (e.key === 'Tab') { e.preventDefault(); const b = $$('button:not([hidden])', el); b[(b.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); } });
    let x0, y0; el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) aller(n + (dx < 0 ? 1 : -1)); else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) fermerVision(); });
    if (imgs.length < 2) { $('.v-prec', el).hidden = true; $('.v-suiv', el).hidden = true; }
    document.body.append(el); document.body.style.overflow = 'hidden'; aller(n); $('.v-fermer', el).focus();
    vision = { el, retour };
  };
  // Articles : toutes les photos (en-tête, photos, galeries, photos dans le texte) s'ouvrent dans une même visionneuse
  $$('[data-visionneuse]').forEach((art) => {
    const imgs = $$('img', art).filter((i) => !i.closest('a') && !i.closest('.b-tuiles') && (i.naturalWidth || +i.getAttribute('width') || 300) >= 200);
    imgs.forEach((i, k) => {
      const cible = i.closest('.g-item') || i;
      cible.classList.add('v-agrandir');
      if (cible === i) { i.tabIndex = 0; i.setAttribute('role', 'button'); i.setAttribute('aria-label', 'Agrandir la photo' + (i.alt ? ' : ' + i.alt : '')); }
      cible.addEventListener('click', () => montrer(imgs, k, cible));
      cible.addEventListener('keydown', (e) => { if (cible === i && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); montrer(imgs, k, cible); } });
    });
  });
  $$('[data-galerie]').forEach((g) => {
    if (g.closest('[data-visionneuse]')) return;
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

  // ----- Formulaires du site : lettre (Brevo) et contact (appli du secrétariat) -----
  const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  $$('form[data-fs]').forEach((f) => {
    const msg = $('.fs-msg', f), bouton = $('button[type=submit]', f);
    const dire = (t, ok) => { msg.textContent = t; msg.className = 'fs-msg ' + (ok ? 'fs-ok' : 'fs-ko'); msg.hidden = false; };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const manque = $$('[required]', f).filter((x) => (x.type === 'checkbox' ? !x.checked : !x.value.trim()));
      $$('[aria-invalid]', f).forEach((x) => x.removeAttribute('aria-invalid'));
      if (manque.length) { manque.forEach((x) => x.setAttribute('aria-invalid', 'true')); dire(manque[0].type === 'checkbox' ? 'Merci de cocher la case d\'accord.' : 'Merci de remplir les champs marqués d\'une étoile.', false); manque[0].focus(); return; }
      const mail = $('[type=email]', f);
      if (mail && !MAIL.test(mail.value.trim())) { mail.setAttribute('aria-invalid', 'true'); dire('Cette adresse e-mail ne semble pas valide.', false); mail.focus(); return; }
      const texte = bouton.textContent; bouton.disabled = true; bouton.textContent = 'Envoi…'; msg.hidden = true;
      try {
        if (f.dataset.fs === 'brevo') {
          const d = new FormData();
          d.append('EMAIL', mail.value.trim()); d.append('email_address_check', f.email_address_check.value); d.append('locale', 'fr');
          if ('optin' in f.dataset) d.append('OPT_IN', '1');
          const r = await fetch(f.dataset.action + (f.dataset.action.includes('?') ? '&' : '?') + 'isAjax=1', { method: 'POST', body: d });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || j.success === false) throw new Error(j.message || '');
          f.classList.add('fs-fini'); dire(f.dataset.merci, true);
        } else if (f.dataset.fs === 'demande') {
          const v = (n) => (f.elements[n] ? f.elements[n].value.trim() : '');
          const par = f.querySelector('[name=paroissien]');
          const parV = (f.querySelector('[name=paroissien]:checked') || {}).value || '';
          if (par && !parV) { par.focus(); throw new Error('Merci d\'indiquer si vous êtes paroissiens de La Croix glorieuse.'); }
          if (parV === 'Non' && f.dataset.reserve) throw new Error(f.dataset.reserve);
          const msgD = (parV ? 'Paroissiens de La Croix glorieuse : ' + parV + (v('message') ? '\n\n' : '') : '') + v('message');
          // Mariage : prénom et nom de chacun. « concerne » et « nom » sont composés pour le secrétariat (et pour un serveur pas encore à jour).
          const fia = f.elements.fiance_prenoms ? { fiance_prenoms: v('fiance_prenoms'), fiance_nom: v('fiance_nom'), fiancee_prenoms: v('fiancee_prenoms'), fiancee_nom: v('fiancee_nom') } : null;
          if (fia) for (const k in fia) if (!fia[k]) { f.elements[k].setAttribute('aria-invalid', 'true'); f.elements[k].focus(); throw new Error('Merci d\'indiquer le prénom et le nom de chacun des fiancés.'); }
          // qui remplit : le téléphone et l'e-mail donnés plus bas sont les siens
          const qui = fia ? (f.querySelector('[name=qui]:checked') || {}).value || '' : '';
          if (fia && f.elements.qui && !qui) { f.querySelector('[name=qui]').focus(); throw new Error('Merci d\'indiquer qui remplit la demande : le fiancé ou la fiancée.'); }
          const concerne = fia ? fia.fiance_prenoms + ' et ' + fia.fiancee_prenoms : v('concerne');
          const nomD = fia ? fia.fiance_prenoms + ' ' + fia.fiance_nom + ' et ' + fia.fiancee_prenoms + ' ' + fia.fiancee_nom : v('nom');
          const r = await fetch(f.dataset.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'public.demandeSite', payload: { formulaire: f.dataset.formulaire, prenoms: v('prenoms'), role: (f.querySelector('[name=role]:checked') || {}).value || '', profil: v('profil'), situation: v('situation'), nom: nomD, email: v('email'), telephone: v('telephone'), concerne, ...(fia || {}), ...(qui ? { qui } : {}), date_souhaitee: v('date_souhaitee'), message: msgD, consentement: true, site_web: v('site_web'), page: location.pathname } }) });
          const j = await r.json();
          if (!j.ok) throw new Error(j.message || '');
          f.classList.add('fs-fini'); dire(f.dataset.formulaire === 'cor_unum' ? 'Merci ! Votre inscription a bien été transmise. Nous vous recontacterons pour vous proposer une fraternité.' : fia ? 'Merci ! Votre demande a bien été transmise. La paroisse vous recontactera, puis vous recevrez par e-mail un lien pour compléter votre dossier.' : 'Merci ! Votre demande a bien été transmise au secrétariat. Il vous enverra par e-mail le formulaire complet à remplir.', true);
        } else {
          const v = (n) => (f.elements[n] ? f.elements[n].value.trim() : '');
          const reponse = (f.querySelector('[name=reponse]:checked') || {}).value || '';
          if (f.dataset.fs === 'question' && reponse === 'telephone' && !v('telephone')) { const t = f.elements.telephone; t.setAttribute('aria-invalid', 'true'); t.focus(); throw new Error('Merci d\'indiquer votre numéro de téléphone.'); }
          let message = v('message');
          if ('veille' in f.dataset) {
            const ordre = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'], cr = [...f.querySelectorAll('[name=creneau]:checked')].map((x) => x.value).sort((a, b) => ordre.indexOf(a.slice(0, 3)) - ordre.indexOf(b.slice(0, 3)) || (a < b ? 1 : -1));
            const fq = (f.querySelector('[name=frequence]:checked') || {}).value || '';
            if (!cr.length) { f.querySelector('[name=creneau]').focus(); throw new Error('Merci de cocher au moins un créneau de veille.'); }
            if (!fq) { f.querySelector('[name=frequence]').focus(); throw new Error('Merci d\'indiquer à quelle fréquence vous pourriez veiller.'); }
            message = 'Créneaux de veille proposés : ' + cr.join(', ') + '\nFréquence : ' + fq + (message ? '\n\n' + message : '');
          }
          const r = await fetch(f.dataset.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'public.contact', payload: { type: f.dataset.fs === 'question' ? 'question' : '', reponse, nom: v('nom'), email: v('email'), telephone: v('telephone'), objet: v('objet'), message, consentement: true, site_web: v('site_web'), page: location.pathname } }) });
          const j = await r.json();
          if (!j.ok) throw new Error(j.message || '');
          f.classList.add('fs-fini'); dire(f.dataset.fs === 'question' ? (reponse === 'telephone' ? 'Merci ! Votre question a bien été transmise : un prêtre vous rappellera.' : 'Merci ! Votre question a bien été transmise : un prêtre vous répondra par e-mail.') : 'Merci ! Votre message a bien été envoyé au secrétariat. Nous vous répondrons par e-mail.', true);
        }
        msg.focus && msg.setAttribute('tabindex', '-1'); msg.focus();
      } catch (err) {
        bouton.disabled = false; bouton.textContent = texte;
        dire((err && err.message && err.message.length < 200 ? err.message + ' ' : 'L\'envoi n\'a pas fonctionné. ') + 'Vous pouvez aussi écrire à secretariat@croix-glorieuse.org.', false);
      }
    });
  });
  // Question à un prêtre : le numéro n'est demandé que pour une réponse par téléphone
  $$('form[data-fs="question"]').forEach((f) => {
    const tel = $('.fs-tel', f), maj = () => { tel.hidden = (f.querySelector('[name=reponse]:checked') || {}).value !== 'telephone'; };
    $$('[name=reponse]', f).forEach((r) => r.addEventListener('change', maj)); maj();
  });
  // Lien « #inscription-chef » / « #inscription-membre » : choisit le rôle dans le formulaire Cor Unum
  const choisirRole = () => {
    const m = location.hash.match(/^#inscription-(membre|chef)$/);
    if (!m) return;
    const r = document.querySelector(`[data-formulaire="cor_unum"] [name=role][value=${m[1]}]`);
    if (r) { r.checked = true; r.closest('form').scrollIntoView({ behavior: 'smooth' }); }
  };
  addEventListener('hashchange', choisirRole); choisirRole();
  // Formulaire replié : s'ouvre aussi quand on arrive par son ancre
  const cible = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (cible && cible.tagName === 'DETAILS') cible.open = true;

  // ----- Annonces du secrétariat (lues à l'ouverture de la page ; gardées 5 minutes dans l'onglet) -----
  const zonesAn = $$('[data-annonces]');
  if (zonesAn.length) {
    const url = zonesAn[0].dataset.url;
    const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const quand = (a) => {
      if (!a.event_date) return '';
      const [y, m, j] = a.event_date.split('-').map(Number), d = new Date(y, m - 1, j);
      const h = a.event_heure ? ' · ' + a.event_heure.slice(0, 5).replace(':', ' h ').replace(/ h 00$/, ' h') : '';
      return JOURS[d.getDay()].replace(/^./, (c) => c.toUpperCase()) + ' ' + j + (j === 1 ? 'er' : '') + ' ' + MOIS[m - 1] + (y !== new Date().getFullYear() ? ' ' + y : '') + h;
    };
    const texte = (t) => esc(t || '').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
    const lienA = (a) => a.lien ? `<a class="btn btn-plein an-btn" href="${esc(a.lien)}"${/^https?:/.test(a.lien) && !/croix-glorieuse\.org/.test(a.lien) ? ' target="_blank" rel="noopener"' : ''}>${esc(a.lien_label || 'En savoir plus')}</a>` : '';
    const carte = (a, complet) => {
      const q = quand(a), img = a.image_url ? `<img class="an-img" src="${esc(a.image_url)}" alt="" loading="lazy">` : '';
      return `<article class="an${a.prioritaire ? ' an-prio' : ''}${img ? '' : ' an-sans'}" id="annonce-${esc(a.id)}">${img}<div class="an-corps">${a.prioritaire ? '<span class="an-badge">À la une</span>' : ''}<h3>${esc(a.titre)}</h3>${q ? `<p class="an-date">${icHorloge}${esc(q)}</p>` : ''}${a.description ? `<p class="an-texte${complet ? '' : ' an-court'}">${texte(a.description)}</p>` : ''}${complet ? lienA(a) : `<p class="an-pied">${lienA(a)}<a class="an-suite" href="/annonces/#annonce-${esc(a.id)}">Lire l'annonce</a></p>`}</div></article>`;
    };
    const icHorloge = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>';
    // Ordre : par date de l'événement (la plus proche d'abord), puis sans date, puis passées
    const auj = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const rang = (a) => (!a.event_date ? 1 : a.event_date >= auj ? 0 : 2);
    const trier = (l) => l.slice().sort((a, b) => rang(a) - rang(b) || (rang(a) === 2 ? String(b.event_date).localeCompare(a.event_date) : String(a.event_date || '').localeCompare(b.event_date || '') || String(a.event_heure || '').localeCompare(b.event_heure || '')));
    const petite = (a) => {
      const q = quand(a);
      return `<a class="anb-c" href="/annonces/#annonce-${esc(a.id)}">${a.image_url ? `<img src="${esc(a.image_url)}" alt="" loading="lazy">` : '<span class="anb-sans" aria-hidden="true">✠</span>'}<span class="anb-t">${q ? `<span class="anb-d">${esc(q)}</span>` : ''}<strong>${esc(a.titre)}</strong></span></a>`;
    };
    const bande = (z, l) => {
      const c = $('.an-liste', z);
      c.innerHTML = `<div class="anb"><button type="button" class="anb-fl anb-g" aria-label="Annonces précédentes" hidden>‹</button><div class="anb-rail">${l.map(petite).join('')}<a class="anb-c anb-tout" href="/annonces/"><span>Toutes les annonces</span><span aria-hidden="true">→</span></a></div><button type="button" class="anb-fl anb-d2" aria-label="Annonces suivantes" hidden>›</button></div>`;
      const rail = $('.anb-rail', c), g = $('.anb-g', c), d = $('.anb-d2', c);
      const maj = () => { g.hidden = rail.scrollLeft < 8; d.hidden = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8; };
      g.addEventListener('click', () => rail.scrollBy({ left: -rail.clientWidth * 0.8, behavior: 'smooth' }));
      d.addEventListener('click', () => rail.scrollBy({ left: rail.clientWidth * 0.8, behavior: 'smooth' }));
      rail.addEventListener('scroll', () => requestAnimationFrame(maj), { passive: true }); addEventListener('resize', maj); maj();
    };
    const afficher = (l0) => zonesAn.forEach((z) => {
      const l = trier(l0);
      if (z.dataset.annonces !== 'tout') { if (!l.length) { z.hidden = true; return; } z.hidden = false; bande(z, l); return; }
      const tout = z.dataset.annonces === 'tout', n = tout ? l.length : +z.dataset.annonces;
      const cible = $('.an-liste', z) || z;
      if (!l.length) { if (tout) cible.innerHTML = '<p class="ev-info">Aucune annonce en ce moment. Retrouvez les rendez-vous dans <a href="/horaires/">l\'agenda</a>.</p>'; else z.hidden = true; return; }
      cible.innerHTML = `<div class="an-grille">${l.slice(0, n).map((a) => carte(a, tout)).join('')}</div>`;
      z.hidden = false;
      if (tout && location.hash) { const c = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (c) { c.classList.add('an-vise'); c.scrollIntoView(); } }
    });
    let gardees = null;
    try { const g = JSON.parse(sessionStorage.getItem('annonces') || 'null'); if (g && Date.now() - g.le < 300000) gardees = g.l; } catch (e) { /* stockage indisponible */ }
    if (gardees) afficher(gardees);
    else fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'public.annonces' }) })
      .then((r) => r.json()).then((r) => {
        if (!r.ok) throw new Error(r.message);
        const l = Array.isArray(r.data) ? r.data : [];
        try { sessionStorage.setItem('annonces', JSON.stringify({ le: Date.now(), l })); } catch (e) { /* stockage indisponible */ }
        afficher(l);
      }).catch(() => zonesAn.forEach((z) => { if (z.dataset.annonces === 'tout') z.innerHTML = '<p class="ev-info">Les annonces n\'ont pas pu être chargées. Réessayez dans un moment.</p>'; else z.hidden = true; }));
  }

  // Pied de page sur téléphone : rubriques repliables
  $$('.p-ouvrir').forEach((b) => b.addEventListener('click', () => {
    const l = document.getElementById(b.getAttribute('aria-controls')), o = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', o); l.classList.toggle('ouvert', o);
  }));
  // Audios : rayons défilants (flèches) et « À écouter en ce moment » (périodes calculées à la construction)
  document.querySelectorAll('[data-defile]').forEach((b) => b.addEventListener('click', () => {
    const r = document.getElementById(b.getAttribute('aria-controls')); if (!r) return;
    r.scrollBy({ left: +b.dataset.defile * Math.max(200, r.clientWidth * 0.85), behavior: 'smooth' });
  }));
  document.querySelectorAll('[data-rayon]').forEach((r) => {
    const fl = r.parentNode.querySelectorAll('[data-defile]'); if (!fl.length) return;
    const maj = () => { fl[0].disabled = r.scrollLeft < 4; fl[1].disabled = r.scrollLeft + r.clientWidth > r.scrollWidth - 4; };
    r.addEventListener('scroll', maj, { passive: true }); addEventListener('resize', maj); maj();
  });
  const une = document.querySelector('[data-une]');
  if (une) {
    const d = new Date(), auj = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const ok = [...une.querySelectorAll('[data-periodes]')].filter((c) => c.dataset.periodes.split(',').some((p) => { const [a, b] = p.split(':'); return a <= auj && auj <= b; }))
      .sort((a, b) => a.dataset.prio - b.dataset.prio).slice(0, 4);
    ok.forEach((c) => { c.hidden = false; c.parentNode.appendChild(c); });
    if (ok.length) une.hidden = false;
  }
  // Hauteur réelle de l'en-tête (le menu du téléphone s'ouvre juste dessous)
  const ent = $('.entete');
  if (ent) { const h = () => document.documentElement.style.setProperty('--h-entete', ent.getBoundingClientRect().height + 'px'); h(); addEventListener('resize', h); }
})();
