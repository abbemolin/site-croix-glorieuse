// Podcasts amis : lecture de leur flux public (RSS) au moment de la construction du site (chaque heure).
// Rien n'est copié : les sons restent chez eux ; le site reprend titres, présentations, dates et adresses des fichiers.

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê', ocirc: 'ô', icirc: 'î', ucirc: 'û' };
const decoder = (s) => String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, c) =>
  c[0] === '#' ? String.fromCodePoint(c[1] === 'x' || c[1] === 'X' ? parseInt(c.slice(2), 16) : +c.slice(1)) : ENTITES[c.toLowerCase()] ?? m);
const texte = (s) => {
  s = String(s || '').replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1');
  s = decoder(s.replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, ''));
  return decoder(s).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').replace(MENTIONS, '').trim();
};
// mentions publicitaires des hébergeurs, sans intérêt sur le site
const MENTIONS = /\s*(Hébergé par|Hosted (on|by)) (Ausha|Acast|Spotify for Creators|Anchor|Podcastics|Audiomeans)[^\n]*?(\.\s*(Visitez|See|Visit) \S+ (pour plus d'informations|for (more )?(privacy )?information)\.?)?\s*$/gim;
const balise = (x, nom) => { const m = x.match(new RegExp(`<${nom}(?:\\s[^>]*)?>([\\s\\S]*?)</${nom}>`, 'i')); return m ? m[1] : ''; };
const attribut = (x, nom, at) => { const m = x.match(new RegExp(`<${nom}\\s[^>]*?${at}=["']([^"']+)["']`, 'i')); return m ? decoder(m[1]) : ''; };
const duree = (d) => { d = String(d || '').trim(); if (!d) return 0; if (/^\d+$/.test(d)) return +d; return d.split(':').map(Number).reduce((a, b) => a * 60 + b, 0) || 0; };
const iso = (d) => { const t = new Date(d); return isNaN(t) ? '' : new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const hache = (s) => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.codePointAt(0)) >>> 0; return h.toString(36); };

/** Lit un flux RSS de podcast : { titre, auteurs, description, image, lien, episodes:[{ id, titre, description, src, duree, date, lien }] } */
export function lireFlux(xml) {
  const canal = xml.split(/<item[\s>]/i)[0];
  const items = xml.split(/<item[\s>]/i).slice(1).map((x) => x.split(/<\/item>/i)[0]);
  return {
    titre: texte(balise(canal, 'title')),
    auteurs: texte(balise(canal, 'itunes:author')),
    description: texte(balise(canal, 'description') || balise(canal, 'itunes:summary')),
    image: attribut(canal, 'itunes:image', 'href') || texte(balise(balise(canal, 'image'), 'url')),
    lien: texte(balise(canal, 'link')),
    episodes: items.map((x) => {
      const src = attribut(x, 'enclosure', 'url');
      const guid = texte(balise(x, 'guid')) || src;
      return { id: 'a' + hache(guid), titre: texte(balise(x, 'title')), description: texte(balise(x, 'itunes:summary') || balise(x, 'description')),
        src, duree: duree(texte(balise(x, 'itunes:duration'))), date: iso(texte(balise(x, 'pubDate'))), lien: texte(balise(x, 'link')),
        image: attribut(x, 'itunes:image', 'href') };
    }).filter((e) => e.src && /^https:\/\//.test(e.src)),
  };
}

/** Charge les podcasts amis de sons.json ; un flux injoignable n'empêche pas la construction (carte avec liens seulement). */
export async function chargerAmis(amis = []) {
  return Promise.all(amis.filter((a) => a && a.id && !a.masque).map(async (a) => {
    let f = null;
    if (a.flux) {
      try {
        const r = await fetch(a.flux, { headers: { 'User-Agent': 'croix-glorieuse.org (site de paroisse)' }, signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        f = lireFlux(await r.text());
      } catch (e) { console.warn(`Podcast ami « ${a.titre || a.id} » : flux illisible (${e.message})`); }
    }
    const episodes = (f ? f.episodes : []).slice(0, Math.max(1, +a.nombre || 30));
    return {
      id: a.id, ami: true, ordre: 'recent',
      titre: a.titre || (f && f.titre) || a.id,
      description: a.description || (f && f.description) || '',
      image: a.image || (f && f.image) || '',
      auteurs: a.auteurs || (f && f.auteurs) || '',
      liens: a.liens || {}, site: a.site || (f && f.lien) || '',
      fluxLu: !!f,
      episodes,
    };
  }));
}
