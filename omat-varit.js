/* Kestit Bingo – omat värit / custom colours
 *
 * Lisää index.html-tiedostoon juuri ennen </body>-tagia:
 *   <script src="omat-varit.js"></script>
 *
 * - "Käytä nyt" käyttää värejä vain siihen asti, kun sivu ladataan uudelleen.
 * - "Tallenna teemaksi" lisää teeman valikkoon ja muistaa sen tässä selaimessa.
 * - "Jaa kaikille" lataa teemat.json-tiedoston. Kun sen lisää projektiin index.html:n
 *   viereen, kaikki näkevät siinä olevat teemat.
 * - "Kopioi linkki" tekee linkin, jolla saman teeman saa toiselle koneelle.
 */
(function () {
  'use strict';

  var STORE = 'kestitBingoCustomThemes';
  var ACTIVE = 'kestitBingoCustomActive';
  var LOGO = 'kestit_vaaleanpunainen.png';
  var LOGO_SPLIT = 247 / 437; // the empty gap between the rainbow and the text

  // `v` = CSS variable that the colour drives
  var FIELDS = [
    { k: 'light',   v: '--accent-light',  label: 'Vaalea korostus', def: '#FFA8B6' },
    { k: 'bold',    v: '--accent-bold',   label: 'Vahva korostus',  def: '#FF008C' },
    { k: 'text',    v: '--accent-text',   label: 'Nappien teksti',  def: '#5A0036' },
    { k: 'rainbow', v: null,              label: 'Logon sateenkaari', def: '#FFA8B6' },
    { k: 'word',    v: null,              label: 'Logon KESTIT-teksti', def: '#FFA8B6' },
    { k: 'bg',      v: '--kv-bg',         label: 'Tausta',          def: '#F2F2F2' },
    { k: 'circle',  v: '--kv-circle',     label: 'Iso ympyrä',      def: '#333333' },
    { k: 'head',    v: '--kv-head',       label: 'Otsikoiden teksti', def: '#FFFFFF' }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  var logo = $('logo');
  var grid = $('themeGrid');
  if (!logo || !grid || typeof window.applyTheme !== 'function') return;

  /* ---------- helpers ---------- */

  function normHex(s) {
    s = String(s == null ? '' : s).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, '$&$&');
    return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toUpperCase() : null;
  }

  // Returns a clean theme, or null if any colour is invalid
  function clean(t) {
    if (!t || !t.c) return null;
    var c = {};
    for (var i = 0; i < FIELDS.length; i++) {
      var h = normHex(t.c[FIELDS[i].k]);
      if (!h) return null;
      c[FIELDS[i].k] = h;
    }
    return { name: String(t.name || 'Oma teema').slice(0, 24), c: c };
  }

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function write(key, val) {
    try {
      if (val === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) { return false; }
  }

  var raw = read(STORE);
  var themes = (Array.isArray(raw) ? raw : []).map(clean).filter(Boolean);
  var shared = []; // themes from teemat.json, the same for every visitor
  var current = null; // the custom theme on screen, or null for a built-in one

  function sameName(a, b) { return a.name.toLowerCase() === b.name.toLowerCase(); }

  // Shared themes first; this browser's own version wins if the name is the same
  function all() {
    return shared.filter(function (s) {
      return !themes.some(function (t) { return sameName(s, t); });
    }).concat(themes);
  }

  /* ---------- logo ---------- */

  var base = new Image();
  var baseReady = new Promise(function (ok) {
    base.onload = function () { ok(true); };
    base.onerror = function () { ok(false); };
  });
  base.src = LOGO;

  function drawLogo(c) {
    var cv = document.createElement('canvas');
    cv.width = base.naturalWidth;
    cv.height = base.naturalHeight;
    var x = cv.getContext('2d');
    var y = Math.round(cv.height * LOGO_SPLIT);
    x.drawImage(base, 0, 0);
    x.globalCompositeOperation = 'source-atop'; // paint only where the logo is
    x.fillStyle = c.rainbow;
    x.fillRect(0, 0, cv.width, y);
    x.fillStyle = c.word;
    x.fillRect(0, y, cv.width, cv.height - y);
    return cv.toDataURL();
  }

  function setLogo(img, c, stillWanted) {
    baseReady.then(function (ok) {
      if (!ok || (stillWanted && !stillWanted())) return;
      try { img.src = drawLogo(c); } catch (e) {
        img.src = LOGO; // file:// pages may not read image pixels
      }
    });
  }

  /* ---------- applying themes ---------- */

  function show(theme) {
    current = theme;
    FIELDS.forEach(function (f) {
      if (f.v) root.style.setProperty(f.v, theme.c[f.k]);
    });
    setLogo(logo, theme.c, function () { return current === theme; });
    mark();
  }

  // A built-in theme takes over: drop everything custom first
  var builtInApply = window.applyTheme;
  window.applyTheme = function () {
    current = null;
    write(ACTIVE, null);
    FIELDS.forEach(function (f) {
      if (f.v && f.v.indexOf('--kv-') === 0) root.style.removeProperty(f.v);
    });
    var r = builtInApply.apply(this, arguments);
    mark();
    return r;
  };

  /* ---------- UI ---------- */

  var css = document.createElement('style');
  css.textContent =
    'body{background:var(--kv-bg,#f2f2f2)}' +
    '#circle{background:var(--kv-circle,#333);color:var(--kv-head,#fff)}' +
    '.column-header,.round-banner-text{color:var(--kv-head,#fff)}' +
    '.kv-hide{display:none!important}' +
    '#kvSaved{margin-top:1.2vh}' +
    '#kvSaved .theme-option{position:relative}' +
    '.kv-del{position:absolute;top:.4vh;right:.4vh;width:26px;height:26px;border:0;border-radius:50%;' +
      'background:#fff;color:#444;font-size:16px;line-height:1;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.3)}' +
    '.kv-row{display:flex;align-items:center;gap:10px;padding:4px 0;font-size:max(1.6vh,13px);color:#444}' +
    '.kv-row label{flex:1}' +
    '.kv-row input[type=color]{width:40px;height:30px;padding:0;border:1px solid #ccc;border-radius:6px;background:none;cursor:pointer}' +
    '.kv-text{font:inherit;border:1px solid #aaa;border-radius:6px;padding:5px 8px;box-sizing:border-box;color:#333;background:#fff}' +
    '.kv-row .kv-text{width:100px;font-family:ui-monospace,Consolas,monospace}' +
    '.kv-text.kv-bad{border-color:#c00;background:#fff0f0}' +
    '#kvName{width:100%;margin:8px 0;font-size:max(1.6vh,13px)}' +
    '#kvMsg{min-height:1.4em;margin:8px 0 0;font-size:max(1.5vh,13px);color:#444;text-align:center}' +
    '.kv-btns{display:flex;flex-wrap:wrap;gap:8px}.kv-btns .cute-btn{flex:1 1 auto}';
  document.head.appendChild(css);

  var savedGrid = document.createElement('div');
  savedGrid.id = 'kvSaved';
  savedGrid.className = 'theme-grid';
  grid.after(savedGrid);

  var box = document.createElement('div');
  box.className = 'settings-section';
  box.innerHTML =
    '<h3>Omat värit</h3><div id="kvRows"></div>' +
    '<input id="kvName" class="kv-text" maxlength="24" placeholder="Teeman nimi" aria-label="Teeman nimi">' +
    '<div class="kv-btns">' +
      '<button type="button" class="cute-btn" id="kvUse">Käytä nyt</button>' +
      '<button type="button" class="cute-btn" id="kvSave">Tallenna teemaksi</button>' +
      '<button type="button" class="cute-btn" id="kvShare">Jaa kaikille</button>' +
      '<button type="button" class="cute-btn" id="kvLink">Kopioi linkki</button>' +
    '</div><p id="kvMsg" role="status"></p>';
  savedGrid.after(box);

  var inputs = {};
  FIELDS.forEach(function (f) {
    var row = document.createElement('div');
    row.className = 'kv-row';
    row.innerHTML = '<label for="kv-' + f.k + '">' + f.label + '</label>' +
      '<input type="color" aria-label="' + f.label + ', värivalitsin">' +
      '<input class="kv-text" id="kv-' + f.k + '" maxlength="7" spellcheck="false" autocomplete="off">';
    var pick = row.children[1], hex = row.children[2];
    pick.addEventListener('input', function () {
      hex.value = pick.value.toUpperCase();
      hex.classList.remove('kv-bad');
    });
    hex.addEventListener('input', function () {
      var h = normHex(hex.value);
      hex.classList.toggle('kv-bad', !h);
      if (h) pick.value = h.toLowerCase();
    });
    inputs[f.k] = { pick: pick, hex: hex };
    $('kvRows').appendChild(row);
  });

  function msg(t) { $('kvMsg').textContent = t; }

  function fill(theme) {
    FIELDS.forEach(function (f) {
      inputs[f.k].hex.value = theme.c[f.k];
      inputs[f.k].pick.value = theme.c[f.k].toLowerCase();
      inputs[f.k].hex.classList.remove('kv-bad');
    });
    $('kvName').value = theme.name;
  }

  function fromForm() {
    var c = {};
    FIELDS.forEach(function (f) { c[f.k] = inputs[f.k].hex.value; });
    var t = clean({ name: $('kvName').value.trim(), c: c });
    if (!t) msg('Tarkista punaisella merkityt värikoodit (esim. #FF008C).');
    return t;
  }

  function mark() {
    var list = all();
    if (current) {
      grid.querySelectorAll('.selected').forEach(function (e) { e.classList.remove('selected'); });
    }
    Array.prototype.forEach.call(savedGrid.children, function (e, i) {
      e.classList.toggle('selected', !!current && list[i] === current);
    });
  }

  function renderSaved() {
    savedGrid.textContent = '';
    savedGrid.classList.toggle('kv-hide', !all().length);
    all().forEach(function (t) {
      var card = document.createElement('div');
      card.className = 'theme-option';
      var sw = document.createElement('div');
      sw.className = 'theme-swatch';
      sw.style.background = 'linear-gradient(135deg,' + t.c.light + ',' + t.c.bold + ')';
      var img = document.createElement('img');
      img.alt = '';
      setLogo(img, t.c);
      var name = document.createElement('span');
      name.textContent = t.name;
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'kv-del';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Poista ' + t.name);
      del.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!del.dataset.sure) { // the first click asks, the second one deletes
          del.dataset.sure = '1';
          del.textContent = '?';
          msg('Poistetaanko ”' + t.name + '”? Paina uudelleen.');
          setTimeout(function () { delete del.dataset.sure; del.textContent = '×'; }, 4000);
          return;
        }
        themes = themes.filter(function (o) { return o !== t; });
        write(STORE, themes);
        if (read(ACTIVE) === t.name) write(ACTIVE, null);
        renderSaved();
        msg('Teema poistettu.');
      });
      card.append(sw, img, name);
      if (themes.indexOf(t) >= 0) card.appendChild(del); // shared ones are removed from teemat.json
      card.addEventListener('click', function () {
        show(t);
        fill(t);
        write(ACTIVE, t.name);
        msg('');
      });
      savedGrid.appendChild(card);
    });
    mark();
  }

  $('kvUse').addEventListener('click', function () {
    var t = fromForm();
    if (!t) return;
    show(t);
    msg('Käytössä, kunnes sivu ladataan uudelleen.');
  });

  $('kvSave').addEventListener('click', function () {
    var t = fromForm();
    if (!t) return;
    if (!$('kvName').value.trim()) {
      msg('Anna teemalle nimi.');
      $('kvName').focus();
      return;
    }
    var i = themes.findIndex(function (o) { return sameName(o, t); });
    if (i >= 0) themes[i] = t; else themes.push(t);
    var ok = write(STORE, themes) && write(ACTIVE, t.name);
    show(t);
    renderSaved();
    msg(!ok ? 'Selain esti tallennuksen. Teema on käytössä vain nyt.'
      : i >= 0 ? 'Teema ”' + t.name + '” päivitetty.' : 'Teema ”' + t.name + '” tallennettu tähän selaimeen. Muille se näkyy, kun painat Jaa kaikille.');
  });

  $('kvShare').addEventListener('click', function () {
    var list = all();
    if (!list.length) { msg('Tallenna ensin ainakin yksi teema.'); return; }
    var text = '[\n' + list.map(function (t) { return '  ' + JSON.stringify(t); }).join(',\n') + '\n]\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = 'teemat.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    msg('teemat.json ladattu (' + list.length + ' teemaa). Lisää se projektiin, niin kaikki näkevät teemat.');
  });

  $('kvLink').addEventListener('click', function () {
    var t = fromForm();
    if (!t) return;
    var url = location.href.split('#')[0] + '#teema=' + FIELDS.map(function (f) {
      return t.c[f.k].slice(1);
    }).join('-') + '-' + encodeURIComponent(t.name);
    var done = function () { msg('Linkki kopioitu. Avaa se toisella koneella ja paina Tallenna teemaksi.'); };
    var fail = function () { msg(url); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, fail); else fail();
  });

  /* ---------- start ---------- */

  function fromLink() {
    var m = /^#teema=(.+)$/.exec(location.hash);
    if (!m) return null;
    var p = m[1].split('-'), c = {}, name = '';
    FIELDS.forEach(function (f, i) { c[f.k] = p[i]; });
    try { name = decodeURIComponent(p.slice(FIELDS.length).join('-')); } catch (e) { /* no name */ }
    return clean({ name: name, c: c });
  }

  var defaults = { name: '', c: {} };
  FIELDS.forEach(function (f) { defaults.c[f.k] = f.def; });
  fill(defaults);
  renderSaved();

  var activeName = read(ACTIVE);
  var start = fromLink() || all().find(function (t) { return t.name === activeName; });
  if (start) { show(start); fill(start); }

  fetch('teemat.json', { cache: 'no-cache' }).then(function (r) {
    return r.ok ? r.json() : [];
  }).then(function (list) {
    shared = (Array.isArray(list) ? list : []).map(clean).filter(Boolean);
    // Once a theme is shared unchanged, the local copy is no longer needed
    var before = themes.length;
    themes = themes.filter(function (t) {
      var twin = shared.find(function (s) { return JSON.stringify(s) === JSON.stringify(t); });
      if (twin && t === current) show(twin);
      return !twin;
    });
    if (themes.length !== before) write(STORE, themes);
    renderSaved();
    var name = read(ACTIVE);
    var t = !current && name && all().find(function (o) { return o.name === name; });
    if (t) { show(t); fill(t); }
  }).catch(function () { /* no shared themes yet */ });

  // The app redraws its own theme cards whenever the menu opens
  new MutationObserver(function () { if (current) mark(); }).observe(grid, { childList: true });
})();

/* Yleisönäyttö – lähettää pelin tilan yleiso.html-ikkunaan.
 * Molempien ikkunoiden pitää olla auki samalla koneella ja samassa selaimessa. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var controls = $('leftControls'), chips = $('historyChips');
  if (!controls || !chips || !window.BroadcastChannel) return;

  var VARS = ['--accent-light', '--accent-bold', '--accent-text', '--kv-bg', '--kv-circle', '--kv-head'];
  var ch = new BroadcastChannel('kestitBingo');
  var queued = false;

  function send() {
    queued = false;
    var vars = {};
    VARS.forEach(function (v) { vars[v] = document.documentElement.style.getPropertyValue(v); });
    ch.postMessage({
      type: 'state',
      // The app keeps the last five here, newest first, even when the row is hidden
      last: Array.prototype.slice.call(chips.children, 0, 5).map(function (c) {
        return [c.querySelector('.chip-letter').textContent, c.querySelector('.chip-num').textContent];
      }),
      fi: $('roundLineFi').textContent,
      en: $('roundLineEn').textContent,
      bingo: !$('bingoOverlay').classList.contains('hidden'),
      logo: $('logo').src,
      vars: vars
    });
  }
  function queue() {
    if (!queued) { queued = true; setTimeout(send, 0); }
  }

  ch.onmessage = function (e) { if (e.data && e.data.type === 'hello') send(); };

  var watch = new MutationObserver(queue);
  watch.observe(chips, { childList: true, subtree: true, characterData: true });
  ['roundLineFi', 'roundLineEn'].forEach(function (id) {
    watch.observe($(id), { childList: true, subtree: true, characterData: true });
  });
  watch.observe($('bingoOverlay'), { attributes: true, attributeFilter: ['class'] });
  watch.observe($('logo'), { attributes: true, attributeFilter: ['src'] });
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

  controls.style.flexWrap = 'wrap';
  controls.style.justifyContent = 'center';
  controls.style.rowGap = '1vh';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cute-btn';
  btn.textContent = '📺 Yleisönäyttö';
  btn.addEventListener('click', function () {
    var w = window.open('yleiso.html', 'kestitYleiso', 'popup,width=1280,height=720');
    if (w) w.focus();
    else alert('Selain esti ikkunan. Salli ponnahdusikkunat tälle sivulle.');
  });
  controls.appendChild(btn);
  send(); // refreshes a players' window that was already open
})();
