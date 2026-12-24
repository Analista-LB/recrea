/* Local, deterministic Spanish incident analysis. The suggested captions are editable. */
(function () {
  'use strict';
  const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const upper = s => s ? s[0].toLocaleUpperCase('es') + s.slice(1) : '';
  const trim = s => s.trim().replace(/^[,;:–\s]+|[,;:–\s]+$/g, '');
  const caption = (s, fallback, fragment) => {
    s = trim(s);
    if (!s) return fallback;
    return upper(s) + (/[.!?…]$/.test(s) ? '' : fragment ? '…' : '.');
  };
  const vagueTask = 'No se describe la tarea previa.';
  const vagueResult = 'No se detallan otras consecuencias.';

  // A limited convenience for common introductions, never a guarantee of anonymity.
  function clean(text) {
    let s = String(text || '').normalize('NFC').replace(/\r/g, '\n')
      .replace(/[ \t\u00a0]+/g, ' ').replace(/ +([,.;:])/g, '$1')
      .replace(/([,;])(?=[A-Za-zÁÉÍÓÚáéíóúÑñ])/g, '$1 ').trim();
    const name = "[A-ZÁÉÍÓÚÑÜ][a-záéíóúñüA-ZÁÉÍÓÚÑÜ'’-]{1,30}";
    const fullName = name + "(?: (?:de (?:la )?|del )?" + name + "){0,3}";
    const role = '(?:trabajador(?:a)?|emplead[ao]|operari[ao]|operador(?:a)?|chofer|conductor(?:a)?|repartidor(?:a)?|colaborador(?:a)?|t[eé]cnic[ao]|ayudante|compañer[oa])';
    const skip = /^(?:al|el|la|un|una|de|del|en|por|con|a|y|para|sobre|se|me|sin|su|lo|durante|mientras|cuando|tras|luego|antes|despues|resulto|hubo|fue|estaba|sufrio|cayo|iba|ayer|hoy|no|recursos|accidente|incidente|caida|golpe|quemadura|resbalon|corte|tropiezo|atrapamiento|descripcion|area|sector|personal|lugar|tarea|operario|operaria|trabajadora?|emplead[ao]|operador|conductor|chofer)\b/;
    const givenName = /^(?:adrian|alberto|alejandr[ao]|ana|andrea|andres|angel|antonio|beatriz|bruno|camila|carlos|cecilia|claudi[oa]|cristian|cristina|daniel[ao]?|david|diego|eduardo|elena|esteban|fabian|federico|fernand[oa]|francisco|gabriel[ao]?|gonzalo|guillermo|gustavo|hector|hugo|ignacio|javier|jesica|jorge|jose|juan[ao]?|julian[ao]?|juli[oa]|laura|lucas|lucia|luis[ao]?|manuel[ao]?|marcel[oa]|marcos|maria|mario|martin[ao]?|mateo|matias|miguel|monica|nicolas|pablo|patrici[ao]|pedro|ramon|raul|ricardo|roberto|rodrigo|rosa|santiago|sebastian|sergio|silvia|sofia|tomas|valeria|victor)$/;
    const looksLikeName = n => fold(n).search(forks)<0 && !fold(n).split(/\s+/).some(w => skip.test(w) && !/^(de|la|del)$/.test(w)) && !skip.test(fold(n));
    const titled = new RegExp('(?:[Ee]l |[Ll]a )?(?:[Ss]r[a]?\\.?|[Ss]eñor[a]?) ' + fullName + '\\b', 'g');
    s = s.replace(titled, 'Una persona');
    const withRole = new RegExp('(' + role + ') (' + fullName + ')(?=\\s|,|\\.|$)', 'g');
    s = s.replace(withRole, (all, r, n) => looksLikeName(n) ? r : all);
    const intro = new RegExp('(^|[.?!,]\\s+|\\n)(' + fullName + ')(?:,? ((?:integrante|miembro|personal) de [^,.;\\n]{1,55}),?|(?=,? (?:' + role + '|se |me |fue |estaba |mientras |al |cuando |durante |sufri|resbal|tropez|cay|realiz|traslad|levant|trabaj|manipul|operaba|bajaba|sub[ií]a|camin|recibi|tuvo |qued[oó] |abri|cerr|empuj|ingres|retir|sal[ií]|mov[ií]|limpi|carg|descarg|usaba|utiliz|conduc|repar|instal|inspeccion|manej|revis|iba )))', 'g');
    s = s.replace(intro, (all, p, n, group) => {
      if (!looksLikeName(n) || (!group && !n.includes(' ') && !givenName.test(fold(n)))) return all;
      if (group) return p + 'Una persona ' + group.replace(/^\w+ /, '') + ',';
      return p + (p.includes(',')?'una':'Una') + ' persona';
    });
    return s.replace(/^Una persona, (operari[oa]|trabajador(?:a)?|emplead[oa]|operador(?:a)?|t[eé]cnic[oa])([^,;.]{0,52}), /i, (_,r,p)=>(r.endsWith('a')?'Una ':'Un ')+r+p+' ')
      .replace(/^Una persona (de [^,;.]+),\s*mientras se encontraba\b/i, 'Una persona $1 se encontraba')
      .replace(/^Una persona,?\s+(mientras|al|durante)\b/i, 'Una persona, $1')
      .replace(/^Una persona, (se |fue |estaba |sufri|resbal|tropez|cay)/i, 'Una persona $1');
  }

  // Match the event itself, not just a tool (e.g. a knife or forklift) in the vicinity.
  const triggers = [
    ['slip', /\b(?:res[bc]al\w*|patin(?:o|aron|e|a|azo|ando))\b/g],
    ['trip', /\b(?:trope[cz]\w*|tropie[cz]\w*|traspie\w*|trastabill\w*|se enredo los pies)\b/g],
    ['electric', /\b(?:electrocu\w*|electriz\w*|(?:descarga|choque|arco|quemadura|contacto) electric\w*|descarga(?= [^.;]{0,52}\b(?:cable|enchufe|tablero|tomacorriente|electricidad|tension|voltios?)\b)|pas[o] (?:la )?corriente|corrientazo|recibio corriente|toco (?:un |el )?cable (?:energizado|pelado|con tension))\b/g],
    ['vehicle', /\b(?:atropell\w*|arroll\w*|embist\w*|embest\w*|colision\w*|siniestro vial|accidente de transito|vuelco|volco)\b/g],
    ['pinch', /\b(?:atrap\w*|aprision\w*|aplast\w*|pellizc\w*|prensamiento|(?:se |me |le )(?:le |me )?enganch[oae]|(?:quedo|quedaron) (?:la |el |los |las )?(?:mano |dedo[s]? |pie )?(?:enganchad[oa]s?|pres[oa]s?|prensad[oa]s?|trabado[s]? entre))\b/g],
    ['cut', /\b(?:(?:se|me|le|nos|te|la|lo) (?:cort(?:a|e|o|aron|amos)|pinch(?:a|e|o|aron)|clav(?:a|e|o|aron)|reban\w*)|cortadur\w*|herida (?:cortante|punzante|incisa)|corte (?:en|del?|profundo|superficial|con)|(?:un |el )corte(?! de )|pinchazo|pun[cz]ion|lacer\w*|amput\w*|cort[o] (?:un |el |la |los |su )?(?:dedo|mano|brazo|piel|pie|pierna)s?)\b/g],
    ['burn', /\b(?:quemadur\w*|quem(?:a|o|e|aron|ad[ao]s?|andose|andome)|escald\w*)\b/g],
    ['exposure', /\b(?:inhal\w*|salpic\w*|intoxic\w*|asfixi\w*|exposicion (?:a|al)|(?:contacto|entro en contacto) con (?:un[a]? |el |la |los |las )?(?:acid\w*|sustancia\w*|gas\w*|liquid\w*|producto\w*|quimic\w*|cloro|solvente\w*|lavandina|vapor\w*)|derrame (?:de )?(?:acid\w*|quimic\w*|solvente\w*))\b/g],
    ['strain', /\b(?:sobre[\s-]?esfuerz\w*|tiron\w*|desgarr\w*|lumbalgi\w*|contractur\w*|distension muscular|esfuerzo excesivo|dolor (?:en (?:la |zona )?(?:zona )?)?(?:espalda|lumbar)|lumbago)\b/g],
    ['impact', /\b(?:golpe\w*|impact[oae]|impactaron|choc(?:o|a|aron|amos)|contusion\w*|objeto cayo|(?:caida de|cayo|cayeron|cae) (?:un[ao]? |el |la |las |los )?(?:objeto\w*|caja\w*|cajon\w*|material\w*|herramienta\w*|carga\w*|piezas?|bolsas?|piedras?|chapas?|ladrillos?)|(?:le|me|nos) (?:cayo|cae|cayeron|cayo encima)|(?:cayo|cae|cayeron) (?:encima|sobre (?:el |la |un |una |su )?(?:[a-z]+ )?(?:operari\w*|trabajador\w*|pie|pierna|cabeza|hombro|mano|brazo|dedos?)))\b/g],
    ['fall', /\b(?:ca[iy](?:o|eron|a|das?|do|endo)?|cae[nr]?|caerse|me cai|se precipito|desplom\w*|(?:perdi\w*|pierde\w*) (?:el )?equilibrio)\b/g]
  ];
  const harm = /\b(?:(?:me|te|nos|se|le) )?(?:lesion\w*|lastim\w*|esguin\w*|torc\w*|tuerce|fractur\w*|fisur\w*|disloc\w*|dobl(?:o|e|a) (?:el|la) (?:tobillo|rodilla|mano|muneca)|(?:sintio|senti|tuvo|present\w*|comenz\w* a sentir) (?:un |una )?(?:fuerte |intenso |agudo |leve )?(?:dolor\w*|molestia\w*|mareo\w*|ardor)|(?:perdio|pierde) (?:el conocimiento|la conciencia)|descomp\w*|desmay\w*|hirio|herid\w*|mare\w*|incrust\w*|sufri\w*|accident\w*)\b/g;
  const heights = /\b(?:escaleras?|escalones?|alturas?|andamios?|techos?|azoteas?|plataformas?|balcon\w*|entrepisos?|desnivel\w*|diferente nivel|distinto nivel|otro nivel|(?:desde|del|de un|de la caja del) (?:el |un )?camion|\d+(?:[.,]\d+)? ?(?:metros?|mts?|m)\b|(?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) metros)\b/;
  const vehicle = /\b(?:moto(?:cicleta)?s?|autos?|automovil\w*|autoelevador\w*|montacargas?|vehiculo\w*|coches?|camion\w*|furgon\w*|tractores?|transpalet\w*|zorra\w*|carretilla elevadora|grua\w*|camioneta\w*|bicicleta\w*)\b/;
  const lift = /\b(?:levant\w*|alz\w*|carg\w*|peso|pesad\w*|esfuerz\w*|empuj\w*|mov\w*|estib\w*|agach\w*|forz\w*|tirar|tire|arrastr\w*|repetitiv\w*)\b/;
  const negated = (s, i) => /\b(?:sin|no|ni|evito|evitar|descarto|descartaron|riesgo de|prevenir|prevencion de|peligro de)(?: (?:hay|hubo|presento|se|me|le|un|una|ningun|ninguna|sufrir|tener|que|llego a|evidencia de|sufrio|ha|habia|pudo|de)){0,4} $/.test(s.slice(Math.max(0,i-65),i));
  // A slip or trip may end without a fall. Look for explicit evidence of recovery.
  function avoidedFall(s) {
    const recovery = /\b(?:(?:no|casi) (?:(?:me|nos|se) )?(?:cai|caimos|cae|caen|cayo|cayeron|lleg(?:o|ue|aron) a caer(?:se|me|nos)?|termin(?:o|e|aron) (?:en el suelo|en el piso|cayendo)|hubo caida)|sin (?:llegar a )?(?:caer(?:se|me|nos)?|(?:que se produjera |registrarse )?(?:una |la )?caida)|(?:evit(?:o|e|a|aron|amos|ar|ando)|impidio) (?:(?:una |la |su )?caida|caer(?:se|me|nos)?)|(?:recuper|recobr|retom)(?:o|e|a|aron|amos|ar|ando) (?:el |su )?equilibrio|(?:se mantuvo|me mantuve|logro mantenerse|logre mantenerme|se quedo|consiguio mantenerse) (?:de|en) pie|se sostuvo a tiempo|logro sujetarse a tiempo)\b/g;
    let yes=false;
    const remaining=s.replace(recovery,(phrase,i)=>{
      if (!/^(?:no|casi|sin) /.test(phrase) && /\b(?:no|sin)(?: (?:pudo|logro|pude|logre|consiguio|poder|lograr|haber|llegar a|llego a|se)){0,3} $/.test(s.slice(Math.max(0,i-44),i))) return phrase;
      yes=true;
      return ' ';
    });
    return yes && !/\b(?:cayo|cai|caimos|cayeron|cae|caen|cayendo|desplomo|se precipito|sufrio una caida|termino en el (?:piso|suelo))\b/.test(remaining);
  }
  function findIncident(s) {
    const found = [];
    for (const [tag, pattern] of triggers) {
      for (const m of s.matchAll(pattern)) {
        const i = m.index;
        if (negated(s,i)) continue;
        let kind = tag;
        const near = s.slice(Math.max(0,i-85),i+85);
        if (tag === 'fall') {
          if (/\b(?:objeto|caja|cajon|material|herramienta|carga|pieza|bolsa|piedra|chapa|ladrillo)s?(?: de [a-z]+)? (?:se )?$/.test(s.slice(Math.max(0,i-52),i))) kind='impact';
          else if (m[0].endsWith('equilibrio')) kind='other';
          else if (/\b(?:mismo nivel|propia altura|propia estatura|al ras del suelo)\b/.test(near)) kind = 'fall';
          else kind = heights.test(near) ? 'height' : 'fall';
        }
        if (tag==='impact' && /^(?:cayo|cae|cayeron) sobre (?:su |el |la )?(?:pie|pierna|cabeza|hombro|mano|brazo|dedos?)\b/.test(m[0])) continue;
        if (tag==='impact' && /^golpe[oa] con (?:un |una |el |la )?(?:martillo|maza|mazo)\b/.test(s.slice(i)) && !/\b(?:se|me) $/.test(s.slice(0,i))) continue;
        if (tag==='impact' && /^(?:golpead[ao]|impactad[ao]) por\b/.test(s.slice(i)) && vehicle.test(s.slice(i,i+48))) kind='vehicle';
        if (tag === 'impact' && vehicle.test(near) &&
            (m[0].startsWith('choc') || vehicle.test(s.slice(Math.max(0,i-35),i)) && /(?:^| )(?:lo |la |le |me )?(?:golpeo|impacto)/.test(m[0]) && !/\b(?:se|me) $/.test(s.slice(0,i)))) kind = 'vehicle';
        if (tag === 'cut' && /^(?:un |el )?corte\b/.test(m[0]) && (/\b(?:de|para|del proceso de) $/.test(s.slice(0,i)) || /^corte (?:de|del) /.test(s.slice(i)) && !/\b(?:dedo|mano|pie|pierna|piel|brazo|cabeza)/.test(s.slice(i,i+32)))) continue;
        if (tag === 'slip' && m[0] === 'patinazo' && vehicle.test(near)) kind = 'vehicle';
        found.push({kind, i, end:i+m[0].length, tag});
      }
    }
    found.sort((a,b) => a.i-b.i);
    if (found.length) {
      const first = found[0];
      if (['slip','trip','fall'].includes(first.tag)) {
        const stumble = found.find(x=>['slip','trip'].includes(x.kind) && x.i-first.i<85);
        if (stumble && avoidedFall(s.slice(Math.max(0,first.i-30)))) {
          first.kind=stumble.kind;
          first.recover=true;
          return first;
        }
        if (found.some(x => x.kind === 'height' && x.i-first.i < 85)) first.kind = 'height';
        else if (first.kind === 'other' || first.kind === 'fall') {
          const nearby=found.filter(x=>x.i-first.i<85);
          first.kind = nearby.find(x => ['slip','trip'].includes(x.kind))?.kind || nearby.find(x=>x.kind==='fall')?.kind || first.kind;
        }
      }
      if (first.kind === 'burn' && found.some(x=>x.kind === 'electric' && x.i-first.i < 55)) first.kind = 'electric';
      return first;
    }
    for (const m of s.matchAll(harm)) {
      if (negated(s,m.index)) continue;
      return {kind:lift.test(s) && /dolor|lesion|molestia|lastim/.test(m[0]) ? 'strain':'other',i:m.index,end:m.index+m[0].length};
    }
    return {kind:'other',i:-1,end:-1};
  }

  const contexts = [
    ['office', /\b(?:oficina\w*|escritorio\w*|administracion|sector administrativo|sal[aó]n de reuniones|recepcion|computador\w*|teclado|archivo\w*)\b/],
    ['depot', /\b(?:deposito\w*|almacen\w*|bodega\w*|galpon\w*|estanteria\w*|racks?|pallets?|pales?|muelle de carga|centro de distribucion)\b/],
    ['factory', /\b(?:fabrica\w*|taller\w*|planta\w*|produccion|linea de montaje|cocina\w*|industria\w*|laboratorio\w*)\b/],
    ['outdoor', /\b(?:obra\w*|construccion|excavacion\w*|parque\w*|jardin\w*|techo\w*|azotea\w*|campo\w*|aire libre|andamio\w*|patio\w*|exterior\w*|predio\w*|forestal)\b/],
    ['street', /\b(?:calle\w*|avenida\w*|vereda\w*|acera\w*|reparto|ruta\w*|carretera\w*|via publica|estacionamiento\w*|playon\w*|transito|cliente\w*|tr[aá]fico|camion\w*|domicilio|distribucion)\b/],
    ['factory', /\b(?:maquina\w*|prensa\w*|rodillos?|cinta transportadora|torno\w*|tablero\w*|amoladora\w*|solda\w*|sierra\w*|horno\w*|aceite caliente|quimic\w*)\b/]
  ];
  function environment(s,area) {
    const a=fold(String(area||''));
    const explicit=contexts.find(x=>x[1].test(s)) || contexts.find(x=>x[1].test(a));
    if (explicit) return explicit[0];
    if (/\b(?:administrativ\w*|contabilidad|finanzas|recursos humanos|rr\.? ?hh|sistemas|tesoreria)\b/.test(a)) return 'office';
    if (/\b(?:mantenimiento|mecanica|envasado|embotellado|elaboracion|procesos|montaje|metalurg\w*|empaque)\b/.test(a)) return 'factory';
    if (/\b(?:transporte|flota|entregas?|despacho a domicilio)\b/.test(a)) return 'street';
    if (/\b(?:jardineria|agricultura|agro|cantera|paisajismo|espacios verdes)\b/.test(a)) return 'outdoor';
    return 'depot';
  }
  const anatomy = [
    ['hombro',/^(?:hombros?|claviculas?)$/],
    ['mano',/^(?:manos?|dedos?|pulgar(?:es)?|munecas?|palmas?|indice|falanges?)$/],
    ['brazo',/^(?:brazos?|antebrazos?|codos?)$/],
    ['pierna',/^(?:piernas?|muslos?|pantorrillas?|tibia|perone)$/],
    ['pie',/^(?:pies?|tobillos?|tal[o]n(?:es)?)$/],
    ['cabeza',/^(?:cabeza|craneo|frente|cara|rostro|nariz|cuello)$/],
    ['espalda',/^(?:espaldas?|cintura|columna|lumbar(?:es)?|lumbalgia|lumbago)$/],
    ['rodilla',/^rodillas?$/], ['ojo',/^(?:ojos?|ocular(?:es)?|cornea)$/]
  ];
  function bodyPart(s, start, recover) {
    const unharmed=/\b(?:sin (?:sufrir |presentar |reportar |registrarse |provocar )?|no (?:se |me |nos )?(?:registr\w*|report\w*|inform\w*|detect\w*|produj\w*|present\w*|sufri\w*|tuv\w*|observ\w*|hubo|hay|caus\w*|result\w*) )(?:(?:ninguna?|ningun tipo de|una|personas?) )?(?:lesion(?:es)?|lesionad[ao]s?|herid[ao]s?|danos? personales|consecuencias)\b(?! (?:graves?|mayores?|de gravedad|de consideracion|serias?|importantes?))|\b(?:iles[ao]s?|no (?:se lesiono|me lesione|se lastimo|me lastime))\b/;
    if (unharmed.test(s)) return '';
    let best = '', score = -1;
    for (const m of s.matchAll(/\b[a-z]+\b/g)) {
      const body = anatomy.find(x=>x[1].test(m[0]))?.[0];
      if (!body) continue;
      const pre = s.slice(Math.max(0,m.index-52),m.index), tail = s.slice(m.index + m[0].length, m.index + m[0].length + 20);
      if (/\b(?:de|a) $/.test(pre) && /^(?:espaldas?|pie|mano|frente|cabeza|rodillas?)$/.test(m[0]) && !/\b(?:fractura|lesion|esguince|dolor|corte) de $/.test(pre) || /^ (?:a|al)\b/.test(tail) && m[0]==='frente' || /^ de obra\b/.test(tail) && m[0]==='mano' || negated(s,m.index)) continue;
      if (/^dedo/.test(m[0]) && / del pie\b/.test(tail)) continue;
      let points = m.index >= start ? 3 : 0;
      if (/\b(?:lesion|lastim|doli|dolor|herid|fractur|esguinc|contusi|golpe|cort|quem|molestia|impact|torc|lacer|atrap|hinch)\w*\b[^.;]{0,28}$/.test(pre)) points += 5;
      if (/\b(?:en|del|su|la|el|los|las) $/.test(pre)) points += 1;
      if (points > score) { score=points; best=body; }
    }
    // An uninjured person may have held a guardrail or caught a foot on a cable.
    return recover && score<5 ? '' : best;
  }
  function details(s, hit) {
    const yes = regex => Array.from(s.matchAll(regex)).some(m => !negated(s,m.index));
    const crates = yes(/\b(?:cajon(?:es)?|jabas?|guacales?|canastos?|canastas?|gavetas?)\b(?! (?:de herramientas|de (?:un |la )?(?:escritorio|mueble|comoda)|del escritorio))/g) && !/\b(?:abri\w*|cerr\w*) (?:el |un )?cajon\b/.test(s);
    const boxes = yes(/\b(?:cajas?|bultos?|paquetes?)\b(?! (?:registradora|electrica|de herramientas|de fusibles|de cambios|del camion|de seguridad))/g);
    const truck = yes(/\b(?:camion(?:es)?|semirremolque\w*)\b/g);
    const wet = yes(/\b(?:charco\w*|[a-z]*humedad (?:en el piso|en el suelo)|(?:piso|suelo|superficie|vereda|baldosa|pavimento|pasillo|escalon|rampa|terreno|escalera|zona)(?: (?:estaba|quedo|se encontraba|aun|muy|estando|con)){0,3} (?:mojad[oa]s?|humed[oa]s?|agua|aceite|liquido|grasa)|(?:agua|aceite|liquido|grasa) (?:derramad[oa]|en el piso|en el suelo))\b/g);
    const recover=!!hit.recover;
    const cable=['trip','slip','height','fall'].includes(hit.kind) && yes(/\b(?:cables?|mangueras?|alargues?|prolongador(?:es)?|cableado)\b/g) &&
      (/\b(?:con|sobre|por|contra|en|por culpa de) (?:el |la |una? |las |los |unas? |unos? |ese |esa |dos )?(?:cables?|mangueras?|alargues?|prolongador(?:es)?|cableado)\b/.test(s) ||
        /\b(?:cables?|mangueras?|alargues?|prolongador(?:es)?|cableado)\b[^.;]{0,50}\b(?:piso|pasillo|paso|suelo|tirad\w*|cruz\w*|atraves\w*|suelt\w*|trope\w*|tropie\w*|resbal\w*)\b/.test(s));
    return {crates,boxes,truck,wet,recover,cable,body:bodyPart(s,hit.i,recover)};
  }

  function sentences(s) {
    return s.split(/(?<!\b(?:sr|sra|dr|dra|ing|av|aprox|p|a|m|hs|h|nro|lic|art)\.)(?<=[.?!;])\s+|\n+/i).map(trim).filter(Boolean);
  }
  // Grow a verb match to include the subject pronouns and auxiliary verb.
  function phraseStart(f, i) {
    const p = f.slice(0,i).match(/\b(?:(?:(?:y |e )?(?:lo que |por lo que |por eso |por esto |como consecuencia,? )?)(?:(?:a mi|a el|a ella|me|nos|le|lo|la|se|les|te) ){0,3}(?:(?:sufr(?:e|i|io|ieron)|recib(?:e|i|io|ieron)|tuvo|tuve|tiene|tuvieron|hubo|sintio|senti|siente|provoc\w*|gener\w*|produj\w*|produc\w*|ocasion\w*|caus\w*|qued\w*|fue|era|result\w*|ha|habia|fui|fueron|es|estaba|termin\w*|acabo|present\w*|da|dio|doy|hacer|hacerse) )?(?:(?:un|una|unas|unos|el|la|las|los|fuerte|grave|leve|pequeno|pequena|gran|profundo|repentino|intenso|doloroso|brusco|severo|ligera|dolorosa) )*)$/);
    return p ? i-p[0].length : i;
  }
  const taskVerb = /\b(?:\w{3,}(?:aba|abamos|aban|ian|iendo|ando|iamos)|(?:ten|hac|ven|sub|descend|recorr|abr|pon|dirig|distribu|sal|deb|cubr|conduc|corr|mov|tra|volv|pod|proced|segu|sosten|barr|recog|pul|atend|repon|ofrec|le|quer|manten|recib|extra|sufr|serv|acud)ia|estoy|estuve|estuvo|iba|van|va|fui|voy|fue|era|hacia|puso|puse|abrio|salio|empezo|subio|bajo|levanto|cargo|traslado|realizo|coloco|comenzo|movio|transporto|termino|limpio|saco|camino|manipulo|trabaja|realiza|traslada|mueve|carga|transporta|manipula|camina|sube|baja|levanta|retira|encuentra|dirige|procede|utiliza|acomoda|coloca)\b/;
  const startsWithTask = /^(?:al |mientras |cuando |durante |en el momento de |antes de |despues de |luego de |tras |\w{3,}(?:ando|iendo) )/;
  const isTask = f => startsWithTask.test(f) || taskVerb.test(f);
  function divideTask(line, i, hasPrevious) {
    if (i <= 0) return ['',line];
    let split = phraseStart(fold(line),i);
    const prefix = fold(line.slice(0,split));
    const aside = line.slice(0,split).match(/^([^,]{1,45}), ((?:al|durante|mientras) .+), $/i);
    if (aside) return [aside[2].replace(/^mientras /i,''),aside[1]+' '+line.slice(split)];
    if (hasPrevious && /^(?:durante |en |a las |al )/.test(prefix)) return ['',line];
    // A report may omit the comma between a time phrase and the subject of the event.
    const subject=prefix.match(/\b(?:el|la|las|los|un|una|unos|unas|dos|tres) (?:cajas?|cajon(?:es)?|herramientas?|objetos?|piezas?|bultos?|paquetes?|chapas?|elementos?|bolsas?|material(?:es)?|operari[oa]s?|trabajador(?:a|es|as)?|emplead[oa]s?|personas?|autoelevador\w*|montacargas|vehiculos?|camion(?:es)?)(?: de [a-z]+){0,2} $/);
    if (subject && /^(?:durante |tras |despues de |luego de |en )/.test(prefix) && !/\b(?:de|a|con|sin|sobre|para|en|por|desde|hacia|entre|contra|hasta) $/.test(prefix.slice(0,subject.index)) && subject.index>9) {
      return [trim(line.slice(0,subject.index)),line.slice(subject.index)];
    }
    const bounds = Array.from(prefix.matchAll(/(?:, *(?:y |e )?| +(?:y |e )?(?:(?:es|fue) )?cuando | +(?:y |e )?(?:en ese momento|de repente|entonces|al instante|repentinamente|de pronto),? | +(?:y|e) )/g));
    for (let j=bounds.length-1;j>=0;j--) {
      const b=bounds[j], suffix=prefix.slice(b.index+b[0].length);
      if (suffix.length > 80 || isTask(suffix) || /^(?:mientras|cuando|al) /.test(suffix)) continue;
      if (isTask(prefix.slice(0,b.index)) || !hasPrevious && b[0].includes(',') && /^(?:en |sobre |a las |el dia |ayer )/.test(prefix)) {
        split=b.index+b[0].length;
        break;
      }
    }
    let before=trim(line.slice(0,split)), event=trim(line.slice(split));
    before = before.replace(/(?:,? (?:(?:y|e) )?(?:(?:es|fue) )?(?:cuando|en ese momento|de repente|entonces|al instante|repentinamente|de pronto)| (?:y|e))$/i,'');
    if (!isTask(fold(before)) && !(before && split!==phraseStart(fold(line),i))) return ['',line];
    if (hasPrevious && /^(?:durante |en |a las |al |cuando |mientras )/.test(fold(before)) && !taskVerb.test(fold(before))) return ['',line];
    if (/^(?:cuando|mientras) /i.test(before) && taskVerb.test(fold(before))) before=before.replace(/^(?:cuando|mientras) /i,'');
    before = before.replace(/^((?:el|la|un|una) [a-záéíóúñ]+),? (?:que|mientras) /i,'$1 ');
    event = event.replace(/^(?:(?:y|e) )?(?:(?:es|fue) )?cuando |^(?:y|e) /i,'');
    return [trim(before),event];
  }
  function divideResult(line, eventEnd) {
    const f=fold(line), tail=f.slice(eventEnd);
    const recover=tail.match(/[, ]+(?:(?:pero|aunque|y) )?(?=(?:no (?:se |me )?(?:cayo|cae|cai|llego a caer)|recuper[oae] (?:el|su) equilibrio|evit[oae] (?:la caida|caer)|(?:logro mantenerse|se mantuvo) (?:de|en) pie)\b)/);
    if (recover) return [trim(line.slice(0,eventEnd+recover.index)),line.slice(eventEnd+recover.index+recover[0].length)];
    const m=tail.match(/\b(?:lo que (?:le |me |se )?|por lo (?:que|cual) |(?:como|a) (?:consecuencia|raiz) |(?:a |en )?consecuencia de (?:ello|esto)|(?:provoc|caus|ocasion|gener|result|qued)ando\w*|produciendo\w*|sufriendo\w*|(?:se|me) golpe\w*|golpeandose|(?:le |me |se )?(?:lesion\w*|lastim\w*|fractur\w*|fisur\w*|esguinc\w*|torc\w*|disloc\w*|romp(?:io|i)|tuerce|hirio|desmay\w*|sufrio|tuvo que|fue atendid\w*|fue trasladad\w*|presento|quedo con|quedo sin|quedo herid\w*|no pudo|no se registr\w*|no hubo|sin lesion\w*|sin consecuencias|dolor|molestias?|herid\w*|contusion\w*|quemadura\w*|cortadura\w*|produc\w*|provoc\w*|ocasion\w*|caus\w*|impid\w*|impide)|perdio el conocimiento)\b/);
    if (!m) return [line,''];
    let i=phraseStart(f,eventEnd+m.index);
    const connector = f.slice(0,i).match(/(?:[, ]+(?:y |e )?(?:con |con una? |con el |con la |(?:como )?resultado de |por lo que |lo que |por eso ))$/);
    if (connector) i-=connector[0].length;
    if (i<eventEnd) i=eventEnd+m.index;
    let event=trim(line.slice(0,i)).replace(/ (?:y|e)$/i,'');
    let after=trim(line.slice(i)).replace(/^(?:y|e) /i,'').replace(/^lo que /i,'Esto ').replace(/^por lo (?:que|cual) /i,'Por eso, ')
      .replace(/^(?:provoc|caus|ocasion|gener)[aá]ndo(le|me|les|nos|se)? /i,(_,p)=>'Esto '+(p?(p==='se'?'le':p)+' ':'')+'provocó ')
      .replace(/^produci[eé]ndo(le|me|les|nos)? /i,(_,p)=>'Esto '+(p?p+' ':'')+'produjo ')
      .replace(/^sufriendo /i,'Sufrió ').replace(/^quedando /i,'Quedó ').replace(/^resultando /i,'Resultó ')
      .replace(/^lesion[aá]ndose /i,'Se lesionó ').replace(/^lastim[aá]ndose /i,'Se lastimó ').replace(/^fractur[aá]ndose /i,'Se fracturó ').replace(/^golpe[aá]ndose /i,'Se golpeó ')
      .replace(/^con /i,'El hecho terminó con ').replace(/^(?:una? |la |el )?(?:lesión|lesiones|herida|dolor|fractura|quemadura|contusión|esguince)\b/i, x=>'Se informó '+x);
    if (!after || !event) return [line,''];
    return [event,after];
  }
  function script(s, hit) {
    const lines=sentences(s);
    let index=0, start=0;
    if (hit.i>=0) {
      for (let k=0,from=0;k<lines.length;k++) {
        const offset=s.indexOf(lines[k],from);
        if (offset>hit.i) break;
        index=k; start=offset; from=offset+lines[k].length;
      }
    } else if (lines.length>1 && isTask(fold(lines[0]))) {
      index=1;
    }
    const first=lines[index]||'';
    let [scene,result]=hit.i>=0 ? divideResult(first,Math.min(first.length,hit.end-start)) : [first,''];
    let [task,event]=divideTask(scene,hit.i-start,index>0);
    if (!task && !index && hit.i>=0) {
      const part=fold(event).slice(hit.end-start).match(/[, ]+((?:mientras |cuando |al [a-z]+[aei]r\b|durante (?:la|el|una?) |(?:cargando|levantando|manipulando|empujando|moviendo|subiendo|bajando|trasladando) )[^,;.?!]+)[.!?]?$/);
      if (part && !/\b(?:caer|caerse|golpear|golpearse|resbalar|tropezar|caida|impacto|golpe|resbalon)\b/.test(part[1])) {
        const k=hit.end-start+part.index;
        task=trim(event.slice(k)).replace(/[.]$/,'').replace(/^(?:mientras|cuando) /i,'');
        event=trim(event.slice(0,k));
      }
    }
    const previous=[...lines.slice(0,index),task].filter(Boolean).join(' ');
    const next=[result,...lines.slice(index+1)].filter(Boolean).join(' ');
    const fragment=!!task && startsWithTask.test(fold(task)) && !/^(?:mientras |cuando )/.test(fold(task));
    return {
      before:caption(previous,vagueTask,fragment),
      event:caption(event,'No se describe el incidente.'),
      after:caption(next,vagueResult)
    };
  }

  // Identify the vehicle separately from the impact. A forklift can also be
  // incidental to a fall, a cut or an electrical fault.
  const forks=/\b(?:auto[ -]?(?:elevador(?:as?|es)?|elevadore|elevdor|elevadorr|levador(?:es)?)|monta[ -]?cargas?|clar(?:ck?|k)e?s?|carretillas? (?:elevadoras?|de horquillas?)|gruas? horquillas?|elevador(?:es)? (?:a |de )?(?:horquillas?|pal+ets?|paletas?)|fork[ -]?lifts?)\b/g;
  const collision=/\b(?:choques?|choc(?:a|an|o|aba|aron|amos|ando|ar|arse|ad[oa]s?)|choqueamos|colision\w*|impact(?:a|an|o|aron|os|ar|ando|ad[oa]s?)|golpe(?:s|a|o|an|aron|ando|ad[oa]s?)?|atropell\w*|arroll\w*|embist\w*|embest\w*|se dio contra|se llevo (?:(?:por )?delante|puest[oa])|se estrello|se incrusto|rozo)\b/g;
  const forkObjects = [
    ['forklift',/\b(?:fork|otro (?:equipo|vehiculo igual|igual))\b/],
    ['rack',/\b(?:racks?|racs?|estanterias?|estantes?|estanteros?|anaqueles?|gondolas?|estibas?|estructuras? de almacenamiento)\b/],
    ['wall',/\b(?:pared(?:es)?|muros?|paredon(?:es)?|tabiques?|porton(?:es)?|tapias?|medianeras?)\b/],
    ['post',/\b(?:postes?|pilar(?:es)?|columnas?|parantes?|bolardos?|puntal(?:es)?|pilotes?)\b(?! vertebral)/],
    ['truck',/\b(?:camion(?:es)?|acoplados?|semirremolques?|trailers?|camionetas?|furgon(?:es)?)\b/],
    ['pallet',/\b(?:pal+ets?|pales?|paletas?|tarimas?)\b/],
    ['pedestrian',/\b(?:peaton(?:es|as?)?|personas?|operari[oa]s?|trabajador(?:a|es|as)?|emplead[oa]s?|companer[oa]s?|colaborador(?:a|es|as)?|hombres?|mujer(?:es)?|transeuntes?|visitantes?|ayudantes?|repartidor(?:es|a)?|operador(?:a|es|as)?|conductor(?:a|es|as)?|chofer(?:es)?)\b/]
  ];
  const forkClosing='El relato no detalla las consecuencias del choque.';
  const forkAction='Durante la maniobra se produce un choque. El punto de impacto es ilustrativo.';
  const markForks=s=>s.replace(forks,'fork');
  function excludedCollision(s,i) {
    const prior=s.slice(Math.max(0,i-65),i);
    if (/\bno (?:pudo|consiguio|logro|llego a) evitar (?:un |una |el |la )?$/.test(prior)) return false;
    return negated(s,i)||/\b(?:casi|por poco|evito|evitar|evitando|sin|riesgo de|no llego a|no se produjo|no se registro|no hubo|para no|posible|prevenir|peligro de|a punto de|sin llegar a|estuvo por) (?:el |la |un |una |que |se ){0,3}$/.test(prior);
  }
  function forkliftTarget(before,after,verb) {
    // Give precedence to the object of the collision over the driver, the
    // load on the forks and other objects mentioned in the description.
    const left=markForks(before).replace(/^.*[.;!?\n]/,'').trim();
    const right=markForks(after).split(/[.;!?\n]/)[0].trim();
    const windowText=left+' '+verb+' '+right;
    const both=/\b(?:dos|2|ambos|varios|tres|3|los) fork\b|\bentre fork\b(?! (?:y|con) )|\bfork\b[^.;]{0,70}\b(?:y|con|contra|vs|versus) (?:un |el |otro |segundo )?fork\b/.test(windowText);
    if (both || /\bfork\b/.test(windowText)&&/\b(?:con|contra|a) (?:un )?otr[oa](?: igual)?(?:$|,| (?:en|al|durante|que|del|de|sin)\b)/.test(right)) return 'forklift';
    const object=(part,passive=false)=>{
      const peopleExcluded=/\b(?:sin (?:heridos|lesionados|contacto|golpear|alcanzar|tocar)|sin que|no (?:hubo|impacto)|ningun|cerca de|delante de|al lado de|junto a|evit\w*|casi|presencia de|sin involucrar|mientras|donde|al intentar|al tratar|esquivar|para no)\b/;
      const cut=part.split(peopleExcluded)[0].split(/,| (?:porque|luego|mientras|cuando|durante|al pasar|antes de|despues de) /)[0];
      let best='generic', at=Infinity;
      for(const [key,rx] of forkObjects) {
        const m=cut.match(rx);
        if(!m||m.index>=at)continue;
        const start=cut.slice(0,m.index);
        if (key==='pedestrian') {
          if (/\b(?:a cargo de|conducido por|operado por|manejado por|operaba|conducia|conduciendo|lo vio)\b/.test(start)) continue;
          if (!passive && !/(?:^|\b(?:a|al|con|contra|sobre|versus|vs) )(?:un |una |el |la |las |los |otro |otra |dos |tres |varios |varias )?$/.test(start) &&
              !(/^(?:choque|colision|impacto|golpe)$/.test(verb)&&/\bfork y (?:un |una |el |la )?$/.test(start))) continue;
          if (/\b(?:aviso|informo|llamo|detuvo|ayudo|intervino|observo|vio|evito|se aparto)\b/.test(cut.slice(m.index+m[0].length,m.index+m[0].length+18))) continue;
        }
        if (key==='pallet' && /\b(?:cargad[oa]|transport\w*|llev\w*|traslad\w*|moviendo|alzando|levant\w*|bajando|apilando|al salir con|al entrar con|al ingresar con|sin)\b/.test(start)) continue;
        if (key==='forklift' && !/\bfork\b/.test(left+' '+part.slice(0,m.index))) continue;
        if (key==='post'&&/\b(?:lesion|dolor|fractura) (?:en (?:la )?|de )$/.test(start)) continue;
        at=m.index;best=key;
      }
      return best;
    };
    const against=right.match(/(?:^| )(?:contra|versus|vs|frente a) (.+)$/);
    if(against&&!/\b(?:evit\w*|casi|sin golpear|para no)\b/.test(right.slice(0,against.index))) {
      const target=object(against[1]);
      if(target!=='generic')return target;
    }
    const direct=object(right);
    if(direct!=='generic')return direct;
    // Passive wording, e.g. "Una operaria fue golpeada por un Clark".
    if (/\bfork\b/.test(right)&&!/\bfork\b/.test(left)&&
        (/^(?:(?:por|con|contra) )?(?:el |un |una |la )?fork\b/.test(right)||/\bentre\b/.test(right))) {
      const subject=left.split(/,| cuando | mientras /).pop();
      if (!/\b(?:conducia|operaba|manejaba|conductor de|operador de|chofer de|zorra|transpaleta)\b/.test(subject)) {
        const t=object(subject,true);
        if (t==='pedestrian'&&!/\b(?:peaton\w*|cruz\w*|camin\w*|a pie|fue|fueron|resulto|quedo)\b/.test(subject)&&!/^(?:atropell|embist|arroll)/.test(verb)) return 'generic';
        if(t!=='generic')return t;
      }
    }
    if (/\b(?:me|nos|te)\s*$/.test(left) && /^(?:atropell|arroll|embist|golpe|impact)/.test(verb)) return 'pedestrian';
    if (/\b(?:la|lo|los|las)$/.test(left) && /^(?:atropell|arroll|embist)/.test(verb) &&
        forkObjects.some(([key,rx])=>key==='pedestrian'&&rx.test(before))) return 'pedestrian';
    return 'generic';
  }
  function forkliftIncident(f,primary) {
    if (f.search(forks)<0) return null;
    for (const m of f.matchAll(collision)) {
      const i=m.index, end=i+m[0].length, verb=m[0];
      const before=f.slice(0,i), after=f.slice(end);
      const prev=before.slice(-160), next=after.slice(0,135);
      if ((prev+' '+next.split(/[.;!?\n]/)[0]).search(forks)<0) continue;
      if (excludedCollision(f,i)) continue;
      if (/^ (?:electric\w*|termico|anafilactico|emocional|de calor|de corriente|de tension|de frio|de energia)\b/.test(next)) continue;
      if (primary.i>=0&&primary.i<i&&primary.kind!=='vehicle' && !(primary.kind==='other'&&/\b(?:al |tras |por )$/.test(prev))) continue;
      if (/^(?:golpe|impact)/.test(verb) && (
        /\b(?:se|me|nos) $/.test(prev)&&!/^ (?:contra|con|por) /.test(next) ||
        /^ (?:en |de )?(?:el |la |los |las |su )?(?:cabeza|mano|dedo|rodilla|brazo|hombro|pierna|espalda|pie)\b/.test(next)&&!/\bfork\s+(?:le |lo |la |me )?$/.test(markForks(prev)) ||
        /\b(?:carga|caja|cajon|pieza|objeto|pal+et|paleta|herramienta) (?:le |lo |la )?$/.test(prev) ||
        /\b(?:de|sin) $/.test(prev)&&!/^\s+(?:de |del |con |contra )/.test(next)
      )) continue;
      if (/\b(?:al bajar|al descender|al subir|al salir|bajando|descendiendo|subiendo|salia|bajaba|subia|descendia) (?:del?|de un|al|a un) (?:fork)\b/.test(markForks(prev+' '+next)) &&
          !/\bfork (?:choc|colision|impact|atropell)/.test(markForks(f))) continue;
      const target=forkliftTarget(before,after,verb);
      const reverse=Array.from(f.matchAll(/\b(?:marcha (?:hacia )?atras|en reversa|de reversa|retroces[oa]|retroced\w*|(?:iba|circul\w*|maniobr\w*|march\w*|movi\w*|yendo|avanz\w*) hacia atras|recul\w*|de culata)\b/g))
        .some(t=>!/\b(?:no|sin|nunca|evito)(?: (?:iba|fue|ir|en|la|hacer|usar|dar|puso|poder|se|estaba|maniobra de)){0,4} $/.test(f.slice(Math.max(0,t.index-44),t.index)));
      const empty=/\b(?:sin (?:llevar |transportar |una |ninguna )?(?:carga|cargar|mercaderia|materiales?|productos?|pal+ets?|paletas?|cajas?)|en vacio|(?:horquillas?|unas?) vacias?|(?:no|ni) (?:llevaba|transportaba|tenia) (?:ninguna )?carga)\b/.test(f) ||
        /\bfork (?:estaba |iba |circulaba |venia |totalmente |se encontraba |marchaba )?(?:vaci[oa]|descargad[oa])\b/.test(markForks(f));
      const boxes=/\b(?:cajas?|cajon(?:es)?|bultos?|paquetes?|carton(?:es)?|mercaderia envasada)\b/.test(f)&&!/\b(?:cervezas?|birras?|porrones?|barriles? de cerveza)\b/.test(f);
      return {kind:'vehicle',tag:'forklift',i,end,target,reverse,load:empty?'empty':boxes?'boxes':'beer'};
    }
    return null;
  }
  function forkliftScript(s,hit) {
    const lines=sentences(s);
    let n=0, start=0;
    for(let i=0,from=0;i<lines.length;i++){
      const idx=s.indexOf(lines[i],from);
      if(idx>hit.i)break;
      n=i;start=idx;from=idx+lines[i].length;
    }
    let scene=lines[n]||s, effect='';
    const result=fold(scene).slice(hit.end-start).match(/(?:, *| +)(?:y |pero )?(?=(?:sin (?:personas |que |herid|lesion|danos|consecuencias|dejar |provocar )|nadie |no (?:se |hubo |result|sufri|hay )|(?:el |la |una? )?(?:operari[oa]|trabajador[a]?|conductor[a]?|peaton|carga|chofer) (?:result|sufr|qued|se |cay|avis|inform|notific|detuvo|llamo)|(?:se |le )?(?:produj|lesion|registr|fractur|lastim|derrumb|derram|dan|rompi|cay|desprend|volc|desplom|detuv|inform|dio aviso|notific|aisl|redujo|detuvo)|resulto |sufrio |quedo |hubo |fue atendid|fue trasladad|solo (?:hubo|se )|el incidente ))/);
    if(result){
      const j=hit.end-start+result.index;
      effect=trim(scene.slice(j+result[0].length));
      scene=trim(scene.slice(0,j));
    }
    let [task,event]=divideTask(scene,hit.i-start,n>0);
    if(!event||/^(?:contra |con |del? |en |por |[a-z]+(?:ando|iendo) )/i.test(event)||/^en /i.test(task)&&!taskVerb.test(fold(task))){task='';event=scene}
    const prev=[...lines.slice(0,n),task].filter(Boolean).join(' ');
    const next=[effect,...lines.slice(n+1)].filter(Boolean).join(' ');
    const cargo=hit.load==='empty'?'sin carga':hit.load==='boxes'?'con cajas':'con una paleta de cerveza';
    let intro=hit.reverse?'En esta recreación, un autoelevador circula marcha atrás '+cargo+'.':
      hit.load==='beer'?'En esta recreación, un autoelevador traslada una paleta de cerveza.':'En esta recreación, un autoelevador avanza '+cargo+'.';
    if (/\b(?:estacionad\w*|detenid\w*|parad\w*|inmovil\w*)\b/.test(fold(scene)))
      intro='Esta recreación muestra la posición del autoelevador antes del choque.';
    const canonical=markForks(fold(event)).replace(/[.!?]$/,'').trim();
    if (/^(?:choque|impacto|colision|golpe) (?:de |del |con |contra |en )?(?:el |un |una |la )?fork$/.test(canonical) ||
        /^(?:choco|choca|colisiono|colisiona|impacto)$/.test(canonical) ||
        /^(?:el |un |una |la )?fork (?:choco|choca|impacto|colisiono|colisiona)$/.test(canonical))
      event=forkAction;
    else if (!/^impactó /i.test(event)&&/^(?:choque|impacto|golpe|colision) (?:de |del |con |entre |contra |en |frontal |lateral |trasero )/.test(canonical))
      event=(canonical.startsWith('colision')?'Se registra una ':'Se registra un ')+event[0].toLowerCase()+event.slice(1);
    if (hit.target==='generic' && event!==forkAction && /^(?:choque|colision|impacto) (?:de |del |con )/.test(canonical)) {
      event=caption(event,'')+' El punto de impacto es ilustrativo.';
    }
    return {before:caption(prev,intro,!!task&&startsWithTask.test(fold(task))),event:caption(event,forkAction),after:caption(next,forkClosing)};
  }

  window.analyzeIncident = function analyzeIncident(text,area,options={}) {
    const s=clean(text), f=fold(s), primary=findIncident(f);
    // A reported near miss must not fall through to the vehicle–person animation.
    if (primary.kind==='vehicle'&&primary.i>=0&&f.search(forks)>=0&&excludedCollision(f,primary.i))
      primary.kind='other';
    const liftHit=forkliftIncident(f,primary), hit=liftHit||primary;
    if (liftHit && options) {
      if (['beer','empty','boxes'].includes(options.forkLoad)) liftHit.load=options.forkLoad;
      if (['yes','no'].includes(options.reverse)) liftHit.reverse=options.reverse==='yes';
    }
    const place=liftHit?f.replace(/\b(?:camion(?:es)?|camionetas?|pal+ets?|pales?)\b/g,' '):f;
    const setting=environment(place,area);
    const props={...details(f,hit),forklift:!!liftHit,forkTarget:liftHit?.target||'generic',reverse:!!liftHit?.reverse,forkLoad:liftHit?.load||'beer'};
    if (liftHit&&props.body) {
      const bodyText=f.replace(/\b(?:contra |con |colisiono |choco |golpeo |impacto )(?:la |una )?columna\b(?! vertebral)/g,t=>' '.repeat(t.length));
      props.body=bodyPart(bodyText,hit.i,false);
      if (props.body&&/\b(?:columna|frente|mano)\b/.test(f) && !/\b(?:lesion\w*|sufr\w*|lastim\w*|herid\w*|dolor\w*|fractur\w*|se golpe\w*)\b/.test(f)) props.body='';
    }
    return {kind:hit.kind,props,setting,...(liftHit?forkliftScript(s,hit):script(s,hit))};
  };
})();
