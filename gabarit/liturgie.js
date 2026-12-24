/* La Croix glorieuse — agenda et textes de la liturgie
   Reprend la logique du bloc « Horaires du jour » de l'ancien site (classement, anonymisation, liens, textes d'AppMesse).
   Chargé seulement sur les pages qui en ont besoin. */
(function(){
  "use strict";
  var CONFIG = {
    calendarId : "saintlouisenville67@gmail.com",
    apiKey     : "AIzaSyC3aFIwr-Gl8VKYl9KKxVPcSbIM_GB6cJY",
    appMesse   : "https://abbemolin.github.io/appMesse/",
    masquer : [],
    anonymiser : [ [/bapteme/, "Baptême"], [/mariage/, "Mariage"], [/funerailles|obseques|enterrement/, "Funérailles"] ],
    liens : [
      [/^enseignement etudiants/, "https://chat.whatsapp.com/EOZiGW5lynS5l0lIIPQ9gK", "groupe"],
      [/catechisme elementaire/, "/catechisme-adultes/", "page"],
      [/^patronage/, "/patronage/", "page"],
      [/^maraude/, "/maraudes/", "page"],
      [/^quete chauffage/, "https://www.helloasso.com/associations/association-pour-le-culte-catholique-traditionnel-en-alsace/formulaires/10", "don"]
    ],
    // Autres agendas lus en plus de celui de la paroisse ; leurs titres sont retirés de l'agenda de la paroisse (pas de doublon).
    // Vide : tout vient de l'agenda de la paroisse (les maraudes aussi, depuis décembre 2026).
    // Exemple : { id:"…@group.calendar.google.com", remplace:/^maraude/ }
    autres : [],
    changements : [ /^pas de / ],
    reguliers : [
      /^laudes$/, /^vepres/, /^adoration$/, /^confessions?$/, /^pas de messe/,
      /^(grand'?\s?)?messe( anticipee)?( \(missel de paul vi\))?$/,
      /^catechisme$/, /^patronage$/, /^rosaire/, /^chapelet/, /^aumonerie/,
      /^preparation a la confirmation/, /bapteme/, /mariage/, /funerailles|obseques/
    ]
  };
  var TZ="Europe/Paris";
  function norm(s){return (s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[’]/g,"'").trim();}
  function esc(s){return (s||"").replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function cleJour(d){return new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).format(d);}
  function ajout(j,n){var d=new Date(j+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
  function heure(d){return new Intl.DateTimeFormat("fr-FR",{timeZone:TZ,hour:"2-digit",minute:"2-digit"}).format(d).replace(":","h");}
  var aujourdhui=cleJour(new Date()), jour=aujourdhui;
  /* ---------- Fête du jour et textes : données de l'app Messe (calendrier 1962, Divinum Officium) ---------- */
  var APP=CONFIG.appMesse, CAL=null;
  function chargerCalendrier(){
    try{ var c=JSON.parse(sessionStorage.getItem("cg-cal")||"null"); if(c&&c.t>Date.now()-6*3600000){CAL=c.d;return Promise.resolve();} }catch(e){}
    return fetch(APP+"data/messe/calendrier.json").then(function(r){if(!r.ok) throw 0;return r.json();})
      .then(function(d){CAL=d; try{sessionStorage.setItem("cg-cal",JSON.stringify({t:Date.now(),d:d}));}catch(e){} })
      .catch(function(){CAL={};});
  }
  function chargerTitres(){            // titres en français, partagés avec l'app (titres.js)
    return new Promise(function(ok){
      if(window.titreFrancais) return ok();
      var sc=document.createElement("script"); sc.src=APP+"titres.js"; sc.onload=sc.onerror=function(){ok();};
      document.head.appendChild(sc);
    });
  }
  function frTitre(t){ t=t||""; return window.titreFrancais?window.titreFrancais(t):t.replace(/\s+\d+(?:er|e) d(?:e |’|')\S+$/,""); }
  var COULEURS={blanc:"#f4f1e8",rouge:"#b3202e",vert:"#2e7d4a",violet:"#6b3a8c",rose:"#e39ab1",noir:"#222"};
  function feteDu(j){
    var c=CAL&&CAL[j]; if(!c) return null;
    return {titre:frTitre(c.titre_fr||c.titre), couleur:COULEURS[norm(c.couleur)]||"", classe:c.classe||""};
  }
  function htmlFete(f){
    return f?'<span class="cg-pastille" style="background:'+f.couleur+'" title="Couleur liturgique"></span>'+esc(f.titre):"";
  }
  // Les textes viennent de fichiers externes : on retire tout ce qui pourrait exécuter du code
  function propre(h){
    return String(h||"").replace(/<\s*(script|iframe|object|embed|style|link|meta|form)[\s\S]*?(<\/\s*\1\s*>|$)/gi,"")
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,"").replace(/(href|src)\s*=\s*(["']?)\s*javascript:[^"'>\s]*\2/gi,"");
  }
  // Mise en forme « lecture claire » : titres de parties en français, notes techniques retirées,
  // lettrines propres, et (pour les offices) sans numéros de versets
  var NOMS_PARTIES={introitus:"Introït",oratio:"Collecte",lectio:"Épître",graduale:"Graduel",tractus:"Trait",sequentia:"Séquence",
    evangelium:"Évangile",offertorium:"Offertoire",secreta:"Secrète",prefatio:"Préface",communio:"Communion",postcommunio:"Postcommunion",
    gloria:"Gloria",credo:"Credo",commemoratio:"Commémoraison"};
  var RE_TITRE=/^\s*<span class="do-titre"><b><i>\s*([^<]{2,}?)\s*<\/i><\/b><\/span>\s*(\{[^}]*\})?\s*(<br>)?\s*/;
  function clair(t,office){
    t=String(t||"")
      .replace(/\{[^}]*\}/g,"")                                                        // notes techniques
      .replace(/<span class="do-(?:rubr|titre)"><b><i>([^<\s])<\/i><\/b><\/span>/g,'<span class="lettrine">$1</span>');   // lettrines
    if(office) t=t.replace(/<span class="do-petit">\s*\d+:\d+[a-z]?\s*<\/span>\s*/g,"").replace(/(<\/span>)\s*\[\d+\]/g,"$1");   // versets
    return propre(t).trim();
  }
  function sansTexte(h){ return !String(h).replace(/<[^>]+>|&nbsp;|\s/g,""); }
  /* ---------- Partitions grégoriennes des Vêpres (antiennes et hymne) ---------- */
  function decoder(h){ var t=document.createElement("textarea"); t.innerHTML=h; return t.value; }
  // Découpe une ligne du fichier grégorien : antiennes (dans l'ordre) et hymne ; les tons de psaumes et le reste sont ignorés
  function piecesGregoriennes(ligne){
    var res={antiennes:[],hymne:null}, morceaux=String(ligne||"").split(/(<div class="gabc">[\s\S]*?<\/div>)/), avant="";
    morceaux.forEach(function(m){
      var g=m.match(/^<div class="gabc">([\s\S]*?)<\/div>$/);
      if(!g){ avant=m.replace(/<[^>]+>/g,"").trim(); return; }
      var src=decoder(g[1]);
      if(/office-part:\s*Hymnus/i.test(src)) res.hymne=src;
      else if(/Ant\.$/.test(avant) && !/^\s*name:\s*(\d+[-,]|Magnificat-)/m.test(src)) res.antiennes.push(src);
      avant="";
    });
    return res;
  }
  var SOURCES=[];
  function partition(src){ SOURCES.push(src); return '<div class="partition" data-n="'+(SOURCES.length-1)+'"></div>'; }
  function cols(la,fr){ return sansTexte(la+fr)?"":'<div class="cols"><div class="la">'+la+'</div><div lang="fr">'+fr+'</div></div>'; }
  // Offices : latin et français alignés ligne à ligne (verset par verset) quand les deux textes ont le même découpage
  // Ligne qui n'est qu'une référence biblique (« Ps 84:2 », « Jer 29:11; 29:12 »)
  function estRef(h){ h=String(h).trim(); return /^<span class="do-rubr"><i>[^<]*<\/i><\/span>$/.test(h) && /\d+[:,]\d+/.test(h.replace(/<[^>]+>/g,"")); }
  function versets(la,fr){
    if(sansTexte(la+fr)) return "";
    var L=la.split(/\s*<br>\s*/), F=fr.split(/\s*<br>\s*/);
    function net(a){ while(a.length&&sansTexte(a[a.length-1])) a.pop(); while(a.length&&sansTexte(a[0])) a.shift(); return a; }
    L=net(L); F=net(F);
    if(L.length!==F.length||L.length<2) return cols(L.filter(function(x){return !estRef(x);}).join("<br>"),fr);
    var marque=function(t){ return t.replace(/\s\*\s/g,' <span class="ast">*</span> ').replace(/\s?([†‡])\s?/g,' <span class="ast">$1</span> '); };
    return '<div class="vs">'+L.map(function(x,i){
      if(sansTexte(x+F[i])) return '<div class="vide"></div>';
      if(estRef(x)&&estRef(F[i])) return '<div class="ref">'+F[i]+'</div>';          // référence biblique : une seule fois
      return '<div class="v"><div class="la">'+marque(x)+'</div><div lang="fr">'+marque(F[i])+'</div></div>';
    }).join("")+'</div>';
  }
  // Gloria et Credo (Ordinaire de la messe, Divinum Officium), dépliables
  var ORDINAIRE={
    Gloria:["Glória in excélsis Deo. Et in terra pax homínibus bonæ voluntátis. <br>Laudámus te. Benedícimus te. Adorámus te. Glorificámus te. Grátias ágimus tibi propter magnam glóriam tuam. <br>Dómine Deus, Rex cæléstis, Deus Pater omnípotens. Dómine Fili unigénite, Jesu Christe. Dómine Deus, Agnus Dei, Fílius Patris. <br>Qui tollis peccáta mundi, miserére nobis. Qui tollis peccáta mundi, súscipe deprecatiónem nostram. Qui sedes ad déxteram Patris, miserére nobis. <br>Quóniam tu solus Sanctus. Tu solus Dóminus. Tu solus Altíssimus, Jesu Christe. Cum Sancto Spíritu ✠ in glória Dei Patris. Amen.", "Gloire à Dieu au plus haut des cieux. Et paix sur la terre aux hommes de bonne volonté.<br>Nous vous louons, nous vous bénissons, nous vous adorons, nous vous gloriﬁons. Nous vous rendons grâces pour votre immense gloire.<br>Seigneur Dieu, Roi du ciel, Dieu le Père tout-puissant. Seigneur Fils Unique, Jésus-Christ. Seigneur Dieu, Agneau de Dieu, le Fils du Père.<br>Vous qui enlevez les péchés du monde, ayez pitié de nous. Vous qui enlevez les péchés du monde, accueillez notre prière. Vous qui êtes assis à la droite du Père, ayez pitié de nous.<br>Car vous seul êtes Saint, vous seul êtes Seigneur, vous seul êtes le Très-Haut, Jésus-Christ, avec le Saint-Esprit, ✠ dans la gloire de Dieu le Père. Ainsi soit-il."],
    Credo:["Credo in unum Deum, Patrem omnipoténtem, factórem cæli et terræ, visibílium ómnium et invisibílium. <br>Et in unum Dóminum Jesum Christum, Fílium Dei unigénitum. Et ex Patre natum ante ómnia sǽcula. Deum de Deo, Lumen de Lúmine, Deum verum de Deo vero. Génitum, non factum, consubstantiálem Patri: per quem ómnia facta sunt. <br>Qui propter nos hómines et propter nostram salútem descéndit de cælis. <br><i class=\"rub\">(Hic genuflectitur)</i> Et incarnátus est de Spíritu Sancto ex María Vírgine: Et homo factus est. <br>Crucifíxus étiam pro nobis: sub Póntio Piláto passus, et sepúltus est. Et resurréxit tértia die, secúndum Scriptúras. <br>Et ascéndit in cælum: sedet ad déxteram Patris. Et íterum ventúrus est cum glória judicáre vivos et mórtuos: cujus regni non erit finis. <br>Et in Spíritum Sanctum, Dóminum et vivificántem: qui ex Patre Filióque procédit. Qui cum Patre et Fílio simul adorátur et conglorificátur: qui locútus est per Prophétas. <br>Et unam sanctam cathólicam et apostólicam Ecclésiam. Confíteor unum baptísma in remissiónem peccatórum. Et exspécto resurrectiónem mortuórum. Et vitam ventúri sæculi. Amen.", "Je crois en un seul Dieu. Le Père tout-puissant, Créateur du ciel et de la terre, de l’univers visible et invisible.<br>Et en un seul Seigneur Jésus-Christ, le Fils unique de Dieu, né du Père avant tous les siècles. Dieu de Dieu, Lumière de Lumière, vrai Dieu de vrai Dieu. Engendré, non pas créé, consubstantiel au Père, et par qui tout a été fait.<br>Pour nous, les hommes, et pour notre salut, il est descendu des cieux.<br><i class=\"rub\">(On s’agenouille en disant le verset suivant :)</i> Il a pris chair de la Vierge Marie par l’Esprit Saint, et s’est fait homme.<br>Cruciﬁé aussi pour nous, il a souffert sous Ponce Pilate et a été enseveli. Il est ressuscité le troisième jour, conformément aux Écritures.<br>Et il est monté au ciel : il siège à la droite du Père. Il reviendra dans la gloire pour juger les vivants et les morts ; et son règne n’aura pas de ﬁn.<br>Je crois en l’Esprit Saint, qui est Seigneur et qui donne la vie ; il procède du Père et du Fils. Avec le Père et le Fils, il reçoit même adoration et même gloire ; il a parlé par les prophètes.<br>Je crois l’Église, qui est une, sainte, catholique et apostolique. Je reconnais un seul baptême pour la rémission des péchés. Et j’attends la résurrection des morts. ✠ Et la vie du monde à venir. Ainsi soit-il."]
  };
  // Messes de semaine : prières au bas de l'autel (dépliables) et prière avant la communion (Ordinaire, Divinum Officium)
  var AUTEL=["In nómine Patris, <span class=\"ast\">✠</span> et Fílii, et Spíritus Sancti. Amen.<br><span class=\"do-rubr\"><i>S.</i></span> Introíbo ad altáre Dei.<br><span class=\"do-rubr\"><i>M.</i></span> Ad Deum, qui lætíficat juventútem meam.<br><span class=\"do-rubr\"><i>S.</i></span> Júdica me, Deus, et discérne causam meam de gente non sancta: ab hómine iníquo et dolóso érue me.<br><span class=\"do-rubr\"><i>M.</i></span> Quia tu es, Deus, fortitúdo mea: quare me repulísti, et quare tristis incédo, dum afflígit me inimícus?<br><span class=\"do-rubr\"><i>S.</i></span> Emítte lucem tuam et veritátem tuam: ipsa me deduxérunt, et adduxérunt in montem sanctum tuum et in tabernácula tua.<br><span class=\"do-rubr\"><i>M.</i></span> Et introíbo ad altáre Dei: ad Deum, qui lætíficat juventútem meam.<br><span class=\"do-rubr\"><i>S.</i></span> Confitébor tibi in cíthara, Deus, Deus meus: quare tristis es, ánima mea, et quare contúrbas me?<br><span class=\"do-rubr\"><i>M.</i></span> Spera in Deo, quóniam adhuc confitébor illi: salutáre vultus mei, et Deus meus.<br><span class=\"do-rubr\"><i>S.</i></span> Glória Patri, et Fílio, et Spirítui Sancto.<br><span class=\"do-rubr\"><i>M.</i></span> Sicut erat in princípio, et nunc, et semper: et in sǽcula sæculórum. Amen.<br><span class=\"do-rubr\"><i>S.</i></span> Introíbo ad altáre Dei.<br><span class=\"do-rubr\"><i>M.</i></span> Ad Deum, qui lætíficat juventútem meam.<br><span class=\"do-rubr\"><i>℣.</i></span> Adjutórium nostrum <span class=\"ast\">✠</span> in nómine Dómini.<br><span class=\"do-rubr\"><i>℟.</i></span> Qui fecit cælum et terram.<br>Confíteor Deo omnipoténti, beátæ Maríæ semper Vírgini, beáto Michaéli Archángelo, beáto Joánni Baptístæ, sanctis Apóstolis Petro et Paulo, ómnibus Sanctis, et vobis, fratres: quia peccávi nimis cogitatióne, verbo et ópere: <i class=\"rub\">(Percutit sibi pectus ter, dicens:)</i> mea culpa, mea culpa, mea máxima culpa. Ideo precor beátam Maríam semper Vírginem, beátum Michaélem Archángelum, beátum Joánnem Baptístam, sanctos Apóstolos Petrum et Paulum, omnes Sanctos, et vos, fratres, oráre pro me ad Dóminum, Deum nostrum.<br><span class=\"do-rubr\"><i>M.</i></span> Misereátur tui omnípotens Deus, et, dimíssis peccátis tuis, perdúcat te ad vitam ætérnam.<br><span class=\"do-rubr\"><i>S.</i></span> Amen.<br><span class=\"do-rubr\"><i>M.</i></span> Confíteor Deo omnipoténti, beátæ Maríæ semper Vírgini, beáto Michaéli Archángelo, beáto Joánni Baptístæ, sanctis Apóstolis Petro et Paulo, ómnibus Sanctis, et tibi, pater: quia peccávi nimis cogitatióne, verbo et ópere: mea culpa, mea culpa, mea máxima culpa. Ideo precor beátam Maríam semper Vírginem, beátum Michaélem Archángelum, beátum Joánnem Baptístam, sanctos Apóstolos Petrum et Paulum, omnes Sanctos, et te, pater, oráre pro me ad Dóminum, Deum nostrum.<br><span class=\"do-rubr\"><i>S.</i></span> Misereátur vestri omnípotens Deus, et, dimíssis peccátis vestris, perdúcat vos ad vitam ætérnam.<br><span class=\"do-rubr\"><i>℟.</i></span> Amen.<br><span class=\"do-rubr\"><i>S.</i></span> Indulgéntiam, <span class=\"ast\">✠</span> absolutiónem et remissiónem peccatórum nostrórum tríbuat nobis omnípotens et miséricors Dóminus.<br><span class=\"do-rubr\"><i>℟.</i></span> Amen.<br><span class=\"do-rubr\"><i>℣.</i></span> Deus, tu convérsus vivificábis nos.<br><span class=\"do-rubr\"><i>℟.</i></span> Et plebs tua lætábitur in te.<br><span class=\"do-rubr\"><i>℣.</i></span> Osténde nobis, Dómine, misericórdiam tuam.<br><span class=\"do-rubr\"><i>℟.</i></span> Et salutáre tuum da nobis.<br><span class=\"do-rubr\"><i>℣.</i></span> Dómine, exáudi oratiónem meam.<br><span class=\"do-rubr\"><i>℟.</i></span> Et clamor meus ad te véniat.<br><span class=\"do-rubr\"><i>℣.</i></span> Dóminus vobíscum.<br><span class=\"do-rubr\"><i>℟.</i></span> Et cum spíritu tuo.<br>Orémus, <i class=\"rub\">(ei ascendens ad Altare, dicit secreto: )</i><br>Aufer a nobis, quǽsumus, Dómine, iniquitátes nostras: ut ad Sancta sanctórum puris mereámur méntibus introíre. Per Christum, Dóminum nostrum. Amen.<br>Orámus te, Dómine, per mérita Sanctórum tuórum, <i class=\"rub\">(Osculatur Altare in medio)</i> quorum relíquiæ hic sunt, et ómnium Sanctórum: ut indulgére dignéris ómnia peccáta mea. Amen.", "Au nom du Père et du Fils, <span class=\"ast\">✠</span> et du Saint-Esprit. Ainsi soit-il.<br><span class=\"do-rubr\"><i>S.</i></span> J'entrerai à l'autel de Dieu.<br><span class=\"do-rubr\"><i>M.</i></span> Au Dieu qui réjouit ma jeunesse.<br><span class=\"do-rubr\"><i>S.</i></span> Jugez-moi, ô Dieu, et séparez ma cause de celle d'une nation qui n'est pas sainte; délivrez-moi de l'homme méchant et trompeur.<br><span class=\"do-rubr\"><i>M.</i></span> Car Vous êtes ma force, ô Dieu; pourquoi m'avez-vous repoussé, et pourquoi dois-je marcher attristé, pendant que l'ennemi m'afflige ?<br><span class=\"do-rubr\"><i>S.</i></span> Envoyez Votre lumière et Votre vérité: elles me conduiront et m'amèneront à Votre montagne sainte et à Vos tabernacles.<br><span class=\"do-rubr\"><i>M.</i></span> Et j'entrerai à l'autel de Dieu, au Dieu qui réjouit ma jeunesse.<br><span class=\"do-rubr\"><i>S.</i></span> Je Vous louerai sur la harpe, ô Dieu, mon Dieu. Pourquoi es-tu triste, mon âme ? et pourquoi me troubles-tu ?<br><span class=\"do-rubr\"><i>M.</i></span> Espère en Dieu, car je Le louerai encore, Lui, le salut de mon visage et mon Dieu.<br><span class=\"do-rubr\"><i>S.</i></span> Gloire au Père et au Fils, et au Saint-Esprit.<br><span class=\"do-rubr\"><i>M.</i></span> Comme il était au commencement, maintenant et toujours, et dans les siècles des siècles. Ainsi soit-il.<br><span class=\"do-rubr\"><i>S.</i></span> J'entrerai à l'autel de Dieu.<br><span class=\"do-rubr\"><i>M.</i></span> Au Dieu qui réjouit ma jeunesse.<br><span class=\"do-rubr\"><i>℣.</i></span> Notre secours <span class=\"ast\">✠</span> est dans le Nom du Seigneur.<br><span class=\"do-rubr\"><i>℟.</i></span> Qui a fait le ciel et la terre.<br>Je confesse à Dieu tout-puissant, à la bienheureuse Marie toujours vierge, à saint Michel Archange, à saint Jean-Baptiste, aux saints apôtres Pierre et Paul, à tous les saints, et à vous mes frères, que j’ai beaucoup péché, en pensée, en parole et par action. <i class=\"rub\">(Le prêtre se frappe trois fois la poitrine, disant :)</i> C’est ma faute, c’est ma faute, c’est ma très grande faute. C’est pourquoi je supplie la bienheureuse Marie toujours vierge, saint Michel Archange, saint Jean-Baptiste, les saints apôtres Pierre et Paul, tous les saints et vous, mes frères, de prier pour moi le Seigneur notre Dieu.<br><span class=\"do-rubr\"><i>M.</i></span> Que le Dieu tout-puissant vous fasse miséricorde, qu’il vous pardonne vos péchés et vous conduise à la vie éternelle.<br><span class=\"do-rubr\"><i>S.</i></span> Ainsi soit-il.<br><span class=\"do-rubr\"><i>M.</i></span> Je confesse à Dieu tout-puissant, à la bienheureuse Marie toujours vierge, à saint Michel Archange, à saint Jean-Baptiste, aux saints apôtres Pierre et Paul, à tous les saints, et à vous mes frères, que j’ai beaucoup péché, en pensée, en parole et par action. <i class=\"rub\">(On se frappe trois fois la poitrine en disant :)</i> C’est ma faute, c’est ma faute, c’est ma très grande faute. C’est pourquoi je supplie la bienheureuse Marie toujours vierge, saint Michel Archange, saint Jean-Baptiste, les saints apôtres Pierre et Paul, tous les saints et vous, mes frères, de prier pour moi le Seigneur notre Dieu.<br><span class=\"do-rubr\"><i>S.</i></span> Que le Dieu tout-puissant vous fasse miséricorde, qu’il vous pardonne vos péchés et vous conduise à la vie éternelle.<br><span class=\"do-rubr\"><i>℟.</i></span> Ainsi soit-il.<br><span class=\"do-rubr\"><i>S.</i></span> Que le Seigneur tout-puissant et miséricordieux nous accorde <span class=\"ast\">✠</span> le pardon, l’absolution et la rémission de nos péchés.<br><span class=\"do-rubr\"><i>℟.</i></span> Ainsi soit-il.<br><span class=\"do-rubr\"><i>℣.</i></span> Dieu, tournez-vous vers nous et donnez-nous la vie.<br><span class=\"do-rubr\"><i>℟.</i></span> Et votre peuple se réjouira en vous.<br><span class=\"do-rubr\"><i>℣.</i></span> Montrez-nous, Seigneur, votre miséricorde.<br><span class=\"do-rubr\"><i>℟.</i></span> Et accordez-nous votre salut.<br><span class=\"do-rubr\"><i>℣.</i></span> Seigneur, exaucez ma prière.<br><span class=\"do-rubr\"><i>℟.</i></span> Et que mon cri parvienne jusqu’à vous.<br><span class=\"do-rubr\"><i>℣.</i></span> Le Seigneur soit avec vous.<br><span class=\"do-rubr\"><i>℟.</i></span> Et avec votre esprit.<br>Prions, <i class=\"rub\">(Le prêtre monte à l’autel, en disant à voix basse :)</i><br>Enlevez nos fautes, Seigneur, nous vous en prions, aﬁn que nous puissions pénétrer jusqu’au Saint des Saints avec une âme pure. Par le Christ notre Seigneur. Ainsi soit-il.<br>Nous vous prions, Seigneur, par les mérites de vos saints <i class=\"rub\">(le prêtre baise le milieu de l’autel)</i> dont nous conservons ici les reliques, et de tous les saints, de daigner me pardonner tous mes péchés. Ainsi soit-il."];
  var AVANT_COMMUNION=["<span class=\"do-rubr\"><i>S.</i></span> Ecce Agnus Dei, ecce, qui tollit peccáta mundi.<br><span class=\"do-rubr\"><i>S.</i></span> Dómine, non sum dignus, ut intres sub tectum meum, sed tantum dic verbo, et sanábitur ánima mea. <i class=\"rub\">(ter)</i>", "<span class=\"do-rubr\"><i>S.</i></span> Voici l’Agneau de Dieu, voici celui qui enlève les péchés du monde.<br><span class=\"do-rubr\"><i>S.</i></span> Seigneur, je ne suis pas digne que vous entriez sous mon toit, mais dites seulement une parole et mon âme sera guérie. <i class=\"rub\">(trois fois)</i>"];
  function ordinaire(nom){
    var t=ORDINAIRE[nom]; if(!t) return "";
    return '<details class="ord"><summary>'+nom+'</summary>'+versets(t[0],t[1])+'</details>';
  }
  // Découpe une ligne « antienne – psaume – antienne » en trois morceaux
  var RE_ANT=/<span class="do-rubr"><i>Ant\.<\/i><\/span>\s*/;
  function troisParts(t){
    var p=t.split(RE_ANT); if(p.length<3) return null;
    var debut=p[1].search(/<br>/); if(debut<0) return null;
    return {avant:p[0], ouv:p[1].slice(0,debut), corps:p.slice(1,-1).join('<span class="do-rubr"><i>Ant.</i></span> ').slice(debut), ferm:p[p.length-1]};
  }
  // Messe : mise en forme de chaque partie (ligne par ligne, latin et français alignés)
  var CHANTS=["introitus","graduale","tractus","sequentia","offertorium","communio"];
  var ORAISONS=["oratio","secreta","postcommunio","commemoratio"];
  var RE_CONCL=/^(Per (D[óo]minum|e[úu]ndem)|Qui (vivis|tecum)|Par (notre|Notre|le même)|Vous qui vivez|Lui qui)/;
  function texteDe(h){ return String(h).replace(/<[^>]+>/g,"").trim(); }
  function lignesMesse(cle,la,fr){
    var L=la.split(/\s*<br>\s*/), F=fr.split(/\s*<br>\s*/), sous="";
    if(L.length===F.length){
      if(cle==="introitus"){                                     // l'antienne n'est pas réécrite après le Gloria Patri
        for(var i=0;i<F.length;i++) if(/^℟\.\s*Comme il était/.test(texteDe(F[i]))&&i<F.length-1){
          L=L.slice(0,i+1).concat(['<i class="rub">Repetitur antiphona.</i>']);
          F=F.slice(0,i+1).concat(['<i class="rub">On reprend l’antienne.</i>']); break; }
      }
      if(ORAISONS.indexOf(cle)>=0){                              // conclusion abrégée, sans le ℟ final
        for(var k=0;k<F.length;k++) if(RE_CONCL.test(texteDe(L[k]))||RE_CONCL.test(texteDe(F[k]))){
          var court=function(h){ return texteDe(h).split(/\s+/).slice(0,3).join(" ").replace(/[,:;]$/,"")+"…"; };
          L=L.slice(0,k).concat([court(L[k])]); F=F.slice(0,k).concat([court(F[k])]); break; }
      }
      if(cle==="prefatio"&&F.length>1&&/^<span class="do-rubr"><i>[^<]*<\/i><\/span>$/.test(F[0].trim())){
        sous=texteDe(F[0]); L=L.slice(1); F=F.slice(1);          // « de la Sainte Trinité » passe dans le titre
      }
    }
    return [L.join("<br>"),F.join("<br>"),sous];
  }
  function corpsTextes(d,quoi,greg,j){
    var office=quoi!=="messe"; SOURCES=[];
    // Lectures données le dimanche et aux fêtes de 1re classe
    var dimanche=new Date(j+"T12:00:00Z").getUTCDay()===0 || d.rang===1 || /^1/.test(d.classe||"");
    var texte=office?versets:cols;
    var lignesGreg=(greg&&greg.lignes)||[];
    var blocs=quoi==="messe"?(d.messes||[]):[d];
    if(quoi==="messe"&&d.principal>0){ blocs=[blocs[d.principal]].concat(blocs.filter(function(x,i){return i!==d.principal;})); }
    var html='<p class="fete">'+esc(frTitre(d.titre_fr||d.titre))+(d.classe?' · '+esc(d.classe):'')+'</p>';
    blocs.forEach(function(b){
      if(blocs.length>1) html+='<h2>'+esc(frTitre(b.titre_fr||b.titre))+'</h2>';
      var parties=[];
      if(!office&&!dimanche&&b===blocs[0])                                     // en semaine : prières au bas de l'autel, avant l'Introït
        parties.push({titre:"",corps:'<details class="ord"><summary>Prières au bas de l\'autel</summary>'+versets(AUTEL[0],AUTEL[1])+'</details>'});
      (b.lignes||[]).forEach(function(l,n){
        var la=l[0]||"", fr=l[1]||"", titre=null, cle="", m=fr.match(RE_TITRE), ml=la.match(RE_TITRE);
        if(m){ cle=norm(m[1]); fr=fr.slice(m[0].length); if(ml) la=la.slice(ml[0].length); titre=NOMS_PARTIES[cle]||m[1]; }
        if(/^Prières fériales/.test(fr.replace(/<[^>]+>/g,""))) return;
        var corps="";
        if(!office){
          // Messe : Gloria / Credo dépliables (rien s'ils sont omis) ; lectures seulement le dimanche, en français
          if(cle==="gloria"||cle==="credo"){
            if(!/omit/i.test(la.replace(/<[^>]+>/g,""))) parties.push({titre:"",corps:ordinaire(cle==="gloria"?"Gloria":"Credo")});
            return;
          }
          if(cle==="lectio"||cle==="evangelium"){
            if(dimanche){
              var lect=clair(fr,false).split(/\s*<br>\s*/).filter(function(x){            // l'annonce latine (Léctio…, Sequéntia…) est retirée
                return !/^\s*(L[ée]ctio|Sequ[ée]ntia|In[ií]tium)\b/i.test(x.replace(/<[^>]+>/g,"").replace(/[✠+]/g,""));
              }).join("<br>");
              parties.push({titre:titre,corps:'<div class="lecture" lang="fr">'+lect+'</div>'});
            }
            return;
          }
          if(cle==="communio"&&!dimanche)                                       // en semaine : Ecce Agnus Dei, Domine non sum dignus
            parties.push({titre:"Prière avant la communion",corps:versets(AVANT_COMMUNION[0],AVANT_COMMUNION[1])});
          var r=lignesMesse(cle,clair(la,false),clair(fr,false));
          corps=versets(r[0],r[1]);
          if(cle==="prefatio"){ parties.push({titre:titre,corps:corps,replie:r[2]||""}); return; }
          if(CHANTS.indexOf(cle)>=0) corps='<div class="chant">'+corps+'</div>';
        } else {
          var g=lignesGreg.length===(b.lignes||[]).length?piecesGregoriennes(lignesGreg[n]):{antiennes:[],hymne:null};
          if(g.hymne){                                  // capitule | partition de l'hymne | hymne et verset
            var rf=/<span class="do-rubr"><i>Hymne<\/i><\/span>(\s*<br>)?/, rl=/<span class="do-rubr"><i>Hymnus<\/i><\/span>(\s*<br>)?/;
            var cf=fr.search(rf), cl=la.search(rl);
            if(cf>=0&&cl>=0){
              // partition de l'hymne, puis seulement sa traduction française ; le verset qui suit reste en deux colonnes
              var hl=la.slice(cl).replace(rl,""), hf=fr.slice(cf).replace(rf,""), rv=/<span class="do-rubr"><i>℣\.<\/i><\/span>/;
              var vl=hl.search(rv), vf=hf.search(rv);
              var strophesFr=vf>=0?hf.slice(0,vf):hf, versetFr=vf>=0?hf.slice(vf):"", versetLa=vl>=0?hl.slice(vl):"";
              var tradHymne=clair(strophesFr,true).replace(/(\s*<br>\s*)+$/,"");
              corps=texte(clair(la.slice(0,cl),true),clair(fr.slice(0,cf),true))+'<p class="sous">Hymne</p>'+partition(g.hymne)+
                    (sansTexte(tradHymne)?"":'<p class="trad-ant trad-hymne" lang="fr">'+tradHymne+'</p>')+
                    texte(clair(versetLa,true),clair(versetFr,true));
            } else corps=texte(clair(la,true),clair(fr,true))+partition(g.hymne);
          } else if(troisParts(fr)&&troisParts(la)){      // antienne – psaume – antienne : un groupe bien séparé
            var a=g.antiennes, pf=troisParts(fr), pl=troisParts(la);
            var trad=function(t){ var x=clair(t,true).replace(/\s*[†‡]\s*/g," ").trim(); return sansTexte(x)?"":'<p class="trad-ant" lang="fr">'+x+'</p>'; };
            // titre du psaume (« Psaume 109 ») sorti des colonnes, en tête du groupe
            var RE_TP=/^\s*<br>\s*<span class="do-rubr"><i>([^<]+)<\/i><\/span>\s*(\[\d+\])?\s*(?=<br>)/;
            var tf=pf.corps.match(RE_TP), titrePs=tf?tf[1]:"";
            var corpsFr=tf?pf.corps.replace(RE_TP,""):pf.corps, corpsLa=(tf&&RE_TP.test(pl.corps))?pl.corps.replace(RE_TP,""):pl.corps;
            var ant=function(i,la_,fr_){ return a.length?partition(a[i])+trad(fr_):texte(clair(la_,true),clair(fr_,true)); };
            corps=texte(clair(pl.avant,true),clair(pf.avant,true))+
                  '<div class="psaume">'+ant(0,pl.ouv,pf.ouv)+
                  (titrePs?'<p class="ps-titre">'+esc(titrePs.replace(/\s*;.*$/,""))+'</p>':'')+
                  texte(clair(corpsLa,true),clair(corpsFr,true))+
                  ant(a.length-1,pl.ferm,pf.ferm)+'</div>';
          } else if(g.antiennes.length){
            corps=partition(g.antiennes[0])+texte(clair(la,true),clair(fr,true))+(g.antiennes.length>1?partition(g.antiennes[g.antiennes.length-1]):"");
          } else corps=texte(clair(la,true),clair(fr,true));
        }
        if(titre===null&&parties.length){ parties[parties.length-1].corps+=corps; return; }
        parties.push({titre:titre||"",corps:corps});
      });
      parties.forEach(function(p){
        if(sansTexte(p.corps)&&!/class="(partition|ord)"/.test(p.corps)) return;   // rien quand il n'y a rien
        if(p.replie!==undefined){ html+='<details class="ord"><summary>'+esc(p.titre)+(p.replie?' <span class="sous-titre">— '+esc(p.replie)+'</span>':'')+'</summary>'+p.corps+'</details>'; return; }
        html+=(p.titre?'<h3>'+esc(p.titre)+'</h3>':'')+p.corps;
      });
    });
    return html;
  }
  function classer(brut){
    var t=norm(brut);
    if(CONFIG.masquer.some(function(r){return r.test(t);})) return null;
    var titre=brut;
    CONFIG.anonymiser.forEach(function(a){ if(a[0].test(t)) titre=a[1]; });
    var annule=/^pas de messe/.test(t);
    var messe=!annule && /messe/.test(t);
    return {
      titre:titre, messe:messe, annule:annule,
      mention:!messe?"":/paul vi/.test(t)?"Paul VI":/anticipee/.test(t)?"anticipée":"Missel traditionnel",
      spe:!CONFIG.reguliers.some(function(r){return r.test(t);}),
      alerte:CONFIG.changements.some(function(r){return r.test(t);}),
      plage:/^(adoration|confessions?)\b/.test(t),
      lien:CONFIG.liens.filter(function(l){return l[0].test(t);})[0]||null
    };
  }

  /* =================== Données de l'agenda =================== */
  var cache={}, couvert={};
  function joursEntre(a,b){ var t=[]; for(var j=a;j<b;j=ajout(j,1)) t.push(j); return t; }
  function ranger(items,debut,fin){
    joursEntre(debut,fin).forEach(function(j){ cache[j]={heures:[],fetes:[]}; });
    items.forEach(function(ev){
      if(ev.status==="cancelled"||!ev.summary) return;
      var k=classer(ev.summary); if(!k) return;
      if(ev.start.date){
        for(var j=ev.start.date;j<ev.end.date;j=ajout(j,1)) if(j>=debut&&j<fin){
          if(k.alerte){ if(!cache[j].heures.some(function(h){return h.journee&&h.t===k.titre;}))
            cache[j].heures.push({d:new Date(j+"T00:00:00"),f:new Date(ajout(j,1)+"T00:00:00"),t:k.titre,k:k,journee:true}); }
          else if(cache[j].fetes.indexOf(k.titre)<0) cache[j].fetes.push(k.titre);
        }
      } else {
        var d=new Date(ev.start.dateTime), j2=cleJour(d), f=ev.end&&ev.end.dateTime?new Date(ev.end.dateTime):null;
        if(!f||f<=d) f=new Date(d.getTime()+3600000);
        if(j2>=debut&&j2<fin) cache[j2].heures.push({d:d,f:f,t:k.titre,k:k,lieu:ev.location||"",desc:ev.description||""});
      }
    });
    joursEntre(debut,fin).forEach(function(j){ couvert[j]=true; cache[j].heures.sort(function(a,b){return a.d-b.d;}); });
  }
  var enVol={};
  function charger(debut,fin){
    var manque=joursEntre(debut,fin).filter(function(j){return !couvert[j];});
    if(!manque.length) return Promise.resolve();
    debut=manque[0]; fin=ajout(manque[manque.length-1],1);
    var cle=debut+fin; if(enVol[cle]) return enVol[cle];
    function lire(id,jeton,acc){
      var url="https://www.googleapis.com/calendar/v3/calendars/"+encodeURIComponent(id)+"/events?key="+CONFIG.apiKey+
        "&singleEvents=true&orderBy=startTime&maxResults=2500&timeZone="+TZ+
        "&timeMin="+encodeURIComponent(debut+"T00:00:00+01:00")+"&timeMax="+encodeURIComponent(fin+"T00:00:00+01:00")+
        "&fields="+encodeURIComponent("nextPageToken,items(summary,location,description,start,end,status)")+(jeton?"&pageToken="+jeton:"");
      return fetch(url).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
        .then(function(d){ acc=acc.concat(d.items||[]); return d.nextPageToken?lire(id,d.nextPageToken,acc):acc; });
    }
    var autres=CONFIG.autres.map(function(a){ return lire(a.id,null,[]).catch(function(){ return null; }); });
    enVol[cle]=Promise.all([lire(CONFIG.calendarId,null,[])].concat(autres)).then(function(t){
      var items=t[0];
      CONFIG.autres.forEach(function(a,i){ if(t[i+1]) items=items.filter(function(ev){ return !a.remplace.test(norm(ev.summary)); }).concat(t[i+1]); });
      ranger(items,debut,fin); delete enVol[cle];
    }, function(e){ delete enVol[cle]; throw e; });
    return enVol[cle];
  }
  var pretCal=null;
  function fetes(){ return pretCal||(pretCal=chargerTitres().then(chargerCalendrier)); }

  /* =================== Affichage d'un événement =================== */
  var ICO_LIVRE='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M4 4.5C4 3.7 4.7 3 5.5 3H11v16H5.5c-.8 0-1.5.4-1.5 1V4.5zM13 3h5.5c.8 0 1.5.7 1.5 1.5V20c0-.6-.7-1-1.5-1H13V3z"></path></svg>';
  var ICO_GROUPE='<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M12 3C6.9 3 3 6.6 3 11.1c0 2.4 1.1 4.5 3 6L5.3 21l4-2.1c.9.2 1.8.3 2.7.3 5.1 0 9-3.6 9-8.1S17.1 3 12 3z"></path></svg>';
  function quoiTextes(h){
    var t=norm(h.t);
    if(h.journee||h.k.annule||/paul vi|anticipee/.test(t)) return null;
    if(h.k.messe) return "messe";
    if(/^laudes/.test(t)) return "Laudes";
    if(/^vepres/.test(t)) return "Vespera";
    return null;
  }
  function titreAvecLien(h){
    var L=h.k.lien, t=esc(h.t);
    if(!L||L[1]===location.pathname) return t;
    if(L[2]==="don") return '<a href="'+esc(L[1])+'" target="_blank" rel="noopener">'+t+' ›</a>';
    if(L[2]==="page") return '<a href="'+esc(L[1])+'">'+t+' ›</a>';
    return t+' <a class="ev-groupe" href="'+esc(L[1])+'" target="_blank" rel="noopener">'+ICO_GROUPE+' Groupe WhatsApp</a>';
  }
  function ligne(h,j,avecLieu){
    var now=new Date(), encours=!h.journee&&h.d<=now&&now<h.f, passe=!h.journee&&h.f<=now, q=quoiTextes(h);
    var cl=(h.k.spe?"spe ":"")+(h.k.annule?"annule ":"")+(h.k.alerte?"alerte ":"")+(encours?"encours ":"")+(passe?"passe":"");
    return '<li class="'+cl+'"><time>'+(h.journee?"Journée":heure(h.d)+(h.k.plage?'<small>– '+heure(h.f)+'</small>':''))+'</time><span class="ev">'+
      (h.k.alerte?'<span class="ev-alerte" aria-label="Changement">⚠</span> ':'')+'<span class="ev-t">'+titreAvecLien(h)+'</span>'+
      (h.k.mention?' <em class="ev-missel">'+(h.k.mention==="Paul VI"?"Missel de Paul VI":h.k.mention==="anticipée"?"Missel de Paul VI":"Missel traditionnel")+'</em>':'')+
      (encours?' <em class="ev-encours">en cours</em>':'')+
      ((avecLieu||h.k.spe)&&h.lieu?'<span class="ev-lieu">'+esc(h.lieu)+'</span>':'')+'</span>'+
      (q?'<button type="button" class="ev-textes" data-j="'+j+'" data-q="'+q+'">'+ICO_LIVRE+'<span>Textes</span></button>':'')+'</li>';
  }
  // Une fête écrite dans l'agenda (événement « journée entière ») qui désigne la même fête que l'Ordo n'est pas répétée :
  // « Vigile de la Nativité » ≈ « Vigile de la Nativité du Seigneur », « St Thomas, apôtre » ≈ « Saint Thomas, Apôtre »…
  var MOTS_VIDES=/^(de|du|des|la|le|les|l|d|a|au|aux|et|en|st|ste|saint|sainte|saints|bienheureuse|bienheureux|bse|bx|notre|dame|seigneur|n|s)$/;
  function motsFete(t){ return norm(t).replace(/(\d+)\s*(?:er|ere|eme|e|°)\b/g,"$1").split(/[^a-z0-9]+/).filter(function(m){ return m&&!MOTS_VIDES.test(m); }); }
  function memeFete(a,b){
    var x=motsFete(a), y=motsFete(b); if(!x.length||!y.length) return false;
    var com=x.filter(function(m){ return y.indexOf(m)>=0; }).length;
    return com/Math.min(x.length,y.length)>=2/3 || (com>=1&&x[0]===y[0]&&isNaN(+x[0]));
  }
  function enteteFetes(j){
    var f=feteDu(j), c=cache[j]||{fetes:[]};
    var autres=c.fetes.filter(function(t){ return !(f&&memeFete(t,f.titre)); });
    return [htmlFete(f)].concat(autres.map(function(t){ return esc(t); })).filter(Boolean).join(" · ");
  }
  var JOURS=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"], MOIS=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
  function dt(j){ return new Date(j+"T12:00:00Z"); }
  function dateLongue(j,annee){ var d=dt(j); return JOURS[d.getUTCDay()]+" "+(d.getUTCDate()===1?"1er":d.getUTCDate())+" "+MOIS[d.getUTCMonth()]+(annee?" "+d.getUTCFullYear():""); }
  function maj(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
  function nomRelatif(j){
    var a=cleJour(new Date());
    if(j===a) return "Aujourd'hui"; if(j===ajout(a,1)) return "Demain"; if(j===ajout(a,-1)) return "Hier";
    return maj(JOURS[dt(j).getUTCDay()]);
  }
  var FILTRES={
    tout:function(){return true;},
    messes:function(h){return h.k.messe||h.k.annule;},
    prieres:function(h){return h.k.plage;},
    activites:function(h){var t=norm(h.t); return !h.k.messe&&!h.k.annule&&!h.k.plage&&!/^(laudes|vepres)/.test(t);}
  };

  /* =================== Fenêtre des textes =================== */
  var TAILLES=[.85,1,1.15,1.3,1.5];
  function lirePref(k,d){ try{ var v=localStorage.getItem(k); return v===null?d:v; }catch(e){ return d; } }
  function ecrirePref(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function outilsTextes(){
    return '<div class="tx-outils"><div class="tx-langue" role="group" aria-label="Langue"><button type="button" data-l="fr">Français</button><button type="button" data-l="la">Latin</button></div>'+
      '<div class="tx-taille"><button type="button" data-t="-1" aria-label="Texte plus petit">A−</button><button type="button" data-t="1" aria-label="Texte plus grand">A+</button></div></div>';
  }
  function brancherOutils(racine,corps){
    var langue=lirePref("cg-langue","fr"), t=+lirePref("cg-taille",1); if(!TAILLES[t]) t=1;
    function app(){
      corps.classList.toggle("tx-fr",langue==="fr"); corps.classList.toggle("tx-la",langue==="la");
      racine.querySelectorAll("[data-l]").forEach(function(b){ b.setAttribute("aria-pressed",b.dataset.l===langue); });
      corps.style.setProperty("--k",TAILLES[t]);
      racine.querySelector('[data-t="-1"]').disabled=t===0; racine.querySelector('[data-t="1"]').disabled=t===TAILLES.length-1;
    }
    racine.querySelectorAll("[data-l]").forEach(function(b){ b.addEventListener("click",function(){ langue=b.dataset.l; ecrirePref("cg-langue",langue); app(); }); });
    racine.querySelectorAll("[data-t]").forEach(function(b){ b.addEventListener("click",function(){ t=Math.max(0,Math.min(TAILLES.length-1,t+(+b.dataset.t))); ecrirePref("cg-taille",t); app(); }); });
    app();
  }
  // Offices (Laudes, Vêpres) : toujours latin et français côte à côte, sans choix de langue
  function office(racine,corps,quoi){ var o=quoi!=="messe"; corps.classList.toggle("tx-office",o); racine.classList.toggle("tx-sans-langue",o); }
  function chargerTextes(j,quoi){
    var a=j.slice(0,4), md=j.slice(5);
    var url=quoi==="messe"?APP+"data/messe/"+a+"/"+md+".json":APP+"data/breviaire/"+a+"/"+md+"/"+quoi+".json";
    var urlGreg=quoi==="Vespera"?APP+"data/breviaire/"+a+"/"+md+"/Vespera-gregorien.json":null;
    var greg=urlGreg?fetch(urlGreg).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}):Promise.resolve(null);
    return chargerTitres().then(function(){ return Promise.all([fetch(url).then(function(r){ if(!r.ok) throw 0; return r.json(); }),greg]); })
      .then(function(t){ var d=t[0], html=corpsTextes(d,quoi,t[1],j); return {html:html,sources:SOURCES.slice(),titre:frTitre(d.titre_fr||d.titre)}; });
  }
  function dessiner(racine,sources){
    var boites=[].slice.call(racine.querySelectorAll(".partition")); if(!boites.length) return;
    boites.forEach(function(b){
      var src=sources[+b.dataset.n]||"", notes=(src.split("%%")[1]||src).match(/\(/g), n=notes?notes.length:20;
      var parLigne=Math.max(8,Math.floor((b.clientWidth||600)/27)); b.style.minHeight=Math.min(1600,Math.max(1,Math.ceil(n/parLigne))*72)+"px";
    });
    function une(boite){
      var ex=window.exsurge, src=sources[+boite.dataset.n];
      return new Promise(function(fin){
        try{
          var ctxt=new ex.ChantContext();
          ctxt.lyricTextFont=ctxt.dropCapTextFont=ctxt.annotationTextFont="'EB Garamond', serif";
          ctxt.lyricTextSize*=1.2; ctxt.spaceBetweenSystems=0;
          var tete=(src.match(/^annotation:\s*([^;]*);/m)||[])[1], lettrine=!/initial-style:\s*0/.test(src);
          var score=new ex.ChantScore(ctxt,ex.Gabc.createMappingsFromSource(ctxt,src),lettrine);
          if(lettrine&&tete) score.annotation=new ex.Annotation(ctxt,tete);
          score.performLayoutAsync(ctxt,function(){ score.layoutChantLines(ctxt,Math.max(240,boite.clientWidth),function(){
            boite.innerHTML=score.createSvg(ctxt); boite.style.minHeight=""; boite.classList.add("prete"); fin(); }); });
        }catch(e){ boite.remove(); fin(); }
      });
    }
    function toutes(){ return boites.reduce(function(p,b){ return p.then(function(){ return b.isConnected?une(b):null; }); },Promise.resolve()); }
    function lancer(){
      toutes(); var largeur=racine.clientWidth, attente;
      window.addEventListener("resize",function(){ clearTimeout(attente); attente=setTimeout(function(){
        if(racine.isConnected&&Math.abs(racine.clientWidth-largeur)>20){ largeur=racine.clientWidth; toutes(); } },300); });
    }
    if(window.exsurge) return lancer();
    var sc=document.createElement("script"); sc.src=APP+"exsurge.js"; sc.onload=lancer;
    sc.onerror=function(){ boites.forEach(function(b){ b.remove(); }); };
    document.head.appendChild(sc);
  }
  var NOMS_TEXTES={messe:"Propre de la messe",Laudes:"Laudes",Vespera:"Vêpres"};
  function ouvrirTextes(j,quoi,retour){
    var nom=NOMS_TEXTES[quoi];
    var ov=document.createElement("div"); ov.className="tx-fenetre"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label",nom);
    ov.innerHTML='<header class="tx-barre"><div class="tx-nom"><strong>'+nom+'</strong><span>'+maj(dateLongue(j,true))+'</span></div>'+outilsTextes()+
      '<button type="button" class="tx-fermer">✕<span> Fermer</span></button></header><div class="tx-defile"><div class="tx-corps"><p class="tx-info">Chargement…</p></div></div>';
    document.body.appendChild(ov); var defil=document.documentElement.style.overflow; document.documentElement.style.overflow="hidden";
    var corps=ov.querySelector(".tx-corps"); brancherOutils(ov,corps); office(ov,corps,quoi);
    function fermer(){ ov.remove(); document.documentElement.style.overflow=defil; document.removeEventListener("keydown",echap); if(retour) retour.focus(); }
    function echap(e){ if(e.key==="Escape") fermer(); }
    document.addEventListener("keydown",echap);
    ov.querySelector(".tx-fermer").onclick=fermer; ov.querySelector(".tx-fermer").focus();
    chargerTextes(j,quoi).then(function(r){ corps.innerHTML=r.html; dessiner(corps,r.sources); })
      .catch(function(){ corps.innerHTML='<p class="tx-info">Les textes de ce jour ne sont pas disponibles.</p>'; });
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest(".ev-textes"); if(!b) return;
    e.preventDefault(); ouvrirTextes(b.dataset.j,b.dataset.q,b);
  });

  /* =================== Accueil : le jour =================== */
  var carte=document.querySelector("[data-aujourdhui]");
  if(carte){
    var jourC=cleJour(new Date()), sensC=0;
    carte.innerHTML='<div class="aj-tete"><button type="button" class="aj-nav" data-n="-1" aria-label="Jour précédent">‹</button>'+
      '<div class="aj-titre" aria-live="polite"><span class="surtitre aj-rel"></span><p class="aj-date"></p></div>'+
      '<button type="button" class="aj-nav" data-n="1" aria-label="Jour suivant">›</button></div>'+
      '<p class="aj-fete"></p><ul class="ev-liste aj-liste"><li class="ev-info">Chargement…</li></ul>'+
      '<div class="aj-boutons"><button type="button" class="btn aj-auj" hidden>↺ Aujourd\'hui</button><a class="btn btn-plein" href="/horaires/">Horaires et agenda</a></div>';
    var listeC=carte.querySelector(".aj-liste");
    var afficherC=function(){
      carte.querySelector(".aj-rel").textContent=nomRelatif(jourC);
      carte.querySelector(".aj-date").textContent=maj(dateLongue(jourC));
      carte.querySelector(".aj-auj").hidden=jourC===cleJour(new Date());
      carte.querySelector(".aj-fete").innerHTML=enteteFetes(jourC);
      if(!couvert[jourC]){ listeC.classList.add("ch"); return; }
      listeC.classList.remove("ch");
      var hs=cache[jourC].heures;
      listeC.innerHTML=hs.length?hs.map(function(h){return ligne(h,jourC);}).join(""):'<li class="ev-info">Rien n\'est prévu à l\'agenda ce jour-là.</li>';
      if(sensC){ listeC.classList.remove("g","d"); void listeC.offsetWidth; listeC.classList.add(sensC<0?"g":"d"); sensC=0; }
    };
    var allerC=function(n){
      var a=cleJour(new Date()); sensC=n===0?(jourC>a?-1:1):n; jourC=n===0?a:ajout(jourC,n); afficherC();
      if(!couvert[jourC]) charger(ajout(jourC,-7),ajout(jourC,21)).then(afficherC,erreurC);
    };
    var erreurC=function(){ listeC.innerHTML='<li class="ev-info">L\'agenda ne répond pas. <a href="/horaires/">Voir les horaires</a></li>'; };
    carte.querySelectorAll(".aj-nav").forEach(function(b){ b.addEventListener("click",function(){ allerC(+b.dataset.n); }); });
    carte.querySelector(".aj-auj").addEventListener("click",function(){ allerC(0); });
    afficherC();
    charger(ajout(jourC,-7),ajout(jourC,28)).then(function(){ afficherC(); avenir(); },erreurC);
    fetes().then(afficherC);
    setInterval(afficherC,60000);
  }
  // « À venir » : événements particuliers des 4 prochaines semaines
  function avenir(){
    var z=document.querySelector("[data-avenir]"); if(!z) return;
    var a=cleJour(new Date()), t=[];
    joursEntre(ajout(a,1),ajout(a,28)).forEach(function(j){ (cache[j]||{heures:[]}).heures.forEach(function(h){ if(h.k.spe&&!h.k.alerte&&!h.journee) t.push([j,h]); }); });
    if(!t.length) return;
    z.querySelector(".avenir-grille").innerHTML=t.slice(0,6).map(function(x){
      return '<div class="av-carte"><time>'+maj(dateLongue(x[0]))+' · '+heure(x[1].d)+'</time><strong>'+titreAvecLien(x[1])+'</strong>'+(x[1].lieu?'<p>'+esc(x[1].lieu)+'</p>':'')+'</div>';
    }).join("");
    z.hidden=false;
  }

  /* =================== Page Horaires et agenda =================== */
  var ag=document.querySelector("[data-agenda]");
  if(ag){
    var a0=cleJour(new Date()), vue="semaine", filtre=lirePref("cg-filtre2","tout"), debutS=a0, mois=a0.slice(0,7), jourM=null;
    if(!FILTRES[filtre]) filtre="tout";
    ag.innerHTML='<div class="ag-barre"><div class="ag-vues" role="tablist">'+
      '<button type="button" role="tab" data-v="semaine">Semaine</button><button type="button" role="tab" data-v="mois">Mois</button><button type="button" role="tab" data-v="recherche">Rechercher</button></div>'+
      '<div class="ag-filtres" role="group" aria-label="Afficher"><button type="button" class="puce" data-f="tout">Tout</button><button type="button" class="puce" data-f="messes">Messes</button><button type="button" class="puce" data-f="prieres">Confessions et adoration</button><button type="button" class="puce" data-f="activites">Activités et groupes</button></div></div>'+
      '<div class="ag-nav"><button type="button" class="rond" data-n="-1" aria-label="Précédent">‹</button><strong class="ag-periode" aria-live="polite"></strong><button type="button" class="rond" data-n="1" aria-label="Suivant">›</button><button type="button" class="btn ag-auj">Aujourd\'hui</button></div>'+
      '<form class="ag-recherche rech-form" role="search" hidden><label class="vh" for="ag-q">Rechercher dans l\'agenda</label><input id="ag-q" type="search" placeholder="Profession de foi, première communion…" autocomplete="off"><button class="btn btn-plein" type="submit">Chercher</button></form>'+
      '<div class="ag-suggestions" hidden></div><div class="ag-contenu"><p class="ev-info">Chargement de l\'agenda…</p></div>';
    var contenu=ag.querySelector(".ag-contenu"), periode=ag.querySelector(".ag-periode"), nav=ag.querySelector(".ag-nav"), form=ag.querySelector(".ag-recherche"), sugg=ag.querySelector(".ag-suggestions"), champ=form.querySelector("input");
    var erreurA=function(){ contenu.innerHTML='<p class="ev-info">L\'agenda ne répond pas pour le moment. Réessayez dans un instant.</p>'; };
    var listeJour=function(j,vide){
      var hs=(cache[j]||{heures:[]}).heures.filter(FILTRES[filtre]);
      return '<section class="ag-jour'+(j===cleJour(new Date())?' auj':'')+'"><h3>'+maj(dateLongue(j))+'<span class="ag-fete">'+enteteFetes(j)+'</span></h3>'+
        (hs.length?'<ul class="ev-liste">'+hs.map(function(h){return ligne(h,j,true);}).join("")+'</ul>':(vide?'<p class="ev-info">'+vide+'</p>':''))+'</section>';
    };
    var lundi=function(j){ var d=dt(j).getUTCDay(); return ajout(j,-((d+6)%7)); };
    var dessinerA=function(){
      ag.querySelectorAll("[data-v]").forEach(function(b){ b.setAttribute("aria-selected",b.dataset.v===vue); });
      ag.querySelectorAll("[data-f]").forEach(function(b){ b.classList.toggle("actif",b.dataset.f===filtre); });
      nav.hidden=vue==="recherche"; form.hidden=vue!=="recherche"; sugg.hidden=vue!=="recherche";
      ag.querySelector(".ag-filtres").hidden=vue==="recherche";
      if(vue==="semaine"){
        var fin=ajout(debutS,7);
        periode.textContent=debutS===a0?"Les 7 prochains jours":"Du "+dateLongue(debutS).replace(/^\S+ /,"")+" au "+dateLongue(ajout(fin,-1)).replace(/^\S+ /,"");
        ag.querySelector(".ag-auj").hidden=debutS===a0;
        charger(debutS,fin).then(function(){ if(vue!=="semaine") return; contenu.innerHTML=joursEntre(debutS,fin).map(function(j){ return listeJour(j,"Rien de prévu."); }).join(""); },erreurA);
      } else if(vue==="mois"){
        var d1=mois+"-01", dm=dt(d1), suiv=new Date(Date.UTC(dm.getUTCFullYear(),dm.getUTCMonth()+1,1)).toISOString().slice(0,10);
        periode.textContent=maj(MOIS[dm.getUTCMonth()])+" "+dm.getUTCFullYear();
        ag.querySelector(".ag-auj").hidden=mois===a0.slice(0,7);
        var g0=lundi(d1), g1=ajout(lundi(ajout(suiv,-1)),7);
        charger(g0,g1).then(function(){
          if(vue!=="mois") return;
          var cases=joursEntre(g0,g1).map(function(j){
            var c=cache[j]||{heures:[],fetes:[]}, sp=c.heures.filter(function(h){return (h.k.spe&&!h.journee)||h.k.alerte;}), hors=j.slice(0,7)!==mois;
            return '<button type="button" class="ag-case'+(hors?' hors':'')+(j===a0?' auj':'')+(j===jourM?' choisi':'')+'" data-j="'+j+'" aria-label="'+dateLongue(j)+'"><span class="ag-num">'+dt(j).getUTCDate()+'</span>'+
              sp.slice(0,3).map(function(h){return '<span class="ag-spe'+(h.k.alerte?' alerte':'')+'">'+(h.k.alerte?'⚠ ':'')+esc(h.t)+'</span>';}).join("")+(sp.length>3?'<span class="ag-plus">+'+(sp.length-3)+'</span>':'')+'</button>';
          }).join("");
          contenu.innerHTML='<div class="ag-grille"><div class="ag-js">'+["lun","mar","mer","jeu","ven","sam","dim"].map(function(x){return '<span>'+x+'</span>';}).join("")+'</div><div class="ag-cases">'+cases+'</div></div>'+
            '<div class="ag-detail">'+(jourM?listeJour(jourM,"Rien de prévu ce jour-là."):'<p class="ev-info">Touchez un jour pour voir tout son programme.</p>')+'</div>';
        },erreurA);
      } else {
        periode.textContent="";
        contenu.innerHTML='<p class="ev-info">Chargement des 12 prochains mois…</p>';
        charger(a0,ajout(a0,366)).then(function(){ if(vue!=="recherche") return; suggestions(); chercher(); },erreurA);
      }
    };
    var suggestions=function(){
      var vu={}, s=[];
      joursEntre(a0,ajout(a0,366)).forEach(function(j){ (cache[j]||{heures:[]}).heures.forEach(function(h){
        var t=norm(h.t); if(!h.k.spe||h.k.alerte||h.journee||/^(bapteme|mariage|funerailles)$/.test(t)||vu[t]) return; vu[t]=1; s.push(h.t); }); });
      var grands=s.filter(function(t){ return /communion|profession|confirmation|ordination|pelerinage|procession|rorate|noel|paques|fete|kermesse|retraite|veillee/.test(norm(t)); });
      var choix=(grands.length>=4?grands:grands.concat(s.filter(function(t){return grands.indexOf(t)<0;}))).slice(0,10);
      sugg.innerHTML=choix.length?'<span>Suggestions :</span> '+choix.map(function(t){return '<button type="button" class="puce" data-s="'+esc(t)+'">'+esc(t)+'</button>';}).join(""):"";
    };
    var chercher=function(){
      var q=norm(champ.value), mots=q.split(/\s+/).filter(function(m){return m.length>1;});
      if(!mots.length){ contenu.innerHTML='<p class="ev-info">Écrivez un mot (« communion », « confirmation »…) ou touchez une suggestion.</p>'; return; }
      var res=[];
      joursEntre(a0,ajout(a0,366)).forEach(function(j){ var c=cache[j]||{heures:[],fetes:[]};
        c.heures.forEach(function(h){ var t=norm(h.t+" "+h.lieu+" "+h.desc); if(mots.every(function(m){return t.indexOf(m)>=0;})) res.push([j,h]); });
        c.fetes.forEach(function(f){ var t=norm(f); if(mots.every(function(m){return t.indexOf(m)>=0;})) res.push([j,{t:f,journee:true,k:{lien:null},lieu:""}]); });
      });
      contenu.innerHTML=res.length?'<p class="ev-info">'+res.length+' date'+(res.length>1?'s':'')+' dans les 12 prochains mois</p><ul class="ev-liste ag-res">'+res.slice(0,80).map(function(x){
        var h=x[1]; return '<li class="'+(h.k.spe?'spe':'')+'"><time>'+maj(dateLongue(x[0],x[0].slice(0,4)!==a0.slice(0,4)))+'<br><small>'+(h.journee?'Journée':heure(h.d))+'</small></time><span class="ev"><span class="ev-t">'+titreAvecLien(h)+'</span>'+(h.lieu?'<span class="ev-lieu">'+esc(h.lieu)+'</span>':'')+'</span>'+(quoiTextes(h)?'<button type="button" class="ev-textes" data-j="'+x[0]+'" data-q="'+quoiTextes(h)+'">'+ICO_LIVRE+'<span>Textes</span></button>':'')+'</li>';
      }).join("")+'</ul>':'<p class="ev-info">Rien de trouvé dans les 12 prochains mois. Essayez un autre mot, ou <a href="/contact/">écrivez-nous</a>.</p>';
    };
    ag.querySelectorAll("[data-v]").forEach(function(b){ b.addEventListener("click",function(){ vue=b.dataset.v; dessinerA(); if(vue==="recherche") champ.focus(); }); });
    ag.querySelectorAll("[data-f]").forEach(function(b){ b.addEventListener("click",function(){ filtre=b.dataset.f; ecrirePref("cg-filtre2",filtre); dessinerA(); }); });
    nav.querySelectorAll("[data-n]").forEach(function(b){ b.addEventListener("click",function(){
      var n=+b.dataset.n;
      if(vue==="semaine") debutS=ajout(debutS,7*n);
      else { var d=dt(mois+"-01"); mois=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1)).toISOString().slice(0,7); jourM=null; }
      dessinerA();
    }); });
    ag.querySelector(".ag-auj").addEventListener("click",function(){ debutS=a0; mois=a0.slice(0,7); jourM=null; dessinerA(); });
    contenu.addEventListener("click",function(e){ var c=e.target.closest(".ag-case"); if(!c) return; jourM=c.dataset.j;
      ag.querySelectorAll(".ag-case").forEach(function(x){ x.classList.toggle("choisi",x===c); });
      ag.querySelector(".ag-detail").innerHTML=listeJour(jourM,"Rien de prévu ce jour-là."); ag.querySelector(".ag-detail").scrollIntoView({block:"nearest",behavior:"smooth"}); });
    sugg.addEventListener("click",function(e){ var b=e.target.closest("[data-s]"); if(!b) return; champ.value=b.dataset.s; chercher(); });
    var tq; champ.addEventListener("input",function(){ clearTimeout(tq); tq=setTimeout(chercher,200); });
    form.addEventListener("submit",function(e){ e.preventDefault(); chercher(); });
    var q0=new URLSearchParams(location.search).get("q"); if(q0){ vue="recherche"; champ.value=q0; }
    dessinerA(); fetes().then(function(){ if(vue!=="recherche") dessinerA(); });
  }

  /* =================== Page Textes du jour =================== */
  var tj=document.querySelector("[data-textes-jour]");
  if(tj){
    var jT=cleJour(new Date()), quoiT="messe";
    tj.innerHTML='<div class="tx-barre tx-barre-page"><div class="tx-onglets" role="tablist"><button type="button" role="tab" data-q="messe">Messe</button><button type="button" role="tab" data-q="Laudes">Laudes</button><button type="button" role="tab" data-q="Vespera">Vêpres</button></div>'+outilsTextes()+'</div><div class="tx-corps"><p class="tx-info">Chargement…</p></div>';
    var corpsT=tj.querySelector(".tx-corps"); brancherOutils(tj,corpsT);
    var montrer=function(){
      tj.querySelectorAll("[data-q]").forEach(function(b){ b.setAttribute("aria-selected",b.dataset.q===quoiT); });
      corpsT.innerHTML='<p class="tx-info">Chargement…</p>';
      var q=quoiT;
      office(tj,corpsT,q);
      chargerTextes(jT,q).then(function(r){ if(q!==quoiT) return; corpsT.innerHTML=r.html; dessiner(corpsT,r.sources); })
        .catch(function(){ corpsT.innerHTML='<p class="tx-info">Les textes de ce jour ne sont pas disponibles.</p>'; });
    };
    tj.querySelectorAll("[data-q]").forEach(function(b){ b.addEventListener("click",function(){ quoiT=b.dataset.q; montrer(); }); });
    var dj=document.querySelector("[data-textes-date]"); if(dj) dj.textContent=maj(dateLongue(jT,true));
    fetes().then(function(){ var f=feteDu(jT), z=document.querySelector("[data-textes-fete]"); if(z&&f) z.innerHTML=htmlFete(f); });
    montrer();
  }

  /* =================== Prochaines dates (pages thématiques), au style de Horaires =================== */
  var pds=document.querySelectorAll("[data-prochaines]");
  if(pds.length){
    var a1=cleJour(new Date()), horizon=120;
    var correspond=function(motifs,h){
      var t=norm(h.t); if(h.k.alerte) t=t.replace(/^pas d(e |')/,"");
      return motifs.some(function(m){ return m.test(t); });
    };
    var trouver=function(motifs,jours){
      var r=[]; joursEntre(a1,ajout(a1,jours)).forEach(function(j){ (cache[j]||{heures:[]}).heures.forEach(function(h){ if(correspond(motifs,h)) r.push([j,h]); }); }); return r;
    };
    var montrerPD=function(z,motifs,n){
      var r=trouver(motifs,horizon); if(!r.length){ z.hidden=true; return; }
      var vus=r.slice(0,n), parJour={}, ordre=[];
      vus.forEach(function(x){ if(!parJour[x[0]]){ parJour[x[0]]=[]; ordre.push(x[0]); } parJour[x[0]].push(x[1]); });
      z.querySelector(".pd-jours").innerHTML=ordre.map(function(j){
        return '<section class="ag-jour'+(j===a1?' auj':'')+'"><h3>'+maj(dateLongue(j,j.slice(0,4)!==a1.slice(0,4)))+'<span class="ag-fete">'+enteteFetes(j)+'</span></h3><ul class="ev-liste">'+parJour[j].map(function(h){return ligne(h,j,true);}).join("")+'</ul></section>';
      }).join("");
      var plus=z.querySelector(".pd-plus"); plus.hidden=r.length<=n&&horizon>=366; z.hidden=false;
      plus.onclick=function(){
        var suite=function(){ montrerPD(z,motifs,n+5); };
        if(r.length<=n+5&&horizon<366){ plus.disabled=true; charger(a1,ajout(a1,366)).then(function(){ horizon=366; plus.disabled=false; suite(); }); } else suite();
      };
    };
    var faire=function(){
      pds.forEach(function(z){
        var motifs=[]; try{ motifs=JSON.parse(z.dataset.prochaines).map(function(m){ return new RegExp(m); }); }catch(e){}
        if(!motifs.length) return;
        if(trouver(motifs,horizon).length<5&&horizon<366){ charger(a1,ajout(a1,366)).then(function(){ horizon=366; montrerPD(z,motifs,5); }); }
        montrerPD(z,motifs,5);
      });
    };
    charger(a1,ajout(a1,horizon)).then(faire,function(){});
    fetes().then(function(){ if(couvert[a1]) faire(); });
  }

  /* =================== Encart « prochaine date » (profession de foi, première communion, confirmation…) =================== */
  var evts=document.querySelectorAll("[data-evenement]");
  if(evts.length){
    var e1=cleJour(new Date());
    var premier=function(re,debut,fin){
      var r=null; joursEntre(debut,fin).some(function(j){ var c=cache[j]||{heures:[],fetes:[]};
        return (c.heures||[]).some(function(h){ if(h.k.annule||h.k.alerte||!re.test(norm(h.t))) return false; r=[j,h]; return true; }) ||
          (c.fetes||[]).some(function(t){ if(!re.test(norm(t))) return false; r=[j,{t:t,journee:true,lieu:"",k:{}}]; return true; }); }); return r;
    };
    var quand=function(x){ var j=x[0], h=x[1]; return maj(dateLongue(j,true))+(h.journee?"":" à "+heure(h.d)); };
    charger(e1,ajout(e1,400)).then(function(){
      evts.forEach(function(z){
        var d={}; try{ d=JSON.parse(z.dataset.evenement); }catch(e){}
        if(!d.m) return;
        var x=premier(new RegExp(d.m),e1,ajout(e1,400)); if(!x) return;
        z.querySelector(".evt-date").innerHTML="<strong>"+esc(quand(x))+"</strong>"+(x[1].lieu?"<br>"+esc(x[1].lieu):x[1].journee?"<br>"+esc(x[1].t):"");
        z.classList.add("evt-ok");
        if(d.a){
          var y=premier(new RegExp(d.a),ajout(x[0],-30),x[0]), p=z.querySelector(".evt-annexe");
          if(y){ p.innerHTML=esc(d.at||y[1].t)+" : "+esc(quand(y))+(y[1].lieu?", "+esc(y[1].lieu):""); p.hidden=false; }
        }
      });
    },function(){});
  }

  /* =================== Ouverture de l'église (bénévoles + offices de l'agenda) =================== */
  var ouvs=document.querySelectorAll("[data-ouverture]");
  if(ouvs.length){
    var JO=["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"];
    var OFFICE=/^(laudes|vepres|adoration|confessions?|chapelet|rosaire|salut)|messe/;
    var minutes=function(h){ var m=/^(\d{1,2}):(\d{2})$/.exec(h||""); return m?(+m[1])*60+(+m[2]):null; };
    var hm=function(n){ var h=Math.floor(n/60), m=n%60; return h+" h"+(m?" "+(m<10?"0":"")+m:""); };
    var minDe=function(d){ var t=new Intl.DateTimeFormat("fr-FR",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(d).split(":"); return (+t[0])*60+(+t[1]); };
    var lundiDe=function(j){ var w=dt(j).getUTCDay(); return ajout(j,-((w+6)%7)); };
    var segmentsDu=function(j,plages){                  // [{a,b,t,type}] pour le jour j (AAAA-MM-JJ)
      var nom=JO[(dt(j).getUTCDay()+6)%7], r=[];
      plages.forEach(function(p){ if(p.jour===nom){ var a=minutes(p.debut), b=minutes(p.fin); if(a!==null&&b>a) r.push({a:a,b:b,t:"Ouverte (bénévoles)",type:"ben"}); } });
      ((cache[j]||{}).heures||[]).forEach(function(h){
        if(h.journee||h.k.annule||h.k.alerte) return;
        var t=norm(h.t); if(!OFFICE.test(t)||/colmar/.test(norm(h.lieu))) return;
        var a=minDe(h.d), b=cleJour(h.f)===j?minDe(h.f):24*60; if(b<=a) b=a+60;
        r.push({a:a,b:b,t:h.t,type:"off"});
      });
      return r.sort(function(x,y){ return x.a-y.a||(x.type==="off"?-1:1); });
    };
    var fusion=function(segs){ var r=[]; segs.slice().sort(function(x,y){return x.a-y.a;}).forEach(function(s){ var d=r[r.length-1]; if(d&&s.a<=d.b) d.b=Math.max(d.b,s.b); else r.push({a:s.a,b:s.b}); }); return r; };
    var nomJour=function(j){ return j===aujourdhui?"aujourd’hui":j===ajout(aujourdhui,1)?"demain":JO[(dt(j).getUTCDay()+6)%7]; };

    var grille=function(z,d){
      var lundi=lundiDe(aujourdhui), corps=z.querySelector(".ouv-corps"), titre=z.querySelector(".ouv-semaine");
      var dessiner=function(){
        var jours=joursEntre(lundi,ajout(lundi,7)), tous=jours.map(function(j){ return segmentsDu(j,d.plages); });
        var deb=7*60, fin=21*60; tous.forEach(function(l){ l.forEach(function(s){ deb=Math.min(deb,Math.floor(s.a/60)*60); fin=Math.max(fin,Math.ceil(s.b/60)*60); }); });
        var tot=fin-deb, H=Math.round(tot/60*52), maint=minDe(new Date());
        var d0=dt(lundi), d6=dt(ajout(lundi,6));
        titre.textContent="Semaine du "+(d0.getUTCDate()===1?"1er":d0.getUTCDate())+(d0.getUTCMonth()!==d6.getUTCMonth()?" "+MOIS[d0.getUTCMonth()]:"")+" au "+(d6.getUTCDate()===1?"1er":d6.getUTCDate())+" "+MOIS[d6.getUTCMonth()];
        var heures=""; for(var h=deb;h<=fin;h+=60) heures+='<span style="top:'+((h-deb)/tot*100)+'%">'+(h/60)+' h</span>';
        var cols=jours.map(function(j,i){
          var dd=dt(j), segs=tous[i].map(function(s){
            return '<div class="ouv-s ouv-'+s.type+(s.b-s.a<45?' court':'')+'" style="top:'+((s.a-deb)/tot*100)+'%;height:'+((s.b-s.a)/tot*100)+'%" title="'+esc(hm(s.a)+" – "+hm(s.b)+" · "+s.t)+'"><span>'+esc(s.type==="ben"?"Bénévoles":s.t)+'</span><small>'+hm(s.a)+'</small></div>';
          }).join("");
          var ligneMaint=j===aujourdhui&&maint>deb&&maint<fin?'<i class="ouv-maint" style="top:'+((maint-deb)/tot*100)+'%"></i>':"";
          return '<div class="ouv-col'+(j===aujourdhui?" auj":"")+'"><div class="ouv-jt"><b>'+maj(JO[i]).slice(0,3)+'.</b> '+(dd.getUTCDate()===1?"1er":dd.getUTCDate())+'</div><div class="ouv-z" style="height:'+H+'px">'+segs+ligneMaint+'</div></div>';
        }).join("");
        var liste=jours.map(function(j,i){
          var l=tous[i], dd=dt(j);
          return '<section class="ouv-jl'+(j===aujourdhui?" auj":"")+'"><h3>'+maj(JO[i])+' '+(dd.getUTCDate()===1?"1er":dd.getUTCDate())+' '+MOIS[dd.getUTCMonth()]+'</h3>'+(l.length?'<ul>'+l.map(function(s){ return '<li class="ol-'+s.type+'"><span>'+hm(s.a)+' – '+hm(s.b)+'</span>'+esc(s.type==="ben"?"Église ouverte (bénévoles)":s.t)+'</li>'; }).join("")+'</ul>':'<p>Église fermée</p>')+'</section>';
        }).join("");
        corps.innerHTML='<div class="ouv-grille"><div class="ouv-h" style="height:'+H+'px">'+heures+'</div>'+cols+'</div><div class="ouv-liste">'+liste+'</div>';
      };
      var aller=function(n){ lundi=ajout(lundi,7*n); corps.classList.add("ouv-charge"); charger(lundi,ajout(lundi,7)).then(function(){ corps.classList.remove("ouv-charge"); dessiner(); },function(){ corps.classList.remove("ouv-charge"); }); };
      z.querySelector("[data-ouv-prec]").onclick=function(){ aller(-1); };
      z.querySelector("[data-ouv-suiv]").onclick=function(){ aller(1); };
      aller(0);
    };

    var encart=function(z,d){
      charger(aujourdhui,ajout(aujourdhui,8)).then(function(){
        var maint=minDe(new Date()), html="", ouvert=null;
        fusion(segmentsDu(aujourdhui,d.plages)).forEach(function(s){ if(maint>=s.a&&maint<s.b) ouvert=s; });
        var segsAuj=segmentsDu(aujourdhui,d.plages);
        if(ouvert){
          var enCours=segsAuj.filter(function(s){ return maint>=s.a&&maint<s.b; });
          var quoi=enCours.some(function(s){return s.type==="off";})?enCours.filter(function(s){return s.type==="off";})[0].t:"accueil par les bénévoles";
          html='<span class="oe-pastille ouverte"></span><div><strong>L’église est ouverte</strong><span>jusqu’à '+hm(ouvert.b)+' · '+esc(quoi)+'</span></div>';
        } else {
          var prochain=null;
          joursEntre(aujourdhui,ajout(aujourdhui,8)).some(function(j){
            var s=segmentsDu(j,d.plages).filter(function(x){ return j!==aujourdhui||x.a>maint; })[0];
            if(s){ prochain={j:j,s:s}; return true; } return false;
          });
          html='<span class="oe-pastille"></span><div><strong>L’église est fermée</strong><span>'+(prochain?'Elle ouvrira '+nomJour(prochain.j)+' à '+hm(prochain.s.a)+' · '+esc(prochain.s.type==="ben"?"accueil par les bénévoles":prochain.s.t):'Consultez les horaires')+'</span></div>';
        }
        z.innerHTML='<a class="oe" href="'+esc(d.lien)+'">'+html+'<span class="oe-lien">Horaires d’ouverture ›</span></a>';
        z.hidden=false;
      },function(){});
    };
    ouvs.forEach(function(z){ var d={}; try{ d=JSON.parse(z.dataset.ouverture); }catch(e){} d.plages=d.plages||[]; if(d.mode==="encart") encart(z,d); else grille(z,d); });
  }
})();
