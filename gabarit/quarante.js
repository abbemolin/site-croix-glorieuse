// Les 40 Heures : inscription aux heures d'adoration (bloc « Formulaire » → 40 Heures).
// Les données viennent du serveur du secrétariat (QuaranteHeures.gs) : seulement le nombre d'adorateurs, jamais les noms.
// ?m=… : lien personnel reçu par mail (voir ses heures, en ajouter, se désinscrire jusqu'à la veille).
(() => {
  const racine = document.querySelector('[data-quarante]');
  if (!racine) return;
  const URL_SCRIPT = racine.dataset.url, M = new URLSearchParams(location.search).get('m') || '';
  const HEURE = 3600000, TZ = 'Europe/Paris', TEL = '<a href="tel:0388360842">03 88 36 08 42</a>';
  let e = null, choix = new Set(), conseil = '', vue = '', message = '', merci = null, occupe = false, aRetirer = '', toutVoir = false;
  const f = { nom: '', email: '', telephone: '' };
  const h = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = (iso) => Number(new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).formatToParts(new Date(iso)).find((x) => x.type === 'hour').value);
  const nomH = (n) => (n === 0 ? 'minuit' : n + ' h');
  const jour = (iso) => new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
  const court = (iso) => `${new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', timeZone: TZ })} ${nomH(num(iso))}`;
  const creneau = (iso) => `${nomH(num(iso))} – ${nomH((num(iso) + 1) % 24)}`;
  const long = (iso) => `${jour(iso)}, de ${nomH(num(iso))} à ${nomH((num(iso) + 1) % 24)}`;
  const s = (n) => (n > 1 ? 's' : '');
  const passee = (x) => new Date(x.debut).getTime() <= Date.now();
  const libre = (x) => !x.ferme && !passee(x);
  const miennes = () => new Set((e.moi ? e.moi.heures : []).map((x) => x.debut));
  const parHeure = () => e.par_heure || 2;

  async function appel(action, p) {
    let r;
    try { r = await (await fetch(URL_SCRIPT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, payload: M && !perdu ? { m: M, ...p } : { ...p } }) })).json(); }
    catch { throw new Error('La connexion n\'a pas fonctionné. Vérifiez votre réseau, puis réessayez.'); }
    if (!r.ok) throw Object.assign(new Error(r.message || 'Erreur'), { code: r.code });
    return r.data;
  }
  let perdu = false;   // lien personnel qui n'est plus valable : la page reste utilisable

  // Heures à pourvoir d'abord : sans personne, puis avec un seul adorateur
  const besoin = () => { const m = miennes(), l = e.heures.filter((x) => libre(x) && !m.has(x.debut) && !choix.has(x.debut)); return [l.filter((x) => !x.n), l.filter((x) => x.n && x.n < parHeure())]; };
  function proches(iso) {
    const t = new Date(iso).getTime(), [vides, seules] = besoin(), tri = (l) => l.slice().sort((a, b) => Math.abs(new Date(a.debut) - t) - Math.abs(new Date(b.debut) - t));
    return [...tri(vides), ...tri(seules)].slice(0, 3).sort((a, b) => a.debut.localeCompare(b.debut));
  }
  const pastille = (x) => `<button type="button" class="qh-p" data-h="${x.debut}">${h(court(x.debut))}</button>`;

  function tete() {
    const ouvertes = e.heures.filter((x) => !x.ferme), ok = ouvertes.filter((x) => x.n >= parHeure()).length;
    if (e.termine) return '<div class="qh-carte"><h2>Les 40 Heures sont terminées</h2><p>Merci à tous ceux qui ont veillé auprès du Saint Sacrement.</p></div>';
    if (!e.ouvert) return `<div class="qh-carte"><h2>Les inscriptions ouvriront bientôt</h2><p>Les 40 Heures auront lieu du ${h(jour(e.debut))} à ${nomH(num(e.debut))} au ${h(jour(e.fin))} à ${nomH(num(e.fin))}.</p></div>`;
    const [vides, seules] = besoin(), mesure = `<div class="qh-mesure"><div class="qh-barre" role="img" aria-label="${ok} heures assurées sur ${ouvertes.length}"><i style="width:${ouvertes.length ? Math.round(ok / ouvertes.length * 100) : 0}%"></i></div><p>${ok} heure${s(ok)} sur ${ouvertes.length} ${ok > 1 ? 'ont' : 'a'} ses deux adorateurs</p></div>`.replace('ont ses', 'ont leurs');
    if (!vides.length && !seules.length && !choix.size) return `<div class="qh-carte qh-complet"><h2>Toutes les heures sont assurées</h2><p>Deo gratias ! Vous pouvez encore venir : choisissez l'heure qui vous convient, ou poussez simplement la porte de l'église. Plus nous sommes nombreux, plus Notre Seigneur est adoré.</p></div>`;
    const l = vides.length ? vides : seules, vus = toutVoir ? l : l.slice(0, 8);
    return `<div class="qh-carte">${l.length ? `<h2>On a besoin de vous</h2><p>${vides.length ? `${vides.length} heure${s(vides.length)} n'${vides.length > 1 ? 'ont' : 'a'} encore personne :` : `Il manque un adorateur à ${seules.length > 1 ? 'ces heures' : 'cette heure'} :`}</p><div class="qh-ps">${vus.map(pastille).join('')}${l.length > vus.length ? `<button type="button" class="qh-plus" data-a="tout">et ${l.length - vus.length} autre${s(l.length - vus.length)}</button>` : ''}</div>` : '<h2>Merci !</h2><p>Avec votre choix, toutes les heures seront pourvues.</p>'}${mesure}</div>`;
  }
  function mesHeures() {
    if (!e.moi || e.termine) return '';
    const l = e.moi.heures;
    return `<div class="qh-carte qh-moi"><h2>${l.length > 1 ? 'Vos heures' : 'Votre heure'}</h2><p class="qh-nom">${h(e.moi.nom)}</p>${l.length ? `<ul>${l.map((x) => `<li><span>${h(long(x.debut))}</span>${aRetirer === x.debut
      ? `<span class="qh-sur"><button type="button" class="btn btn-plein" data-a="retirer-oui"${occupe ? ' disabled' : ''}>${occupe ? 'Un instant…' : 'Me désinscrire'}</button><button type="button" class="btn" data-a="retirer-non">Garder</button></span>`
      : x.modifiable ? `<button type="button" class="qh-lien" data-retirer="${x.debut}">Me désinscrire</button>` : ''}</li>`).join('')}</ul>` : '<p>Vous n\'êtes inscrit à aucune heure. Vous pouvez en choisir une ci-dessous.</p>'}${l.some((x) => !x.modifiable) ? `<p class="qh-note">Le jour même, appelez le secrétariat en cas d'empêchement : ${TEL}.</p>` : ''}</div>`;
  }
  function etatHeure(x) {
    if (x.ferme) return h(x.ferme);
    if (passee(x)) return 'Passée';
    if (!x.n) return 'Personne encore';
    const manque = parHeure() - x.n;
    return manque > 0 ? `${x.n} adorateur, il en manque ${manque}` : `Assurée · ${x.n} adorateurs`;
  }
  function grille() {
    const m = miennes(), jours = new Map();
    e.heures.forEach((x) => { const j = jour(x.debut); if (!jours.has(j)) jours.set(j, []); jours.get(j).push(x); });
    return `<h2 class="qh-t">Toutes les heures</h2>${[...jours].map(([j, l]) => `<section class="qh-jour"><h3>${h(j)}</h3><div class="qh-g">${l.map((x) => {
      const n = num(x.debut), nuit = n >= 22 || n < 6, mien = m.has(x.debut), pris = choix.has(x.debut), off = !e.ouvert || !libre(x) || mien;
      const cl = x.ferme ? 'ferme' : passee(x) ? 'passee' : !x.n ? 'vide' : x.n < parHeure() ? 'seule' : 'pleine';
      return `<button type="button" class="qh-h qh-${cl}${nuit ? ' qh-nuit' : ''}" data-h="${x.debut}" aria-pressed="${pris}"${off ? ' disabled' : ''}><b>${creneau(x.debut)}</b><span>${mien ? 'Vous êtes inscrit' : pris ? 'Choisie' : etatHeure(x)}</span></button>${conseil === x.debut ? blocConseil(x) : ''}`;
    }).join('')}</div></section>`).join('')}`;
  }
  function blocConseil(x) {
    const l = proches(x.debut);
    return `<div class="qh-conseil" role="status"><p><b>Cette heure a déjà ses ${x.n} adorateurs.</b> Pourriez-vous en prendre une autre, où Notre Seigneur vous attend ?</p><div class="qh-ps">${l.map(pastille).join('')}</div><button type="button" class="qh-lien" data-quand-meme="${x.debut}">Je choisis quand même ${h(creneau(x.debut))}</button></div>`;
  }
  const champ = (k, l, type, auto) => `<div${k === 'nom' ? ' class="fs-large"' : ''}><label for="qh-${k}">${l}</label><input id="qh-${k}" data-k="${k}" type="${type}" autocomplete="${auto}" value="${h(f[k])}"></div>`;
  function inscription() {
    const l = [...choix].sort();
    return `<div class="fs qh-form" id="qh-form"><h2>Votre inscription</h2><ul class="qh-choisies">${l.map((x) => `<li><span>${h(long(x))}</span><button type="button" class="qh-lien" data-oter="${x}">Retirer</button></li>`).join('')}</ul>${e.moi ? ''
      : `<div class="fs-grille">${champ('nom', 'Votre prénom et votre nom', 'text', 'name')}${champ('email', 'E-mail', 'email', 'email')}${champ('telephone', 'ou téléphone', 'tel', 'tel')}</div><p class="fs-note">Avec une adresse e-mail, vous recevez une confirmation et un rappel. Une inscription vaut pour une personne : à deux, inscrivez-vous chacun.</p><div class="fs-piege" aria-hidden="true"><input id="qh-site" tabindex="-1" autocomplete="off" aria-label="Site"></div>`}
      ${message ? `<p class="fs-msg fs-ko" role="alert">${h(message)}</p>` : ''}<p class="qh-actions"><button type="button" class="btn btn-plein fs-envoyer" data-a="envoyer"${occupe ? ' disabled' : ''}>${occupe ? 'Inscription…' : l.length > 1 ? `M'inscrire à ces ${l.length} heures` : 'M\'inscrire à cette heure'}</button><button type="button" class="btn" data-a="autre">Choisir une autre heure</button></p>${e.moi ? '' : '<p class="fs-note">Votre nom n\'est pas affiché sur le site. Vos coordonnées servent seulement aux 40 Heures et sont effacées un mois après.</p>'}</div>`;
  }
  function remerciement() {
    return `<div class="qh-carte qh-complet" id="qh-merci" tabindex="-1"><h2>Merci, votre inscription est enregistrée</h2><ul>${merci.heures.slice().sort().map((x) => `<li><span>${h(long(x))}</span></li>`).join('')}</ul><p>${h(e.lieu)}. ${h(e.porte)}</p><p>${merci.mail ? 'Un mail de confirmation vient de vous être envoyé, avec un lien pour changer d\'heure si besoin.' : merci.mail === false ? 'Le mail de confirmation n\'a pas pu partir : notez bien votre heure.' : `Notez bien votre heure. Pour en changer, appelez le secrétariat : ${TEL}.`}</p></div>`;
  }
  function rendre() {
    const actif = document.activeElement && racine.contains(document.activeElement) ? document.activeElement.dataset.h : '';
    racine.innerHTML = (message && vue !== 'form' ? `<p class="fs-msg fs-ko" role="alert">${h(message)}</p>` : '') + (merci ? remerciement() : '') + mesHeures() +
      (vue === 'form' ? inscription() : tete() + (e.termine ? '' : grille() + (e.porte ? `<p class="qh-porte">${h(e.porte)}</p>` : ''))) +
      (choix.size && vue !== 'form' ? `<div class="qh-bas"><span>${choix.size} heure${s(choix.size)} choisie${s(choix.size)}</span><button type="button" class="btn btn-or" data-a="suite">Continuer</button></div>` : '');
    if (actif && vue !== 'form') { const b = racine.querySelector(`.qh-h[data-h="${actif}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  const voir = (sel, block = 'start') => { const x = racine.querySelector(sel); if (x) x.scrollIntoView({ block }); return x; };

  async function lancer(fn) {
    occupe = true; message = ''; rendre();
    try { await fn(); } catch (x) {
      message = x.message;
      if (x.code === 'FERME' || x.code === 'INVALIDE') { try { e = await appel('qh.public'); [...choix].forEach((k) => { const y = e.heures.find((z) => z.debut === k); if (!y || !libre(y)) choix.delete(k); }); if (!choix.size) vue = ''; } catch { /* la liste affichée reste */ } }
    }
    occupe = false; rendre();
  }
  function envoyer() {
    if (!e.moi) {
      const mail = f.email.trim(), tel = f.telephone.replace(/\D/g, '');
      const faux = f.nom.trim().length < 2 ? ['nom', 'Indiquez votre prénom et votre nom.'] : mail && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(mail) ? ['email', 'Cette adresse e-mail n\'est pas valable.'] : !mail && tel.length < 9 ? ['email', 'Indiquez une adresse e-mail ou un numéro de téléphone.'] : null;
      if (faux) { message = faux[1]; rendre(); const z = document.getElementById('qh-' + faux[0]); z.setAttribute('aria-invalid', 'true'); z.focus(); return; }
    }
    const piege = document.getElementById('qh-site');
    lancer(async () => {
      const r = e.moi ? await appel('qh.ajouter', { heures: [...choix] }) : await appel('qh.inscrire', { ...f, heures: [...choix], site_web: piege ? piege.value : '' });
      merci = r.inscrit || null; e = r; choix.clear(); vue = ''; conseil = '';
    }).then(() => { if (merci && !message) { const x = voir('#qh-merci'); if (x) x.focus({ preventScroll: true }); } });
  }
  racine.addEventListener('input', (ev) => { const k = ev.target.dataset.k; if (k) f[k] = ev.target.value; });
  racine.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b || occupe) return;
    const d = b.dataset;
    if (d.a !== 'envoyer') message = '';
    if (d.h) {
      const x = e.heures.find((y) => y.debut === d.h), pastilleCliquee = b.classList.contains('qh-p');
      merci = null;
      if (choix.has(d.h)) { choix.delete(d.h); conseil = ''; }
      else if (x.n >= parHeure() && besoin().some((l) => l.length) && conseil !== d.h) conseil = d.h;
      else { choix.add(d.h); conseil = ''; }
      rendre();
      if (conseil) voir('.qh-conseil', 'nearest'); else if (pastilleCliquee) voir(`.qh-h[data-h="${d.h}"]`, 'center');
    } else if (d.quandMeme) { choix.add(d.quandMeme); conseil = ''; rendre(); }
    else if (d.oter) { choix.delete(d.oter); if (!choix.size) vue = ''; rendre(); }
    else if (d.retirer) { aRetirer = d.retirer; merci = null; rendre(); }
    else if (d.a === 'retirer-non') { aRetirer = ''; rendre(); }
    else if (d.a === 'retirer-oui') lancer(async () => { e = await appel('qh.retirer', { heure: aRetirer }); aRetirer = ''; });
    else if (d.a === 'tout') { toutVoir = true; rendre(); }
    else if (d.a === 'suite') { vue = 'form'; conseil = ''; merci = null; rendre(); voir('#qh-form'); }
    else if (d.a === 'autre') { vue = ''; rendre(); voir('.qh-t'); }
    else if (d.a === 'envoyer') envoyer();
    else if (d.a === 'recharger') charger();
  });
  async function charger() {
    racine.innerHTML = '<p class="ev-info">Chargement des heures…</p>';
    try { e = await appel('qh.public'); }
    catch (x) {
      if (x.code === 'LIEN' && !perdu) { perdu = true; message = 'Ce lien personnel n\'est plus valable.'; try { e = await appel('qh.public'); } catch { /* ci-dessous */ } }
      if (!e) { racine.innerHTML = `<div class="qh-carte"><p>Les heures d'adoration n'ont pas pu être affichées.</p><p><button type="button" class="btn" data-a="recharger">Réessayer</button></p><p class="qh-note">Vous pouvez aussi vous inscrire auprès du secrétariat : ${TEL}.</p></div>`; return; }
    }
    rendre();
  }
  charger();
  // Retour sur la page : le nombre d'adorateurs est relu, sans toucher à une saisie en cours
  document.addEventListener('visibilitychange', () => { if (!document.hidden && e && !vue && !occupe && !aRetirer) appel('qh.public').then((r) => { e = r; rendre(); }, () => {}); });
})();
