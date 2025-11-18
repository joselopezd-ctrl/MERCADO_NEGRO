// Mercado Oculto — script.js (ficción)
// Versión restaurada + estética grafiti en dibujos SVG (las imágenes ahora usan elementos tipo mural/spray).
// Mantiene: venta por selección múltiple, reabastecimiento a 10 por 1000, lógica de redadas anterior (menos agresiva).

const items = [
  { id: 'i01', name: "Módulo de Comunicación Sombra", price: 220, risk: 7, desc: "Unidad compacta para comunicaciones cifradas fuera de red; aspecto comercial, origen dudoso." },
  { id: 'i02', name: "Catalizador Cerámico", price: 340, risk: 10, desc: "Pequeño componente usado en procesos industriales avanzados; altamente demandado en ciertos círculos." },
  { id: 'i03', name: "Cristal de Temperado Ónix", price: 150, risk: 5, desc: "Fragmento tratado para aplicaciones ópticas experimentales; apariencia comercial." },
  { id: 'i04', name: "Cápsulas de Estasis Sintética", price: 280, risk: 11, desc: "Pequeños contenedores con contenido estabilizado para laboratorios (ficticio)." },
  { id: 'i05', name: "Sensor Biométrico Compacto", price: 95, risk: 3, desc: "Módulo sensor para lectura biométrica en dispositivos especializados." },
  { id: 'i06', name: "Unidad de Almacenamiento Encubierta", price: 130, risk: 4, desc: "Dispositivo físico para transporte discreto de datos o muestras; diseño discreto." },
  { id: 'i07', name: "Paquete de Nanofibras", price: 360, risk: 12, desc: "Material de alto rendimiento para fabricación experimental (ficticio)." },
  { id: 'i08', name: "Aditivo de Combustión de Laboratorio", price: 210, risk: 8, desc: "Concentrado químico utilizado en motores experimentales; se comercializa en mercados especializados." },
  { id: 'i09', name: "Relé de Señal Subterránea", price: 175, risk: 6, desc: "Hardware para reenrutado temporal de comunicaciones fuera del radar; apariencia inocua." },
  { id: 'i10', name: "Contenedor Estanco (certificado)", price: 70, risk: 2, desc: "Cajas selladas para transporte sensible; útiles para clientes que exigen discreción." },
  { id: 'i11', name: "Microcristales de Alta Conductividad", price: 400, risk: 13, desc: "Cristales procesados para conductividad extrema en prototipos (ficticio)." },
  { id: 'i12', name: "Llave de Acceso Temporal", price: 260, risk: 9, desc: "Dispositivo físico que simula autorizaciones temporales para sistemas cerrados (uso ficticio)." },
  { id: 'i13', name: "Paquete de Piezas Reorientadoras", price: 140, risk: 5, desc: "Conjunto de piezas mecánicas para adaptaciones industriales o artísticas." },
  { id: 'i14', name: "Filtro de Señal Modular", price: 95, risk: 3, desc: "Módulo para filtrar o modificar señales en entornos experimentales." },
  { id: 'i15', name: "Cinta de Blindaje Flexible", price: 110, risk: 4, desc: "Material adhesivo con propiedades aislantes para uso técnico." }
];

let state = {
  balance: 500,
  reputation: 0,
  heat: 0,
  day: 0,
  inventory: {}
};
items.forEach((it, idx) => state.inventory[it.id] = 1 + (idx % 4));

// DOM
const balanceEl = document.getElementById('balance');
const repEl = document.getElementById('rep');
const heatEl = document.getElementById('heat');
const dayEl = document.getElementById('dayCount');
const itemsEl = document.getElementById('items');
const selectionPanel = document.getElementById('selectionPanel');
const logList = document.getElementById('logList');

const sellSelectedBtn = document.getElementById('sellSelectedBtn');
const selectAllBtn = document.getElementById('selectAllBtn');
const clearSelectionBtn = document.getElementById('clearSelectionBtn');

const hideBtn = document.getElementById('hideBtn');
const bribeBtn = document.getElementById('bribeBtn');
const endDayBtn = document.getElementById('endDayBtn');
const buyBtn = document.getElementById('buyBtn');
const resetBtn = document.getElementById('resetBtn');

sellSelectedBtn.addEventListener('click', onSellSelected);
selectAllBtn.addEventListener('click', () => setSelectionAll(true));
clearSelectionBtn.addEventListener('click', () => setSelectionAll(false));

hideBtn.addEventListener('click', onHide);
bribeBtn.addEventListener('click', onBribe);
endDayBtn.addEventListener('click', onEndDay);
buyBtn.addEventListener('click', onBuyMissing); // rellena a 10 y cobra 1000
resetBtn.addEventListener('click', onReset);

renderAll();
log("Versión restaurada: estética grafiti aplicada a imágenes y UI.");

// ---------------- Grafiti SVG generator ----------------

// determinístico simple
function hashStr(s){
  let h = 2166136261 >>> 0;
  for(let i=0;i<s.length;i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}
function colorFromHash(h, offset = 0){
  const r = (h >> (8*offset)) & 0xFF;
  const g = (h >> (8*((offset+1)%3))) & 0xFF;
  const b = (h >> (8*((offset+2)%3))) & 0xFF;
  const mix = (v) => Math.floor(80 + (v/255)*160);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}

// genera salpicaduras coherentes por id
function splatterSVG(hnum, count, w, h, color){
  let parts = '';
  for(let i=0;i<count;i++){
    const pseudo = (hnum ^ (i*2654435761)) >>> 0;
    const x = 20 + (pseudo % (w-60));
    const y = 10 + ((pseudo>>8) % (h-40));
    const r = 2 + ((pseudo>>16)%12);
    const op = 0.18 + ((pseudo>>24)%6)*0.03;
    parts += `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${op}" />`;
    // tiny droplets
    const drops = (pseudo>>5)%3;
    for(let d=0; d<drops; d++){
      const dx = x + ((pseudo>>((d+1)*3))%16) - 8;
      const dy = y + ((pseudo>>((d+2)*4))%16) - 8;
      parts += `<circle cx="${dx}" cy="${dy}" r="${Math.max(1, r/3)}" fill="${color}" opacity="${op*0.7}" />`;
    }
  }
  return parts;
}

function graffitiTextSVG(text, x, y, color){
  // Attempt a hand-drawn look: bold fill + light stroke
  return `<text x="${x}" y="${y}" font-family="Permanent Marker, Arial, sans-serif" font-size="16" fill="${color}" stroke="#000000" stroke-width="0.6" paint-order="stroke" opacity="0.98">${escapeHtml(text)}</text>`;
}

function drawingSvgDataUrl(it, w = 400, h = 240){
  const hnum = hashStr(it.id + '|' + it.name);
  const bg1 = colorFromHash(hnum, 0);
  const bg2 = colorFromHash(hnum ^ 0xabcdef, 1);
  const neon = colorFromHash(hnum ^ 0x123456, 2);
  const risk = Math.max(1, Math.min(12, it.risk));
  const scale = 0.6 + (Math.min(500, it.price) / 500) * 0.5;
  const shapeType = hnum % 4;
  const label = escapeHtml(it.name);
  const short = escapeHtml(it.desc).slice(0, 64);

  // center object stylized as graffiti sticker
  let center = '';
  if(shapeType === 0){
    center = `<g transform="translate(80,20)">
      <rect x="0" y="0" width="${140*scale}" height="${90*scale}" rx="${12*scale}" fill="${neon}" opacity="0.18"/>
      <rect x="8" y="8" width="${124*scale}" height="${74*scale}" rx="${8*scale}" fill="${bg1}" opacity="0.18"/>
      <g transform="translate(18,18)" fill="${neon}" opacity="0.9">
        <circle cx="40" cy="28" r="${10 + risk}" />
        <rect x="70" y="12" width="${22*scale}" height="${12*scale}" rx="3"/>
      </g>
    </g>`;
  } else if(shapeType === 1){
    center = `<g transform="translate(60,8)">
      <path d="M20 20 C80 0, 140 0, 180 36 C220 72, 180 140, 120 150 C60 160, 10 110, 20 60 Z" fill="${neon}" opacity="0.16"/>
      <g transform="translate(70,48)" fill="${bg2}" opacity="0.9">
        <circle cx="24" cy="16" r="${8 + risk/2}"/>
        <rect x="48" y="6" width="${16*scale}" height="${28*scale}" rx="4"/>
      </g>
    </g>`;
  } else if(shapeType === 2){
    center = `<g transform="translate(60,20)">
      <ellipse cx="120" cy="40" rx="${60*scale}" ry="${28*scale}" fill="${neon}" opacity="0.16"/>
      <rect x="${80}" y="45" width="${80*scale}" height="${52*scale}" rx="${20*scale}" fill="${bg1}" opacity="0.18"/>
      <g transform="translate(95,60)" fill="${neon}" opacity="0.95">
        <rect x="0" y="0" width="12" height="12" rx="2"/>
        <rect x="20" y="0" width="12" height="12" rx="2"/>
      </g>
    </g>`;
  } else {
    center = `<g transform="translate(70,18)">
      <rect x="0" y="0" width="${110*scale}" height="${92*scale}" rx="${10*scale}" fill="${neon}" opacity="0.14"/>
      <g transform="translate(84,26)" fill="${bg2}" opacity="0.95">
        <circle cx="6" cy="6" r="${4 + risk/3}"/>
        <rect x="18" y="2" width="24" height="8" rx="2"/>
      </g>
    </g>`;
  }

  // splatters and drips around
  const splat = splatterSVG(hnum, 14 + (risk%5), w, h, neon);
  const smallSplat = splatterSVG(hnum^0x55aa, 8, w, h, bg2);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs>
        <linearGradient id="g${it.id}" x1="0" x2="1">
          <stop offset="0" stop-color="${bg1}" />
          <stop offset="1" stop-color="${bg2}" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" rx="10" fill="url(#g${it.id})" />
      <g opacity="0.06" fill="${bg2}">
        <rect x="12" y="12" width="60" height="60" rx="8" transform="rotate(8 42 42)"/>
      </g>

      ${center}

      <g opacity="0.9">${splat}</g>
      <g opacity="0.6">${smallSplat}</g>

      <!-- graffiti label -->
      ${graffitiTextSVG(label, 16, 190, '#ffffff')}
      ${graffitiTextSVG(short.slice(0,30) + (short.length>30?'...':''), 16, 208, '#ffd166')}

      <!-- price tag style -->
      <g transform="translate(${w-140},${h-62})">
        <rect x="0" y="0" width="128" height="44" rx="8" fill="rgba(0,0,0,0.28)"/>
        <text x="8" y="26" font-family="Permanent Marker, Arial, sans-serif" font-size="14" fill="#ffefb3">₡ ${it.price}</text>
      </g>
    </svg>
  `;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// ---------------- Render / selection / sales (mismo comportamiento que antes) ----------------

function renderAll(){
  renderItems();
  renderSelectionPanel();
  renderStatus();
}

function renderItems(){
  itemsEl.innerHTML = '';
  items.forEach(it => {
    const stock = state.inventory[it.id] || 0;
    const price = fixedPrice(it);
    const div = document.createElement('div');
    div.className = 'item';
    const imgSrc = drawingSvgDataUrl(it);
    div.innerHTML = `
      <div style="display:flex;gap:12px;align-items:flex-start">
        <img src="${imgSrc}" alt="${escapeHtml(it.name)}" width="120" height="72" style="border-radius:6px;flex-shrink:0;object-fit:cover;"/>
        <div style="flex:1">
          <h3 style="margin:0 0 6px 0">${escapeHtml(it.name)}</h3>
          <div class="meta">${escapeHtml(it.desc)}</div>
          <div style="margin-top:6px">
            <span class="badge">Riesgo ${it.risk}</span>
            <span class="badge">Stock ${stock}</span>
            <span class="badge">Precio ${price}</span>
          </div>
          <div style="margin-top:8px">
            <small style="color:var(--muted)">Las ventas individuales desde las tarjetas han sido deshabilitadas.</small>
          </div>
        </div>
      </div>
    `;
    itemsEl.appendChild(div);
  });
}

function renderSelectionPanel(){
  selectionPanel.innerHTML = '';
  items.forEach(it => {
    const stock = state.inventory[it.id] || 0;
    const wrapper = document.createElement('div');
    wrapper.className = 'item';
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'center';
    wrapper.style.gap = '8px';
    wrapper.innerHTML = `
      <input type="checkbox" class="selCheck" id="sel_${it.id}" data-id="${it.id}" />
      <label for="sel_${it.id}" style="flex:1">
        <strong>${escapeHtml(it.name)}</strong> <span style="color:var(--muted)">(${stock} en stock)</span>
        <div class="meta" style="margin-top:4px">${escapeHtml(it.desc)}</div>
      </label>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
        <input type="number" class="selQty" min="0" value="0" style="width:72px" data-id="${it.id}" />
        <small style="color:var(--muted);font-size:0.8rem">Precio: ${fixedPrice(it)}</small>
      </div>
    `;
    selectionPanel.appendChild(wrapper);
    const qtyInput = wrapper.querySelector('.selQty');
    qtyInput.max = stock;
    qtyInput.addEventListener('input', () => {
      if(Number(qtyInput.value) > stock) qtyInput.value = stock;
      if(Number(qtyInput.value) < 0) qtyInput.value = 0;
      const cb = wrapper.querySelector('.selCheck');
      cb.checked = Number(qtyInput.value) > 0;
    });
    const cb = wrapper.querySelector('.selCheck');
    cb.addEventListener('change', () => {
      if(cb.checked && Number(qtyInput.value) === 0){
        qtyInput.value = 1;
        if(Number(qtyInput.value) > stock) qtyInput.value = stock;
      }
      if(!cb.checked) qtyInput.value = 0;
    });
  });
}

function setSelectionAll(val){
  const cbs = selectionPanel.querySelectorAll('.selCheck');
  const qts = selectionPanel.querySelectorAll('.selQty');
  cbs.forEach(cb => cb.checked = val);
  qts.forEach(q => {
    if(val){
      const id = q.dataset.id;
      const stock = state.inventory[id] || 0;
      q.value = Math.min(1, stock);
    } else {
      q.value = 0;
    }
  });
}

function fixedPrice(it){ return it.price; }

function processSale(it){
  const price = fixedPrice(it);
  let multiplier = 0.6 + Math.random()*0.8;
  if(Math.random() < 0.08 + (state.reputation * 0.01)) multiplier += 0.4;
  const offer = Math.round(price * multiplier);
  state.balance += offer;
  state.inventory[it.id] = Math.max(0, (state.inventory[it.id] || 0) - 1);
  const heatGain = Math.max(1, Math.round(it.risk * (0.3 + Math.random()*0.9)));
  state.heat += heatGain;
  state.reputation = Math.max(0, state.reputation + Math.round(Math.random() * 2));
  log(`Vendiste 1 x ${it.name} por ${offer}. Calor +${heatGain}.`);
}

function onSellSelected(){
  const rows = Array.from(selectionPanel.querySelectorAll('.item'));
  const toSell = [];
  rows.forEach(row => {
    const cb = row.querySelector('.selCheck');
    const qtyInput = row.querySelector('.selQty');
    if(!cb || !qtyInput) return;
    const id = qtyInput.dataset.id;
    const qty = Math.max(0, Math.floor(Number(qtyInput.value) || 0));
    if(cb.checked && qty > 0){
      const it = items.find(x => x.id === id);
      if(it) toSell.push({ it, qty });
    }
  });
  if(toSell.length === 0){ alert("No has seleccionado productos con cantidad a vender."); return; }

  const summary = [];
  toSell.forEach(entry => {
    const it = entry.it;
    const desired = entry.qty;
    const stock = state.inventory[it.id] || 0;
    const actual = Math.min(desired, stock);
    let soldCount = 0;
    for(let i=0;i<actual;i++){
      processSale(it); soldCount++;
    }
    summary.push({ name: it.name, requested: desired, sold: soldCount, remainingStock: state.inventory[it.id] || 0 });
    if(desired > stock){
      log(`No había suficiente stock de ${it.name}: pediste ${desired}, pero solo se vendieron ${soldCount}.`);
    }
  });

  const lines = summary.map(s => `${s.name}: pediste ${s.requested}, vendido ${s.sold}, stock restante ${s.remainingStock}`);
  alert("Resumen ventas:\n\n" + lines.join("\n"));
  log("Se vendieron los productos seleccionados. " + summary.map(s => `${s.name}(${s.sold})`).join(', '));

  renderAll();
  checkHeatConsequences();
}

// redadas - lógica anterior menos agresiva
function onHide(){
  if(state.balance < 30){ log("No tienes fondos para mejoras de escondite."); return; }
  state.balance -= 30;
  const reduction = 6 + Math.floor(Math.random()*7);
  state.heat = Math.max(0, state.heat - reduction);
  const prevRep = state.reputation;
  state.reputation = Math.max(0, state.reputation - 1);
  const repDelta = prevRep - state.reputation;
  log(`Pagaste 30 por mejoras en escondites. Calor -${reduction}, Reputación -${repDelta}.`);
  renderAll();
}
function onBribe(){
  if(state.balance < 120){ log("Sobornar cuesta 120; no tienes suficiente saldo."); return; }
  state.balance -= 120;
  const reduction = 14 + Math.floor(Math.random()*10);
  state.heat = Math.max(0, state.heat - reduction);
  log(`Sobornaste a un contacto. Calor -${reduction}.`);
  renderAll();
}

function onEndDay(){
  state.day += 1;
  items.forEach(it => {
    const availChance = Math.max(0.15, 0.6 - it.risk * 0.03);
    const add = Math.random() < availChance ? (1 + Math.floor(Math.random()*3)) : 0;
    state.inventory[it.id] = (state.inventory[it.id] || 0) + add;
    if(add > 0) log(`Recibiste ${add} unidad(es) de ${it.name} (mercado).`);
  });
  const eventRoll = Math.random();
  if(eventRoll < 0.12 + state.heat*0.01){
    handleRaid();
  } else if(eventRoll < 0.25){
    const it = items[Math.floor(Math.random()*items.length)];
    const bonus = Math.round(fixedPrice(it) * (0.6 + Math.random()*0.6));
    state.balance += bonus;
    state.reputation += 2;
    log(`Cliente premium compró algo y pagó un extra de ${bonus}. Reputación +2.`);
  } else {
    log("El día pasó sin incidentes notables.");
  }
  state.heat = Math.max(0, state.heat - 2);
  renderAll();
  checkHeatConsequences();
}

function checkHeatConsequences(){
  if(state.heat >= 40){
    if(Math.random() < 0.35) handleRaid();
  }
}

function handleRaid(){
  const escapeChance = Math.max(0.05, 0.2 + (state.reputation * 0.01) - (state.heat * 0.005));
  if(Math.random() < escapeChance){
    const lossMoney = Math.round(state.balance * (0.08 + Math.random()*0.07));
    state.balance = Math.max(0, state.balance - lossMoney);
    items.forEach(it => {
      const lost = Math.min(state.inventory[it.id] || 0, Math.floor(Math.random()*2));
      if(lost > 0){ state.inventory[it.id] -= lost; log(`Durante la redada escapaste, pero perdiste ${lost} x ${it.name}.`); }
    });
    state.heat = Math.max(0, state.heat - 10);
    log(`Hubo una redada; escapaste pagando ${lossMoney} en pérdidas y multas (ficción). Calor -10.`);
  } else {
    log("Has sido capturado en una redada. Fin del juego (ficción).");
    endGame();
  }
  renderAll();
}

// comprar faltantes -> rellenar a 10 y cobrar 1000
function onBuyMissing(){
  const COST = 1000;
  let totalNeeded = 0;
  items.forEach(it => {
    const prev = state.inventory[it.id] || 0;
    if(prev < 10) totalNeeded += (10 - prev);
  });
  if(totalNeeded === 0){ alert("Todos los productos ya tienen 10 o más unidades; no es necesario comprar faltantes."); log("Intentaste comprar faltantes, pero todos los productos ya están en 10 o más unidades."); return; }
  if(state.balance < COST){ alert(`No tienes suficiente saldo para comprar el reabastecimiento masivo. Se requieren ${COST}.`); log(`Intentaste comprar faltantes pero no tenías saldo suficiente (saldo: ${state.balance}, necesario: ${COST}).`); return; }
  state.balance -= COST;
  let addedTotal = 0;
  items.forEach(it => {
    const prev = state.inventory[it.id] || 0;
    if(prev < 10){ const added = 10 - prev; addedTotal += added; state.inventory[it.id] = 10; }
  });
  log(`Compraste reabastecimiento por ${COST}. Se añadieron ${addedTotal} unidades en total; todos los stocks ahora están en 10.`);
  alert(`Compra completada: se añadieron ${addedTotal} unidades en total. Se han cobrado ${COST}.`);
  renderAll();
}

function onReset(silent = false){
  state = { balance: 500, reputation: 0, heat: 0, day: 0, inventory: {} };
  items.forEach((it, idx) => state.inventory[it.id] = 1 + (idx % 4));
  renderAll();
  if(!silent) log("Juego reiniciado.");
}

function renderStatus(){ balanceEl.textContent = state.balance; repEl.textContent = state.reputation; heatEl.textContent = state.heat; dayEl.textContent = state.day; }

function log(text){
  const d = new Date(); const ts = d.toLocaleTimeString();
  const entry = document.createElement('div'); entry.className = 'log-entry';
  entry.textContent = `[${ts}] ${text}`;
  logList.prepend(entry);
  while(logList.children.length > 300) logList.removeChild(logList.lastChild);
}

function escapeHtml(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }