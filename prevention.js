/* Local suggestion library. Text is only used to select recommendations, never interpolated. */
(function () {
  'use strict';
  const hse = (title,path) => ({title:'HSE · '+title,url:'https://www.hse.gov.uk/'+path});
  const osha = (title,path) => ({title:'OSHA · '+title,url:'https://www.osha.gov/'+path});
  const sources = {
    route:hse('Manipulación manual de cargas y planificación del traslado','msd/manual-handling/good-handling-technique.htm'),
    slip:hse('Resbalones y tropiezos al circular con cargas','construction/safetytopics/falls.htm'),
    path:hse('Resbalones y tropiezos, causas y prevención','slips/preventing-overview.htm'),
    wet:hse('Cómo prevenir resbalones en pisos húmedos durante la limpieza','cleaning/topics/slips.htm'),
    truck:{title:'SRT · Manual de buenas prácticas en transporte de carga, pág. 32',url:'https://www.argentina.gob.ar/sites/default/files/mbp-transporte-de-cargas.pdf#page=32'},
    driving:{title:'SRT · Manual de buenas prácticas en transporte de carga, pág. 38',url:'https://www.argentina.gob.ar/sites/default/files/mbp-transporte-de-cargas.pdf#page=38'},
    cab:hse('Prevención de caídas desde vehículos','pubns/indg413.pdf'),
    height:hse('Prevención de caídas en trabajos en altura','work-at-height/step-by-step-guide.htm'),
    ladder:hse('Inspección de escaleras portátiles antes de usarlas','work-at-height/ladders/how-to-check-ladder-is-safe-before-use.htm'),
    storage:osha('Depósitos, riesgos y soluciones para almacenar materiales','warehousing/hazards-solutions'),
    hoist:hse('Planificación y organización de maniobras de izaje','work-equipment-machinery/planning-organising-lifting-operations.htm'),
    knife:hse('Seguridad con cuchillas de mano','textiles/hand-knives.htm'),
    kitchen:hse('Uso seguro de cuchillos en la cocina','catering/knives.htm'),
    edge:hse('Prevención de cortes al manipular materiales con bordes filosos','pubns/eis16.pdf#page=2'),
    guard:hse('Seguridad de máquinas y protección de partes móviles','work-equipment-machinery/introduction.htm'),
    door:{title:'Municipio de Barnet · Prevención del atrapamiento de dedos en puertas',url:'https://wwc.barnet.gov.uk/sites/default/files/assets/workingwithchildren/Informationforschools/Localcodesofpractice/Autumn2017Updates/LCoP35FingerEntrapmentSept2017V2.01.pdf#page=4'},
    moving:hse('Evaluación del esfuerzo al empujar y arrastrar cargas','msd/pushpull/overview.htm'),
    repetition:hse('Cómo reducir la frecuencia y repetición de movimientos','msd/uld/art/repetition.htm'),
    traffic:hse('Seguridad del transporte en el lugar de trabajo','workplacetransport/about.htm'),
    crossing:hse('Circulación de peatones y cruces seguros','workplacetransport/factsheets/pedestrians.htm'),
    forkCheck:{title:'SRT · Resolución 960/2015, control del autoelevador al inicio del turno, anexo, arts. 6 y 16',url:'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-960-2015-246619/texto'},
    forkTravel:osha('Autoelevadores, circulación, marcha atrás y giros','etools/powered-industrial-trucks/operating-forklift/traveling-maneuvering'),
    forkPeople:osha('Autoelevadores y seguridad de los peatones','etools/powered-industrial-trucks/workplace/pedestrian-traffic'),
    forkSpace:osha('Espacio para maniobras y pasillos despejados, norma 1910.176','laws-regs/regulations/standardnumber/1910/1910.176'),
    forkLoad:osha('Estabilidad de la carga del autoelevador','etools/powered-industrial-trucks/operating-forklift/load-handling'),
    hot:hse('Uso seguro de equipos de trabajo, temperaturas extremas, pág. 42','pubns/priced/l22.pdf#page=42'),
    electric:hse('Seguridad de equipos e instalaciones eléctricas','electricity/introduction.htm'),
    isolation:hse('Prácticas seguras para trabajos eléctricos, aislamiento de circuitos','pubns/priced/hsg85.pdf#page=24'),
    sheet:hse('Fichas de datos de seguridad de sustancias químicas','coshh/basics/datasheets.htm'),
    exposure:hse('Control de la exposición a sustancias peligrosas','coshh/basics/control.htm'),
    substitute:hse('Evaluación de alternativas para sustituir sustancias peligrosas','coshh/basics/substitution.htm'),
    eyes:osha('Protección personal de ojos y cara, capítulo 8','shms/chapter-8'),
    review:osha('Identificación de peligros y evaluación de riesgos','safety-management/hazard-Identification'),
    controls:osha('Medidas de prevención y verificación de su eficacia','safety-management/hazard-prevention')
  };

  const fold = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  window.suggestPrevention = function suggestPrevention(text,kind,props,setting) {
    const f=fold(text), p=props||{}, items=[], used={};
    function add(source,sentence) {
      if (items.length===3 || items.some(x=>x.text===sentence)) return;
      used[source]={...sources[source]};
      items.push({text:sentence,source});
    }
    const review=()=>add('review','Reconstruí la tarea con quienes la realizan para identificar en qué pasos puede haber riesgos.');
    const check=()=>add('controls','Revisá con el equipo las medidas que ya se aplican para comprobar si protegen a quienes hacen la tarea.');
    const light=()=>add('path','Revisá la iluminación de los lugares de paso para poder distinguir obstáculos y cambios de nivel.');
    const clear=()=>add('path','Mantené los pasillos libres de materiales y herramientas para que todos puedan circular sin tropezar.');
    const floor=()=>add('wet','Si el piso está mojado, pedí que se cierre el paso hasta que se seque para evitar resbalones.');
    const shoe=()=>add('slip','Usá calzado de trabajo con buen agarre en ese tipo de piso para reducir el riesgo de resbalar.');
    const wire=()=>add('path', /\bmangueras?\b/.test(f)
      ? 'Acordá un recorrido para las mangueras fuera de las zonas de paso para que nadie tropiece con ellas.'
      : 'Pedí que los cables queden fuera de las zonas de paso para que nadie se enganche al caminar.');
    const freight=p.crates||p.boxes||/\b(?:traslad\w*|transport\w*|llev\w*|carg\w*) (?:una? |la |el |las |los |varios |varias )?(?:material\w*|objetos?|herramientas?|bultos?|paquetes?|cargas?|mercaderia)\b/.test(f);
    const toTruck=p.truck&&/\b(?:hacia (?:el |un )?|al |hasta (?:el |un )?)camion\b/.test(f);
    const access=p.truck&&/\b(?:sub\w*|baj\w*|descend\w*|ascend\w*|descenso|ascenso|cabina|estribo\w*)\b/.test(f);
    const ladder=/\b(?:escaleras?|escalones?|pelda[nñ]os?|escalinata\w*)\b/.test(f);
    const portable=/\b(?:portatil\w*|escalera de (?:mano|tijera|apoyo|aluminio|madera)|escalera extensible)\b/.test(f);
    const stairs=ladder&&!portable&&/\b(?:fija\w*|tramo\w*|peldanos?|escalones?|escalinata\w*|pasamanos|escalera interna|piso superior|primer piso|segundo piso)\b/.test(f);
    const machine=/\b(?:maquin\w*|rodillo\w*|cinta transportadora|prensa\w*|sierra\w*|torno\w*|engranaje\w*|amoladora\w*|guillotina\w*|cortadora\w*|motor\w*|polea\w*)\b/.test(f);
    const chemical=/\b(?:quimic\w*|acido\w*|lavandina|corrosiv\w*|caustic\w*|solvente\w*|detergente\w*|cloro|desinfectante\w*|disolvente\w*|limpiador\w*)\b/.test(f);
    const electric=/\b(?:electri\w*|electrocu\w*|cable pelado|tension|corrientazo)\b/.test(f);
    function visibility() {
      if (p.crates) add('slip','Si los cajones te tapan la vista, usá un carro adecuado para ver el camino mientras avanzás.');
      else if (p.boxes&&/\bcajas?\b/.test(f)) add('slip','Si las cajas te tapan la vista, usá un carro adecuado para ver el camino mientras avanzás.');
      else add('slip','Si la carga te impide ver el camino, pedí una ayuda mecánica adecuada para trasladarla con buena visibilidad.');
    }
    function route() {
      if (toTruck&&/\b(?:cliente|local)\b/.test(f))
        add('route','Antes de salir del local, revisá el recorrido hasta el camión para detectar obstáculos y elegir un paso despejado.');
      else if (toTruck)
        add('route','Antes de empezar el traslado, revisá el recorrido hasta el camión para detectar obstáculos y elegir un paso despejado.');
      else add('route','Antes de mover la carga, revisá el recorrido y el lugar de entrega para detectar obstáculos a tiempo.');
    }
    function cab() {
      add('cab','Antes de subir o bajar, revisá el estado de los escalones y las agarraderas para detectar apoyos inseguros.');
      add('truck','Al subir o bajar del camión, mantené tres puntos de apoyo para conservar el equilibrio en cada paso.');
      add('cab','Antes de pisar el suelo, fijate si hay pozos o desniveles para elegir dónde apoyar el pie.');
    }
    function fixedSteps() {
      add('path','Pedí que revisen los escalones y pasamanos para que cada paso tenga un apoyo firme.');
      add('path','Verificá que los bordes de los escalones se distingan bien para reconocer los cambios de nivel.');
    }
    function guards() {
      add('guard','Antes de usar la máquina, verificá que los resguardos estén en su lugar para impedir el acceso a partes móviles.');
      add('guard','Para evitar arranques inesperados, pedí que personal autorizado bloquee las fuentes de energía antes de limpiar o destrabar la máquina.');
    }
    function forklift() {
      // Respetar las negaciones resueltas por el analizador, incluso si el relato
      // menciona palabras como "retroceso" o "peatón" en otro contexto.
      const reverse=p.reverse==null ? /\b(?:retroced\w*|retroceso|reversa|marcha atras)\b/.test(f) : p.reverse;
      const target=p.forkTarget || (/\b(?:peaton\w*|atropell\w*)\b/.test(f)?'pedestrian':'generic');
      if (reverse)
        add('forkTravel','Al retroceder, mirá hacia atrás durante toda la maniobra para detectar personas u obstáculos en el recorrido.');
      switch (target) {
        case 'pedestrian':
          add('forkPeople','Cedé el paso a los peatones y esperá a que despejen la zona para mover el autoelevador.');
          add('forkPeople','Pedí barreras y cruces peatonales señalizados para separar a las personas del recorrido de los autoelevadores.');
          break;
        case 'wall':
          add('forkTravel','Al girar junto a una pared, dejá espacio para que la parte trasera del autoelevador no la golpee.');
          break;
        case 'post':
          add('forkTravel','En los giros, dejá espacio para que la parte trasera del autoelevador no golpee postes ni columnas.');
          break;
        case 'rack':
          add('storage','Pedí protectores en la base de las estanterías para reducir el daño por golpes del autoelevador.');
          break;
        case 'pallet':
          add('forkSpace','Mantené los pallets fuera de los pasillos para que el autoelevador tenga espacio de maniobra.');
          break;
        case 'truck':
          add('forkSpace','Antes de acercarte al camión, comprobá que haya espacio para maniobrar sin golpearlo con el autoelevador.');
          break;
        case 'forklift':
          add('forkTravel','Mantené distancia con otros autoelevadores y evitá sobrepasarlos en los cruces para reducir el riesgo de choque.');
          break;
      }
      if (p.forkLoad==='beer')
        add('forkLoad','Comprobá que la carga de bebidas esté estable y sujeta para evitar desplazamientos durante la maniobra.');
      else if (p.forkLoad==='boxes')
        add('forkLoad','Antes de trasladar las cajas, verificá que estén estables y sujetas para evitar que se desplacen.');
      if (reverse)
        add('forkCheck','Al iniciar el turno, comprobá que funcionen la luz y la alarma de retroceso para advertir a quienes circulan cerca.');
      add('forkTravel','En los cruces con poca visibilidad, bajá la velocidad y tocá la bocina para avisar que te acercás.');
      add('forkTravel','Adaptá la velocidad del autoelevador al espacio disponible para poder frenar a tiempo ante un obstáculo.');
      add('forkCheck','Al iniciar el turno, revisá los frenos del autoelevador para detectar fallas antes de circular.');
    }
    function electricity() {
      if (/\b(?:cables?|enchufe\w*|alargue\w*|herramienta\w*|equipo\w*|tomacorriente\w*)\b/.test(f))
        add('electric','Si ves un cable o enchufe dañado, evitá usar el equipo y avisá a mantenimiento para prevenir descargas.');
      add('electric','Pedí que un electricista calificado revise la instalación para identificar los riesgos antes de cualquier reparación.');
      add('isolation','Para evitar descargas, pedí que personal autorizado aísle el circuito y verifique la ausencia de tensión antes de intervenir.');
    }
    function chemicals() {
      const splash=/\b(?:salpic\w*|ojos?|ocular\w*|rostro|cara)\b/.test(f);
      const air=/\b(?:inhal\w*|vapores?|humo\w*|gases?|polvo\w*|aerosol\w*)\b/.test(f);
      if (chemical||!air) add('sheet','Consultá la ficha de datos de seguridad del producto para identificar sus peligros antes de manipularlo.');
      if (!splash||(!chemical&&air)) add('substitute','Evaluá con el equipo de seguridad si existe un producto o proceso menos peligroso para reducir la exposición.');
      if (air) add('exposure','Pedí que evalúen la extracción en el punto de emisión para reducir la cantidad de contaminantes que respirás.');
      else add('exposure','Pedí que evalúen un sistema cerrado de manipulación para evitar el contacto directo con la sustancia.');
      if (splash) add('eyes','Usá la protección ocular indicada según el producto y la tarea para impedir que las salpicaduras alcancen los ojos.');
    }
    const roadCollision=kind==='impact'&&/\b(?:choco|chocaron|choque)\b/.test(f)&&/\b(?:ruta\w*|chofer\w*|conductor\w*|conduci\w*|transito)\b/.test(f);
    switch (roadCollision?'vehicle':kind) {
      case 'slip': case 'trip': case 'fall':
        if (access) { cab(); break; }
        if (stairs) { fixedSteps(); if (p.wet) floor(); break; }
        if (p.cable) wire();
        if (freight) route();
        if (p.wet) floor();
        if (freight) visibility();
        if (kind==='slip') shoe();
        if (!freight && !p.cable) clear();
        if (items.length<2 || (kind==='trip'&&!freight)) light();
        break;
      case 'height':
        if (access&&!ladder) { cab(); break; }
        if (stairs) { fixedSteps(); if (p.wet) floor(); break; }
        add('height','Antes de subir, evaluá qué partes de la tarea se pueden hacer desde el suelo para evitar caídas.');
        add('height','Si necesitás trabajar en altura, priorizá una plataforma adecuada con barandas para proteger a todo el equipo.');
        if (ladder) add('ladder','Si corresponde usar una escalera portátil, revisá sus apoyos y peldaños antes de subir para detectar daños.');
        break;
      case 'impact':
        if (/\b(?:izaje|grua\w*|aparejo\w*|suspendid\w*|elevacion de cargas?)\b/.test(f)) {
          add('hoist','Planificá el recorrido de la carga con el responsable del izaje para evitar que pase sobre personas.');
          add('hoist','Restringí el acceso al área bajo la carga suspendida para que nadie quede expuesto a una caída de materiales.');
        } else if (/\b(?:estant\w*|racks?|apil\w*|estib\w*|repon\w*|reposicion|almacen\w*|pallet\w*)\b/.test(f)||p.boxes||p.crates) {
          add('storage','Ubicá los bultos más pesados en los estantes bajos para reducir el riesgo de que caigan desde altura.');
          add('storage','Limitá la altura de las pilas y asegurá su estabilidad para que los materiales no se deslicen ni caigan.');
          if (/\b(?:estant\w*|racks?)\b/.test(f)) add('storage','Si una estantería está dañada, pedí que aíslen el sector para evitar golpes por un posible derrumbe.');
        } else if (machine) guards();
        else if (/\b(?:pasillo\w*|columnas?|esquinas?|pared\w*|vigas?|puerta\w*)\b/.test(f)||setting==='office') {
          add('path','Revisá el ancho de los lugares de paso para que se pueda circular sin golpear elementos fijos.');
          if (freight) visibility(); else light();
        } else {
          add('review','Revisá con el equipo qué objetos pueden golpear a una persona para identificar las zonas de riesgo.');
          add('controls','Evaluá si una barrera puede separar a las personas del peligro para evitar golpes durante la tarea.');
        }
        break;
      case 'cut':
        if (machine) { guards(); break; }
        if (/\b(?:cuchillo\w*|cocina\w*|carniceria|alimento\w*)\b/.test(f)) {
          add('kitchen','Elegí un cuchillo adecuado para el alimento y el tipo de corte para poder controlar mejor la hoja.');
          add('kitchen','Después de usarlo, guardá el cuchillo en su soporte para que nadie toque el filo por accidente.');
        } else if (/\b(?:cuter\w*|trincheta\w*|cuchilla\w*|navaja\w*|hojas?|embalaje\w*|paquete\w*)\b/.test(f)||p.boxes) {
          add('knife','Evaluá si podés usar una herramienta de hoja retráctil para reducir el tiempo que el filo queda expuesto.');
          add('knife','Guardá la herramienta en su soporte al terminar para que nadie se corte al despejar la mesa.');
          add('knife','Depositá las hojas usadas en el recipiente para elementos cortantes para proteger a quienes retiran los residuos.');
        } else {
          add('edge','Identificá los bordes filosos antes de manipular materiales para pedir que los protejan o eliminen.');
          add('edge','Evaluá el uso de pinzas o soportes adecuados para mantener las manos alejadas de los bordes cortantes.');
        }
        break;
      case 'pinch':
        if (!machine&&/\b(?:puerta\w*|bisagra\w*|porton\w*)\b/.test(f)) {
          add('door','Pedí que revisen el mecanismo de cierre para evitar que la puerta se cierre de golpe.');
          add('door','Evaluá con mantenimiento la protección de las bisagras para evitar que los dedos queden atrapados.');
        } else if (machine) guards();
        else {
          add('review','Revisá qué piezas pueden moverse o cerrarse durante la tarea para identificar dónde podrían quedar atrapadas las manos.');
          add('controls','Evaluá con el equipo qué barreras pueden impedir el acceso a esos puntos para evitar atrapamientos.');
        }
        break;
      case 'strain':
        if (/\b(?:repet\w*|ciclos?|continuamente|reiterad\w*)\b/.test(f)) {
          add('repetition','Alterná tareas que usen distintos grupos musculares para reducir la repetición de los mismos movimientos.');
          add('repetition','Programá pausas frecuentes durante las tareas repetitivas para interrumpir los períodos largos de esfuerzo continuo.');
        } else if (/\b(?:empuj\w*|arrastr\w*|traccion\w*|tirar|tiraba|carro\w*|zorra\w*)\b/.test(f)) {
          add('moving','Pedí una evaluación del esfuerzo necesario para empujar o arrastrar la carga y detectar movimientos exigentes.');
          add('route','Revisá el recorrido y despejá los obstáculos antes del traslado para evitar maniobras bruscas con la carga.');
        } else if (freight||/\b(?:peso\w*|levant\w*|carga\w*|alza\w*|bulto\w*|mudanza\w*)\b/.test(f)) {
          add('route','Antes de levantar la carga, evaluá si necesitás ayuda mecánica o de otra persona para reducir el esfuerzo.');
          add('route','Si el levantamiento manual es seguro, mantené la carga cerca del cuerpo para reducir el esfuerzo de la espalda.');
          add('route','Si tenés que cambiar de dirección, mové los pies para evitar girar la espalda con la carga.');
        } else {
          add('review','Revisá qué movimientos exigen más fuerza o posturas incómodas para identificar dónde conviene modificar la tarea.');
          check();
        }
        break;
      case 'vehicle':
        if (p.forklift || (p.forklift==null && /\b(?:auto\s*elevador(?:es)?|monta\s*cargas?|clarke?)\b/.test(f))) {
          forklift();
          break;
        }
        if (!/\b(?:autoelevador\w*|montacargas?|zorra\w*|transpalet\w*|peaton\w*|atropell\w*|deposito\w*|planta\w*|maniobra\w*)\b/.test(f) &&
            (setting==='street'||/\b(?:ruta\w*|avenida\w*|vial|conduc\w*|chofer\w*|transito)\b/.test(f))) {
          add('driving','Al conducir, mantené una distancia prudente con el vehículo de adelante para tener tiempo de reaccionar y frenar.');
          add('driving','Si necesitás usar el celular, detenete en un lugar seguro para mantener la atención en el camino mientras manejás.');
        } else {
          add('traffic','Separá los recorridos de peatones y vehículos para evitar que se crucen en las zonas de maniobra.');
          add('crossing','Usá los cruces peatonales señalizados y protegidos para atravesar las vías de circulación de vehículos.');
          if (/\b(?:retroced\w*|retroceso|reversa|marcha atras)\b/.test(f))
            add('traffic','Revisá el circuito con el equipo para reducir las maniobras en marcha atrás y los riesgos asociados.');
        }
        break;
      case 'burn':
        if (chemical) { chemicals(); break; }
        if (electric) { electricity(); break; }
        if (/\b(?:aceite|grasa|agua|liquid\w*|hirv\w*|salpic\w*|escald\w*)\b/.test(f)) {
          add('hot','Pedí que evalúen pantallas contra salpicaduras para impedir que el líquido caliente alcance a quienes trabajan cerca.');
          add('hot','Revisá con el responsable del proceso los límites de llenado de los recipientes para prevenir derrames calientes.');
        } else {
          add('hot','Identificá las superficies calientes al alcance de las personas para pedir barreras que eviten el contacto accidental.');
          add('hot','Consultá con mantenimiento si se pueden aislar las partes calientes del equipo para reducir el riesgo de quemaduras.');
        }
        break;
      case 'electric': electricity(); break;
      case 'exposure': chemicals(); break;
      default:
        review();
        if (p.cable) wire();
        else if (p.wet) floor();
        else if (freight) route();
        check();
    }
    if (items.length<2) check();
    return {items,sources:used};
  };
})();
