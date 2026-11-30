(function () {
  'use strict';
  var c = window.ANIVERSARIO || {};
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }
  function text(id, value) { if (typeof value === 'string' && $(id)) { $(id).textContent = value; } }
  function el(tag, className, value) { var n = document.createElement(tag); if (className) { n.className = className; } if (value) { n.textContent = value; } return n; }
  function safeFile(path) { return typeof path === 'string' && /^midia\/[a-zA-Z0-9_./-]+$/.test(path) && path.indexOf('..') === -1; }
  function safeVideo(path) { return safeFile(path) || (typeof path === 'string' && /^https:\/\/github\.com\/angelogabriel1\/angelogabriel1\.github\.io\/releases\/download\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+\.mp4$/.test(path)); }
  function photo(path, alt) {
    var img = el('img'); img.src = path; img.alt = alt || ''; img.loading = 'lazy'; img.decoding = 'async';
    img.onerror = function () { var f = el('p', 'missing', 'Essa foto ainda não chegou. ♡'); if (img.parentNode) { img.parentNode.replaceChild(f, img); } };
    return img;
  }

  /* ---------- Textos ---------- */
  if (c.nome) {
    text('greeting', 'Ei, ' + c.nome + '.');
    text('opening-name', 'Pra ' + c.nome);
    document.title = 'Feliz aniversário, ' + c.nome + ' ♡';
  }
  text('opening-title', c.envelope);
  text('intro', c.introducao); text('cover-caption', c.legendaCapa);
  text('signature', c.assinatura); text('closing', c.encerramento);
  text('plans-note', c.notaPlanos); text('comfort-title', c.tituloCarinho);
  if (!c.notaPlanos) { $('plans-note').hidden = true; }

  if (safeFile(c.fotoCapa)) { var cover = $('cover-image'); cover.innerHTML = ''; var ci = photo(c.fotoCapa, 'Uma lembrança especial'); ci.loading = 'eager'; cover.appendChild(ci); }

  if (c.carta && c.carta.length) { var letter = $('letter-text'); letter.innerHTML = ''; c.carta.forEach(function (p) { letter.appendChild(el('p', '', p)); }); }

  /* ---------- Fotos + lightbox ---------- */
  var lightbox = $('lightbox'), lbImg = $('lightbox-img'), lbCap = $('lightbox-caption');
  function openLightbox(src, alt, caption) {
    lbImg.src = src; lbImg.alt = alt || ''; lbCap.textContent = caption || '';
    if (lightbox.showModal) { lightbox.showModal(); } else { lightbox.setAttribute('open', ''); }
  }
  function closeLightbox() { if (lightbox.close) { lightbox.close(); } else { lightbox.removeAttribute('open'); } }
  $('lightbox-close').onclick = closeLightbox;
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox) { closeLightbox(); } });

  var photos = $('photos');
  (c.fotos || []).forEach(function (item) {
    if (!safeFile(item.arquivo)) { return; }
    var fig = el('figure', 'photo reveal'); fig.tabIndex = 0; fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', 'Ampliar foto: ' + (item.legenda || ''));
    fig.appendChild(photo(item.arquivo, item.alt || item.legenda));
    fig.appendChild(el('figcaption', '', item.legenda));
    function open() { openLightbox(item.arquivo, item.alt, item.legenda); }
    fig.onclick = open;
    fig.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
    photos.appendChild(fig);
  });
  if (!photos.children.length) { $('lembrancas').style.display = 'none'; }

  /* ---------- Desejos ---------- */
  var notes = $('notes');
  (c.desejos || []).forEach(function (d, i) {
    var n = el('div', 'note reveal');
    n.appendChild(el('span', 'note-number', (i < 9 ? '0' : '') + (i + 1)));
    n.appendChild(el('p', '', d));
    notes.appendChild(n);
  });

  /* ---------- Planos (com checklist salvo no aparelho) ---------- */
  var planList = $('plans'), plans = c.planos || [];
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('aniversario-planos') || '{}') || {}; } catch (e) { saved = {}; }
  plans.forEach(function (p, i) {
    var li = el('li'), label = el('label'), box = el('input');
    box.type = 'checkbox'; box.checked = !!saved[i];
    box.onchange = function () {
      saved[i] = box.checked;
      try { localStorage.setItem('aniversario-planos', JSON.stringify(saved)); } catch (e) {}
      if (box.checked) { var r = box.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top, 40); }
    };
    label.appendChild(box); label.appendChild(el('span', '', p)); li.appendChild(label); planList.appendChild(li);
  });
  if (!plans.length) { $('planos').style.display = 'none'; }

  /* ---------- Bolo ---------- */
  var candles = $('candles'), total = Math.max(1, Math.min(9, c.velas || 5)), out = 0;
  for (var k = 0; k < total; k++) {
    (function () {
      var cd = el('button', 'candle'); cd.type = 'button'; cd.setAttribute('aria-label', 'Apagar vela');
      cd.appendChild(el('span', 'flame'));
      cd.onclick = function () {
        if (cd.classList.contains('is-out')) { return; }
        cd.classList.add('is-out'); cd.setAttribute('aria-label', 'Vela apagada'); out++;
        if (out === total) {
          text('cake-message', c.mensagemVelas || 'Pedido feito! ✨');
          var r = $('cake').getBoundingClientRect(); confetti(r.left + r.width / 2, r.top, 160);
        }
      };
      candles.appendChild(cd);
    }());
  }

  /* ---------- Carinho ---------- */
  var comfortText = $('comfort-text');
  (c.mensagemCarinho || []).forEach(function (m) { comfortText.appendChild(el('p', '', m)); });
  var cb = $('comfort-button'), cm = $('comfort-message');
  cb.onclick = function () {
    var opening = cb.getAttribute('aria-expanded') !== 'true';
    cb.setAttribute('aria-expanded', opening ? 'true' : 'false');
    cm.hidden = !opening;
    cb.textContent = opening ? 'Guardar o recadinho ♡' : 'Abre quando precisar de um carinho ♡';
    if (opening) { cm.focus(); var r = cb.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top, 50, ['♥']); }
  };

  /* ---------- Vídeo ---------- */
  var container = $('videos');
  var modal = el('div', 'video-modal'); modal.hidden = true;
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'player-title');
  var panel = el('div', 'video-panel');
  var close = el('button', 'video-close', 'Fechar ×'); close.type = 'button';
  var title = el('h3', '', 'Um recadinho pra você'); title.id = 'player-title';
  var player = el('video'); player.controls = true; player.preload = 'none'; player.setAttribute('playsinline', '');
  var error = el('p', 'player-error', 'Não deu pra carregar o vídeo. Tenta abrir pelo link abaixo.'); error.hidden = true;
  var direct = el('a', 'video-link', 'Abrir o vídeo em outra aba'); direct.target = '_blank'; direct.rel = 'noopener';
  [close, el('span', 'player-heart', '♥'), title, player, error, direct].forEach(function (n) { panel.appendChild(n); });
  modal.appendChild(panel); document.body.appendChild(modal);
  var opener = null;
  var musicWasOn = false;
  function closePlayer() { player.pause(); if (musicWasOn) { playMusic(); musicWasOn = false; } modal.hidden = true; document.body.style.overflow = ''; if (opener) { opener.focus(); } }
  close.onclick = closePlayer;
  modal.onclick = function (e) { if (e.target === modal) { closePlayer(); } };
  player.onerror = function () { error.hidden = false; };
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) { return; }
    if (e.key === 'Escape') { closePlayer(); }
    if (e.key === 'Tab') {
      if (e.shiftKey && document.activeElement === close) { e.preventDefault(); direct.focus(); }
      else if (!e.shiftKey && document.activeElement === direct) { e.preventDefault(); close.focus(); }
    }
  });
  (c.videos || []).forEach(function (item) {
    if (!safeVideo(item.arquivo)) { return; }
    var art = el('article', 'video-invitation');
    var btn = el('button', 'video-open'); btn.type = 'button'; btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-label', 'Abrir meu recadinho em vídeo');
    btn.appendChild(el('span', 'video-speech', 'CLICA NESSE BOTÃO'));
    var wrap = el('span', 'sticker-wrap');
    var sticker = photo('midia/apontando-play.webp', ''); sticker.className = 'video-sticker'; sticker.loading = 'eager'; wrap.appendChild(sticker);
    var label = el('span', 'video-open-label'); var icon = el('span', 'video-play-icon', '▶'); icon.setAttribute('aria-hidden', 'true');
    label.appendChild(icon); label.appendChild(el('span', '', 'Ver meu recadinho ♡')); wrap.appendChild(label); btn.appendChild(wrap);
    art.appendChild(btn); art.appendChild(el('p', 'video-hint', 'Pode dar play. A vergonha eu passo por aqui mesmo.'));
    btn.onclick = function () {
      musicWasOn = typeof audio !== 'undefined' && !audio.paused; if (musicWasOn) { pauseMusic(); }
      opener = btn; title.textContent = item.titulo || 'Um recadinho pra você'; error.hidden = true;
      if (player.getAttribute('src') !== item.arquivo) { player.src = item.arquivo; }
      direct.href = item.arquivo; modal.hidden = false; document.body.style.overflow = 'hidden'; close.focus();
      var pl = player.play(); if (pl && pl.catch) { pl.catch(function () {}); }
    };
    container.appendChild(art);
  });
  if (!container.children.length) { $('videos-section').style.display = 'none'; }

  /* ---------- Confete ---------- */
  var canvas = $('confetti'), ctx = canvas.getContext('2d'), pieces = [], running = false;
  var colors = ['#a8325f', '#e48aae', '#ffd166', '#f7c5d6', '#7e1f45', '#ffffff', '#e2a861'];
  function resize() { var d = window.devicePixelRatio || 1; canvas.width = innerWidth * d; canvas.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  resize(); window.addEventListener('resize', resize);
  function confetti(x, y, count, glyphs) {
    if (reduceMotion) { return; }
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 8;
      pieces.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: Math.random() * 6, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        c: colors[i % colors.length], life: 0, g: glyphs ? glyphs[i % glyphs.length] : null, rot: Math.random() * 6, vr: (Math.random() - .5) * .3 });
    }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    pieces = pieces.filter(function (p) { return p.life < 160 && p.y < innerHeight + 40; });
    pieces.forEach(function (p) {
      p.life++; p.vy += .25; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p.life / 160); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
      if (p.g) { ctx.font = '18px serif'; ctx.fillText(p.g, -6, 6); } else { ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      ctx.restore();
    });
    if (pieces.length) { requestAnimationFrame(tick); } else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  /* ---------- Música ---------- */
  var audio = $('music'), musicBtn = $('music-toggle'), musicLabel = $('music-label');
  var hasMusic = safeFile(c.musica);
  function setMusicState(on) { musicBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); musicLabel.textContent = on ? 'pausar música' : 'tocar música'; }
  function playMusic() { if (!hasMusic) { return; } audio.volume = 0.55; var pr = audio.play(); if (pr && pr.then) { pr.then(function () { setMusicState(true); }).catch(function () { setMusicState(false); }); } else { setMusicState(true); } }
  function pauseMusic() { audio.pause(); setMusicState(false); }
  if (hasMusic) {
    audio.src = c.musica; musicBtn.hidden = false;
    musicBtn.onclick = function () { if (audio.paused) { playMusic(); } else { pauseMusic(); } };
    audio.onerror = function () { musicBtn.hidden = true; };
  }

  /* ---------- Contador de amizade ---------- */
  var meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  if (/^\d{4}-\d{2}-\d{2}$/.test(c.conhecemosEm || '')) {
    var parts = c.conhecemosEm.split('-');
    var since = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    text('counter-since', (+parts[2] === 1 ? '1º' : +parts[2]) + ' de ' + meses[+parts[1] - 1] + ' de ' + parts[0]);
    var tickCounter = function () {
      var diff = Math.max(0, Date.now() - since.getTime());
      var s = Math.floor(diff / 1000);
      $('c-days').textContent = Math.floor(s / 86400).toLocaleString('pt-BR');
      $('c-hours').textContent = String(Math.floor(s % 86400 / 3600)).padStart(2, '0');
      $('c-mins').textContent = String(Math.floor(s % 3600 / 60)).padStart(2, '0');
      $('c-secs').textContent = String(s % 60).padStart(2, '0');
    };
    tickCounter(); setInterval(tickCounter, 1000);
  } else { $('contador').style.display = 'none'; }

  /* ---------- Raspadinha ---------- */
  var scratch = $('scratch'), sc = $('scratch-canvas'), sctx = sc.getContext('2d');
  var rasp = c.raspadinha || {};
  text('scratch-prize', rasp.premio || 'Surpresa!'); text('scratch-detail', rasp.detalhe || '');
  var scratchDone = false, drawing = false, last = null, moves = 0;
  try { scratchDone = localStorage.getItem('aniversario-raspadinha') === '1'; } catch (e) {}
  function paintCover() {
    var r = scratch.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    if (!r.width) { return; }
    sc.width = r.width * d; sc.height = r.height * d; sctx.setTransform(d, 0, 0, d, 0, 0);
    sctx.globalCompositeOperation = 'source-over';
    var g = sctx.createLinearGradient(0, 0, r.width, r.height);
    g.addColorStop(0, '#d9c3cc'); g.addColorStop(.35, '#f6e9ee'); g.addColorStop(.55, '#c9aab7'); g.addColorStop(1, '#ead7df');
    sctx.fillStyle = g; sctx.fillRect(0, 0, r.width, r.height);
    for (var i = 0; i < 90; i++) { sctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * .5) + ')'; sctx.beginPath(); sctx.arc(Math.random() * r.width, Math.random() * r.height, Math.random() * 2.2, 0, 7); sctx.fill(); }
    sctx.fillStyle = '#7e1f45'; sctx.textAlign = 'center'; sctx.textBaseline = 'middle';
    sctx.font = '700 ' + Math.round(r.width / 13) + 'px "DM Sans", Arial, sans-serif';
    sctx.fillText('RASPE AQUI ✨', r.width / 2, r.height / 2 - 10);
    sctx.font = '500 ' + Math.round(r.width / 30) + 'px "DM Sans", Arial, sans-serif'; sctx.fillStyle = '#86606f';
    sctx.fillText('tem um prêmio escondido', r.width / 2, r.height / 2 + r.width / 16);
    sctx.globalCompositeOperation = 'destination-out'; sctx.lineCap = 'round'; sctx.lineJoin = 'round'; sctx.lineWidth = Math.max(34, r.width / 11);
  }
  function finishScratch(celebrate) {
    if (scratch.classList.contains('is-done')) { return; }
    scratch.classList.add('is-done'); $('scratch-reveal').hidden = true;
    try { localStorage.setItem('aniversario-raspadinha', '1'); } catch (e) {}
    if (celebrate) { var r = scratch.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2, 140); }
  }
  function pos(e) { var r = sc.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function cleared() {
    var w = sc.width, h = sc.height, data = sctx.getImageData(0, 0, w, h).data, step = 24, total = 0, clear = 0;
    for (var y = 0; y < h; y += step) { for (var x = 0; x < w; x += step) { total++; if (data[(y * w + x) * 4 + 3] < 40) { clear++; } } }
    return clear / total;
  }
  sc.addEventListener('pointerdown', function (e) { drawing = true; last = pos(e); sc.setPointerCapture(e.pointerId); sctx.beginPath(); sctx.arc(last.x, last.y, sctx.lineWidth / 2, 0, 7); sctx.fill(); });
  sc.addEventListener('pointermove', function (e) {
    if (!drawing) { return; }
    var p = pos(e); sctx.beginPath(); sctx.moveTo(last.x, last.y); sctx.lineTo(p.x, p.y); sctx.stroke(); last = p;
    if (++moves % 12 === 0 && cleared() > 0.5) { finishScratch(true); }
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { sc.addEventListener(ev, function () { drawing = false; if (cleared() > 0.5) { finishScratch(true); } }); });
  $('scratch-reveal').onclick = function () { finishScratch(true); };
  if (scratchDone) { scratch.classList.add('is-done'); $('scratch-reveal').hidden = true; } else { paintCover(); }
  var resizeTimer;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (!scratch.classList.contains('is-done')) { paintCover(); } }, 200); });
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { if (!scratch.classList.contains('is-done')) { paintCover(); } }); }

  /* ---------- Vale-presentes ---------- */
  var used = {};
  try { used = JSON.parse(localStorage.getItem('aniversario-vales') || '{}') || {}; } catch (e) { used = {}; }
  var phone = (c.whatsapp || '').replace(/\D/g, '');
  (c.vales || []).forEach(function (v, i) {
    var card = el('article', 'voucher reveal');
    var stub = el('div', 'voucher-stub', v.emoji || '🎁'); stub.setAttribute('aria-hidden', 'true');
    var body = el('div', 'voucher-body');
    body.appendChild(el('h3', '', v.titulo)); body.appendChild(el('p', '', v.texto));
    var btn = el('button', 'voucher-btn'); btn.type = 'button';
    var stamp = el('span', 'voucher-stamp', 'Resgatado');
    function render() {
      var u = used[i]; card.classList.toggle('is-used', !!u);
      btn.textContent = u ? 'Usado em ' + u + ' · desfazer' : 'Resgatar';
    }
    btn.onclick = function () {
      if (used[i]) { delete used[i]; }
      else {
        var d = new Date(); used[i] = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
        var r = btn.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top, 60);
        if (phone) { window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent('Quero resgatar meu ' + v.titulo + '! 🎁'), '_blank', 'noopener'); }
      }
      try { localStorage.setItem('aniversario-vales', JSON.stringify(used)); } catch (e) {}
      render();
    };
    render(); body.appendChild(btn); card.appendChild(stub); card.appendChild(body); card.appendChild(stamp);
    $('vouchers').appendChild(card);
  });
  if (!(c.vales || []).length) { $('vouchers').previousElementSibling.style.display = 'none'; }

  /* ---------- Mapa das viagens ---------- */
  var trips = (c.viagens || []).filter(function (t) { return typeof t.lat === 'number' && typeof t.lng === 'number'; });
  var tripList = $('trip-list'), mapEl = $('map'), map = null, tripButtons = [];
  function countdown(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) { return ''; }
    var p = dateStr.split('-'), target = new Date(+p[0], +p[1] - 1, +p[2]), now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var days = Math.round((target - today) / 86400000);
    if (days > 1) { return 'faltam ' + days + ' dias ✈️'; }
    if (days === 1) { return 'é amanhã!! ✈️'; }
    if (days === 0) { return 'é hoje!! 🎉'; }
    return 'já fomos ♡';
  }
  if (!trips.length) { $('viagens').style.display = 'none'; }
  if (trips.length && window.L) {
    map = L.map(mapEl, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false, zoomControl: true, attributionControl: true });
    var tileSources = [
      { url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', opt: { subdomains: 'abcd', maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' } },
      { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', opt: { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } },
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', opt: { maxZoom: 19, attribution: 'Tiles &copy; Esri' } }
    ];
    var tileIndex = 0, tileLayer = null;
    var useTiles = function (i) {
      if (tileLayer) { map.removeLayer(tileLayer); }
      var loaded = 0, failed = 0, src = tileSources[i];
      tileLayer = L.tileLayer(src.url, src.opt);
      tileLayer.on('tileload', function () { loaded++; });
      tileLayer.on('tileerror', function () {
        failed++;
        if (failed >= 4 && loaded === 0 && tileIndex < tileSources.length - 1) { tileIndex++; useTiles(tileIndex); }
      });
      tileLayer.addTo(map);
    };
    useTiles(0);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    var allPts = trips.map(function (t) { return [t.lat, t.lng]; });
    L.polyline(allPts, { color: '#a8325f', weight: 3, opacity: .7, dashArray: '2 10', lineCap: 'round' }).addTo(map);
    map.fitBounds(allPts, { padding: [50, 50] });
  } else if (trips.length) {
    mapEl.appendChild(el('p', 'map-fallback', 'O mapa não carregou agora, mas os destinos estão todos aqui do lado. ♡'));
  }
  function popupHtml(kind, title, note) {
    var box = document.createElement('div');
    box.appendChild(el('em', '', kind)); box.appendChild(el('b', '', title));
    if (note) { box.appendChild(el('div', '', note)); }
    return box;
  }
  trips.forEach(function (t, i) {
    var li = el('li'), btn = el('button', 'trip'); btn.type = 'button';
    btn.appendChild(el('span', 'trip-num', String(i + 1)));
    var h = el('h3', '', t.nome); if (t.estado) { h.appendChild(el('small', '', t.estado)); } btn.appendChild(h);
    btn.appendChild(el('span', 'trip-when', t.quando));
    if (t.nota) { btn.appendChild(el('p', '', t.nota)); }
    var cd = countdown(t.data); if (cd) { btn.appendChild(el('span', 'trip-countdown', cd)); }
    var places = (t.lugares || []).filter(function (p) { return typeof p.lat === 'number'; });
    if (places.length) {
      var ul = el('ul', 'trip-places');
      places.forEach(function (p) { ul.appendChild(el('li', '', (p.emoji || '📍') + ' ' + (p.tipo ? p.tipo + ': ' : '') + p.nome)); });
      btn.appendChild(ul);
    }
    li.appendChild(btn); tripList.appendChild(li); tripButtons.push(btn);
    var marker = null;
    if (map) {
      var icon = L.divIcon({ className: '', html: '<div class="pin"><span>' + (i + 1) + '</span></div>', iconSize: [44, 44], iconAnchor: [22, 44], popupAnchor: [0, -40] });
      marker = L.marker([t.lat, t.lng], { icon: icon, title: t.nome }).addTo(map).bindPopup(popupHtml(t.quando, t.nome + (t.estado ? ' · ' + t.estado : ''), t.nota));
      places.forEach(function (p) {
        var pi = L.divIcon({ className: '', html: '<div class="pin small"><span>' + (p.emoji || '📍') + '</span></div>', iconSize: [36, 36], iconAnchor: [18, 36], popupAnchor: [0, -32] });
        L.marker([p.lat, p.lng], { icon: pi, title: p.nome }).addTo(map).bindPopup(popupHtml(p.tipo || t.nome, p.nome, p.nota));
      });
    }
    btn.onclick = function () {
      tripButtons.forEach(function (b) { b.classList.remove('is-active'); }); btn.classList.add('is-active');
      if (!map) { return; }
      if (window.innerWidth < 820) { mapEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); }
      if (places.length) {
        var pts = [[t.lat, t.lng]].concat(places.map(function (p) { return [p.lat, p.lng]; }));
        map.flyToBounds(pts, { padding: [60, 60], maxZoom: 14, duration: reduceMotion ? 0 : 1.4 });
      } else { map.flyTo([t.lat, t.lng], t.zoom || 11, { duration: reduceMotion ? 0 : 1.4 }); }
      setTimeout(function () { marker && marker.openPopup(); }, reduceMotion ? 0 : 1450);
    };
  });
  if (map && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en, obs) { if (en[0].isIntersecting) { map.invalidateSize(); map.fitBounds(trips.map(function (t) { return [t.lat, t.lng]; }), { padding: [50, 50] }); obs.disconnect(); } }).observe(mapEl);
  }

  /* ---------- Cápsula do tempo ---------- */
  var cap = c.capsula || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cap.abreEm || '')) { $('capsula').style.display = 'none'; }
  else {
    var cp = cap.abreEm.split('-'), opensAt = new Date(+cp[0], +cp[1] - 1, +cp[2]);
    var capsule = $('capsule'), capLock = $('capsule-lock'), capStatus = $('capsule-status');
    var forceOpen = /[?&]abrir-capsula\b/.test(location.search);
    var dataLabel = (+cp[2] === 1 ? '1º' : +cp[2]) + ' de ' + meses[+cp[1] - 1] + ' de ' + cp[0];
    text('capsule-date', 'abre em ' + dataLabel);
    text('capsule-title', cap.titulo); text('capsule-signature', cap.assinatura);
    var capText = $('capsule-text'); (cap.mensagem || []).forEach(function (m) { capText.appendChild(el('p', '', m)); });

    var own = '';
    try { own = localStorage.getItem('aniversario-capsula-recado') || ''; } catch (e) {}
    var capInput = $('capsule-input'); capInput.value = own;
    $('capsule-save').onclick = function () {
      own = capInput.value.trim();
      try { localStorage.setItem('aniversario-capsula-recado', own); } catch (e) {}
      capStatus.textContent = own ? 'Guardado! Só volta a aparecer em ' + dataLabel + '. 🔐' : 'Recado apagado.';
      if (own) { capInput.value = ''; capInput.placeholder = 'Recado guardado na cápsula ♡ (pode escrever outro pra trocar)'; var r = this.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top, 40, ['♥']); }
    };
    if (own) { capInput.value = ''; capInput.placeholder = 'Recado guardado na cápsula ♡ (pode escrever outro pra trocar)'; }

    var openCapsule = function (celebrate) {
      if (capsule.classList.contains('is-open')) { return; }
      capsule.classList.add('is-open'); $('capsule-letter').hidden = false;
      text('capsule-intro', 'O dia chegou. Pode abrir com calma. ♡');
      capStatus.textContent = '';
      if (own) { $('capsule-own').hidden = false; text('capsule-own-text', own); }
      if (celebrate) { var r = capsule.getBoundingClientRect(); confetti(innerWidth / 2, Math.max(80, r.top), 200); $('capsule-letter').focus({ preventScroll: true }); }
    };
    var teases = ['Ainda não, curiosa! 😄', 'Nem adianta insistir… 🔒', 'Paciência, Xuxu. Vai valer a pena!', 'Tá trancada com cadeado de verdade 😌'];
    var teaseIdx = 0;
    var tickCapsule = function () {
      var diff = opensAt.getTime() - Date.now();
      if (diff <= 0 || forceOpen) { capLock.onclick = function () { openCapsule(true); }; capLock.querySelector('.capsule-icon').textContent = '🔓'; text('capsule-date', 'toque pra abrir'); $('capsule-count').style.display = 'none'; return false; }
      var s = Math.floor(diff / 1000);
      $('cap-days').textContent = Math.floor(s / 86400).toLocaleString('pt-BR');
      $('cap-hours').textContent = String(Math.floor(s % 86400 / 3600)).padStart(2, '0');
      $('cap-mins').textContent = String(Math.floor(s % 3600 / 60)).padStart(2, '0');
      $('cap-secs').textContent = String(s % 60).padStart(2, '0');
      return true;
    };
    capLock.onclick = function () {
      capLock.classList.remove('is-shaking'); void capLock.offsetWidth; capLock.classList.add('is-shaking');
      capStatus.textContent = teases[teaseIdx++ % teases.length];
    };
    if (tickCapsule()) { var capTimer = setInterval(function () { if (!tickCapsule()) { clearInterval(capTimer); } }, 1000); }
  }

  /* ---------- Abertura (envelope) ---------- */
  var opening = $('opening'), envelope = $('envelope');
  function openSurprise() {
    if (envelope.classList.contains('is-open')) { return; }
    envelope.classList.add('is-open');
    playMusic();
    setTimeout(function () {
      opening.classList.add('is-gone'); document.body.classList.remove('is-locked');
      confetti(innerWidth / 2, innerHeight * .35, 180);
      setTimeout(function () { opening.remove(); }, 1000);
    }, reduceMotion ? 0 : 1300);
  }
  envelope.onclick = openSurprise;
  envelope.focus();

  /* ---------- Corações flutuando ---------- */
  if (!reduceMotion) {
    var hearts = document.querySelector('.floating-hearts');
    for (var h = 0; h < 14; h++) {
      var i = el('i', '', Math.random() > .5 ? '♥' : '♡');
      i.style.left = (Math.random() * 100) + '%';
      i.style.fontSize = (12 + Math.random() * 18) + 'px';
      i.style.animationDuration = (14 + Math.random() * 16) + 's';
      i.style.animationDelay = (-Math.random() * 30) + 's';
      hearts.appendChild(i);
    }
  }

  /* ---------- Revelar ao rolar + barra de progresso ---------- */
  var revealables = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealables.forEach(function (r) { io.observe(r); });
  } else { revealables.forEach(function (r) { r.classList.add('is-visible'); }); }

  var bar = $('progress-bar');
  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + '%';
  }, { passive: true });
}());
