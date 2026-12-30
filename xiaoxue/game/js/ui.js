/* UI 公共组件：舞台等比缩放、SVG 吉祥物/背景兜底、数字键盘、指针拖拽、彩带、Toast、弹窗 */
(function (root) {
  'use strict';

  var MQ = root.MQ = root.MQ || {};

  // ---------------- 舞台 16:9 等比缩放 ----------------
  function fitStage() {
    var stage = document.getElementById('stage');
    if (!stage) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var scale = Math.min(vw / 1280, vh / 720);
    stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
  }

  // ---------------- 内联 SVG 卡通角色兜底（美观 Q 版） ----------------
  function svgFox(mood) {
    var eyes = mood === 'cheer'
      ? '<path d="M74 106 Q84 92 94 106" fill="none" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/><path d="M126 106 Q136 92 146 106" fill="none" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/>'
      : (mood === 'think'
        ? '<circle cx="84" cy="100" r="10" fill="#4a3525"/><circle cx="87" cy="96" r="3.5" fill="#fff"/><circle cx="136" cy="100" r="10" fill="#4a3525"/><circle cx="139" cy="96" r="3.5" fill="#fff"/>'
        : '<circle cx="84" cy="102" r="10" fill="#4a3525"/><circle cx="80" cy="98" r="3.5" fill="#fff"/><circle cx="136" cy="102" r="10" fill="#4a3525"/><circle cx="132" cy="98" r="3.5" fill="#fff"/>');
    var mouth = mood === 'cheer'
      ? '<path d="M98 122 Q110 140 122 122 Z" fill="#ff7675" stroke="#4a3525" stroke-width="3" stroke-linejoin="round"/>'
      : (mood === 'think'
        ? '<circle cx="114" cy="126" r="5" fill="none" stroke="#4a3525" stroke-width="4"/>'
        : '<path d="M98 122 Q110 134 122 122" fill="none" stroke="#4a3525" stroke-width="4.5" stroke-linecap="round"/>');
    var sparkles = mood === 'cheer'
      ? '<text x="26" y="54" font-size="28">✨</text><text x="166" y="52" font-size="26">⭐</text>'
      : (mood === 'think' ? '<text x="168" y="48" font-size="28">💭</text>' : '');
    return '<svg viewBox="0 0 220 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">'
      + '<ellipse cx="110" cy="198" rx="54" ry="12" fill="rgba(74,53,37,0.12)"/>'
      + '<path d="M148 164 Q198 148 184 190 Q162 204 134 186 Z" fill="#ff964f" stroke="#4a3525" stroke-width="5" stroke-linejoin="round"/>'
      + '<path d="M174 166 Q192 162 184 186 Q172 192 164 182 Z" fill="#fff6e6"/>'
      + '<polygon points="48,86 64,26 100,66" fill="#ff964f" stroke="#4a3525" stroke-width="5" stroke-linejoin="round"/>'
      + '<polygon points="60,72 68,40 88,64" fill="#ffd8c2"/>'
      + '<polygon points="172,86 156,26 120,66" fill="#ff964f" stroke="#4a3525" stroke-width="5" stroke-linejoin="round"/>'
      + '<polygon points="160,72 152,40 132,64" fill="#ffd8c2"/>'
      + '<ellipse cx="110" cy="158" rx="46" ry="38" fill="#ff964f" stroke="#4a3525" stroke-width="5"/>'
      + '<ellipse cx="110" cy="166" rx="28" ry="26" fill="#fff6e6"/>'
      + '<path d="M68 140 Q110 158 152 140 L146 158 Q110 174 74 158 Z" fill="#67d5b5" stroke="#4a3525" stroke-width="4" stroke-linejoin="round"/>'
      + '<circle cx="110" cy="106" r="56" fill="#ff964f" stroke="#4a3525" stroke-width="5"/>'
      + '<path d="M58 112 Q84 112 110 128 Q136 112 162 112 Q158 156 110 156 Q62 156 58 112 Z" fill="#fff6e6"/>'
      + '<circle cx="72" cy="120" r="9" fill="#ff9ec4" opacity="0.7"/>'
      + '<circle cx="148" cy="120" r="9" fill="#ff9ec4" opacity="0.7"/>'
      + eyes
      + '<ellipse cx="110" cy="114" rx="7" ry="5" fill="#4a3525"/>'
      + mouth + sparkles + '</svg>';
  }

  function svgOwl() {
    return '<svg viewBox="0 0 220 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">'
      + '<ellipse cx="110" cy="198" rx="52" ry="11" fill="rgba(74,53,37,0.14)"/>'
      + '<ellipse cx="110" cy="126" rx="64" ry="68" fill="#b8a0ff" stroke="#4a3525" stroke-width="5"/>'
      + '<ellipse cx="110" cy="144" rx="44" ry="44" fill="#fff7ea"/>'
      + '<ellipse cx="86" cy="96" rx="22" ry="22" fill="#fff" stroke="#4a3525" stroke-width="5"/>'
      + '<ellipse cx="134" cy="96" rx="22" ry="22" fill="#fff" stroke="#4a3525" stroke-width="5"/>'
      + '<circle cx="88" cy="96" r="9" fill="#4a3525"/><circle cx="85" cy="92" r="3" fill="#fff"/>'
      + '<circle cx="132" cy="96" r="9" fill="#4a3525"/><circle cx="129" cy="92" r="3" fill="#fff"/>'
      + '<circle cx="86" cy="96" r="24" fill="none" stroke="#e6ac24" stroke-width="4"/>'
      + '<circle cx="134" cy="96" r="24" fill="none" stroke="#e6ac24" stroke-width="4"/>'
      + '<line x1="110" y1="96" x2="110" y2="96" stroke="#e6ac24" stroke-width="6"/>'
      + '<polygon points="100,112 120,112 110,128" fill="#ffb84d" stroke="#4a3525" stroke-width="4" stroke-linejoin="round"/>'
      + '<rect x="74" y="34" width="72" height="28" rx="8" fill="#5d4b96" stroke="#4a3525" stroke-width="5" transform="rotate(-8 110 48)"/>'
      + '<rect x="60" y="56" width="100" height="12" rx="6" fill="#ffd85d" stroke="#4a3525" stroke-width="4" transform="rotate(-8 110 62)"/>'
      + '</svg>';
  }

  function svgBear() {
    return '<svg viewBox="0 0 220 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">'
      + '<ellipse cx="110" cy="198" rx="54" ry="11" fill="rgba(74,53,37,0.14)"/>'
      + '<circle cx="64" cy="64" r="22" fill="#d4935d" stroke="#4a3525" stroke-width="5"/>'
      + '<circle cx="64" cy="64" r="11" fill="#f7c8a0"/>'
      + '<circle cx="156" cy="64" r="22" fill="#d4935d" stroke="#4a3525" stroke-width="5"/>'
      + '<circle cx="156" cy="64" r="11" fill="#f7c8a0"/>'
      + '<ellipse cx="110" cy="158" rx="54" ry="42" fill="#d4935d" stroke="#4a3525" stroke-width="5"/>'
      + '<rect x="76" y="138" width="68" height="54" rx="14" fill="#67d5b5" stroke="#4a3525" stroke-width="4"/>'
      + '<circle cx="110" cy="108" r="56" fill="#d4935d" stroke="#4a3525" stroke-width="5"/>'
      + '<ellipse cx="110" cy="120" rx="24" ry="18" fill="#fff0dc"/>'
      + '<circle cx="88" cy="98" r="8" fill="#4a3525"/><circle cx="85" cy="95" r="3" fill="#fff"/>'
      + '<circle cx="132" cy="98" r="8" fill="#4a3525"/><circle cx="129" cy="95" r="3" fill="#fff"/>'
      + '<circle cx="70" cy="116" r="9" fill="#ff9ec4" opacity="0.65"/>'
      + '<circle cx="150" cy="116" r="9" fill="#ff9ec4" opacity="0.65"/>'
      + '<ellipse cx="110" cy="114" rx="8" ry="6" fill="#4a3525"/>'
      + '<path d="M98 124 Q110 135 122 124" fill="none" stroke="#4a3525" stroke-width="4" stroke-linecap="round"/>'
      + '<path d="M78 52 Q110 22 142 52 Z" fill="#fff" stroke="#4a3525" stroke-width="5" stroke-linejoin="round"/>'
      + '</svg>';
  }

  function svgSquirrel() {
    return '<svg viewBox="0 0 220 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">'
      + '<ellipse cx="110" cy="198" rx="54" ry="11" fill="rgba(74,53,37,0.14)"/>'
      + '<path d="M148 158 Q206 118 190 70 Q168 48 152 84 Q166 116 138 152 Z" fill="#c98042" stroke="#4a3525" stroke-width="5" stroke-linejoin="round"/>'
      + '<ellipse cx="110" cy="158" rx="48" ry="38" fill="#d99252" stroke="#4a3525" stroke-width="5"/>'
      + '<rect x="78" y="138" width="64" height="50" rx="14" fill="#67d5b5" stroke="#4a3525" stroke-width="4"/>'
      + '<circle cx="110" cy="108" r="52" fill="#d99252" stroke="#4a3525" stroke-width="5"/>'
      + '<ellipse cx="110" cy="122" rx="30" ry="22" fill="#fff0dc"/>'
      + '<circle cx="88" cy="102" r="8" fill="#4a3525"/><circle cx="85" cy="99" r="3" fill="#fff"/>'
      + '<circle cx="132" cy="102" r="8" fill="#4a3525"/><circle cx="129" cy="99" r="3" fill="#fff"/>'
      + '<ellipse cx="110" cy="116" rx="7" ry="5" fill="#4a3525"/>'
      + '<path d="M98 126 Q110 137 122 126" fill="none" stroke="#4a3525" stroke-width="4" stroke-linecap="round"/>'
      + '<path d="M62 72 Q110 26 158 72 Z" fill="#ffd85d" stroke="#4a3525" stroke-width="5"/>'
      + '<circle cx="94" cy="64" r="12" fill="#b5e7ff" stroke="#4a3525" stroke-width="4"/>'
      + '<circle cx="126" cy="64" r="12" fill="#b5e7ff" stroke="#4a3525" stroke-width="4"/>'
      + '</svg>';
  }

  function svgDragon() {
    return '<svg viewBox="0 0 220 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">'
      + '<ellipse cx="110" cy="198" rx="54" ry="11" fill="rgba(74,53,37,0.14)"/>'
      + '<polygon points="48,136 22,110 56,102" fill="#ffe583" stroke="#4a3525" stroke-width="4" stroke-linejoin="round"/>'
      + '<polygon points="172,136 198,110 164,102" fill="#ffe583" stroke="#4a3525" stroke-width="4" stroke-linejoin="round"/>'
      + '<ellipse cx="110" cy="158" rx="50" ry="38" fill="#67d5b5" stroke="#4a3525" stroke-width="5"/>'
      + '<ellipse cx="110" cy="166" rx="30" ry="26" fill="#fff6d6"/>'
      + '<circle cx="110" cy="108" r="52" fill="#67d5b5" stroke="#4a3525" stroke-width="5"/>'
      + '<polygon points="78,66 72,38 96,58" fill="#ffd85d" stroke="#4a3525" stroke-width="4" stroke-linejoin="round"/>'
      + '<polygon points="142,66 148,38 124,58" fill="#ffd85d" stroke="#4a3525" stroke-width="4" stroke-linejoin="round"/>'
      + '<circle cx="88" cy="100" r="9" fill="#4a3525"/><circle cx="85" cy="96" r="3" fill="#fff"/>'
      + '<circle cx="132" cy="100" r="9" fill="#4a3525"/><circle cx="129" cy="96" r="3" fill="#fff"/>'
      + '<circle cx="72" cy="118" r="9" fill="#ff9ec4" opacity="0.65"/>'
      + '<circle cx="148" cy="118" r="9" fill="#ff9ec4" opacity="0.65"/>'
      + '<path d="M96 122 Q110 136 124 122" fill="none" stroke="#4a3525" stroke-width="4" stroke-linecap="round"/>'
      + '<path d="M74 62 Q110 34 146 62 Z" fill="#e9e0ff" stroke="#4a3525" stroke-width="4"/>'
      + '</svg>';
  }

  // 生成带自动 SVG 兜底的角色元素
  function createSprite(name, extraClass) {
    var wrap = document.createElement('div');
    wrap.className = 'sprite-wrap ' + (extraClass || '');
    var fileMap = {
      fox_idle: 'assets/img/fox_idle.png',
      fox_cheer: 'assets/img/fox_cheer.png',
      fox_think: 'assets/img/fox_think.png',
      boss_owl: 'assets/img/boss_owl.png',
      boss_bear: 'assets/img/boss_bear.png',
      boss_squirrel: 'assets/img/boss_squirrel.png',
      boss_dragon: 'assets/img/boss_dragon.png'
    };
    var fallback = function () {
      if (name === 'fox_cheer') return svgFox('cheer');
      if (name === 'fox_think') return svgFox('think');
      if (name === 'boss_owl') return svgOwl();
      if (name === 'boss_bear') return svgBear();
      if (name === 'boss_squirrel') return svgSquirrel();
      if (name === 'boss_dragon') return svgDragon();
      return svgFox('idle');
    };
    var src = fileMap[name];
    if (src) {
      var img = document.createElement('img');
      img.className = 'sprite-img blend';
      img.alt = name;
      img.src = src;
      img.onerror = function () { wrap.innerHTML = fallback(); };
      wrap.appendChild(img);
    } else {
      wrap.innerHTML = fallback();
    }
    return wrap;
  }

  // 带 CSS/SVG 兜底的场景背景
  function appendBg(screen, kind) {
    var map = {
      home: { file: 'assets/img/bg_home.jpg', cls: 'bg-home-fallback' },
      map: { file: 'assets/img/bg_map.jpg', cls: 'bg-map-fallback' },
      clock: { file: 'assets/img/bg_clock.jpg', cls: 'bg-clock-fallback' },
      market: { file: 'assets/img/bg_market.jpg', cls: 'bg-market-fallback' },
      workshop: { file: 'assets/img/bg_workshop.jpg', cls: 'bg-workshop-fallback' },
      castle: { file: 'assets/img/bg_castle.jpg', cls: 'bg-castle-fallback' }
    };
    var info = map[kind] || map.home;
    screen.classList.add(info.cls);
    var img = document.createElement('img');
    img.className = 'bg-img';
    img.alt = kind;
    img.src = info.file;
    img.onerror = function () {
      img.remove();
      screen.appendChild(createSvgBg(kind));
    };
    screen.appendChild(img);
    var scrim = document.createElement('div');
    scrim.className = 'bg-scrim';
    screen.appendChild(scrim);
  }

  function createSvgBg(kind) {
    var div = document.createElement('div');
    div.className = 'bg-img';
    div.style.pointerEvents = 'none';
    if (kind === 'map') {
      div.innerHTML = '<svg viewBox="0 0 1280 720" width="100%" height="100%">'
        + '<ellipse cx="420" cy="390" rx="260" ry="150" fill="#a8e8a8" stroke="#fff" stroke-width="10"/>'
        + '<ellipse cx="870" cy="395" rx="250" ry="145" fill="#ffe1a8" stroke="#fff" stroke-width="10"/>'
        + '<path d="M560 390 Q645 340 730 390" fill="none" stroke="#fff5d6" stroke-width="26" stroke-dasharray="18 14" stroke-linecap="round"/>'
        + '<circle cx="160" cy="140" r="65" fill="rgba(255,255,255,0.75)"/>'
        + '<circle cx="210" cy="150" r="52" fill="rgba(255,255,255,0.75)"/>'
        + '<circle cx="1090" cy="135" r="72" fill="rgba(255,255,255,0.78)"/>'
        + '<circle cx="1035" cy="152" r="50" fill="rgba(255,255,255,0.78)"/>'
        + '<text x="640" y="210" font-size="64" text-anchor="middle">🎈</text>'
        + '</svg>';
    } else {
      div.innerHTML = '<svg viewBox="0 0 1280 720" width="100%" height="100%">'
        + '<circle cx="180" cy="120" r="62" fill="rgba(255,255,255,0.78)"/>'
        + '<circle cx="235" cy="130" r="46" fill="rgba(255,255,255,0.78)"/>'
        + '<circle cx="1040" cy="110" r="68" fill="rgba(255,255,255,0.75)"/>'
        + '<circle cx="990" cy="128" r="44" fill="rgba(255,255,255,0.75)"/>'
        + '<ellipse cx="260" cy="700" rx="460" ry="180" fill="rgba(162,228,162,0.72)"/>'
        + '<ellipse cx="1020" cy="710" rx="480" ry="190" fill="rgba(255,222,166,0.75)"/>'
        + '</svg>';
    }
    return div;
  }

  // ---------------- 顶部导航栏 ----------------
  function createTopbar(opts) {
    var bar = document.createElement('div');
    bar.className = 'topbar';
    var left = document.createElement('div');
    left.className = 'pill-group';
    if (opts.backHash) {
      var back = document.createElement('button');
      back.className = 'btn btn-white btn-sm';
      back.textContent = opts.backLabel || '← 返回';
      back.onclick = function () {
        MQ.audio.sfxClick();
        location.hash = opts.backHash;
      };
      left.appendChild(back);
    }
    if (opts.title) {
      var t = document.createElement('div');
      t.className = 'pill';
      t.textContent = opts.title;
      left.appendChild(t);
    }
    var right = document.createElement('div');
    right.className = 'pill-group';
    var state = MQ.getState ? MQ.getState() : { coins: 0, stars: {} };
    var coin = document.createElement('div');
    coin.className = 'pill';
    coin.id = 'hud-coins';
    coin.innerHTML = '🪙 <span>' + (state.coins || 0) + '</span>';
    right.appendChild(coin);

    var vBtn = document.createElement('button');
    vBtn.className = 'pill pill-btn';
    vBtn.textContent = MQ.audio.isVoiceEnabled() ? '🔊 语音开' : '🔇 语音关';
    vBtn.onclick = function () {
      var next = !MQ.audio.isVoiceEnabled();
      MQ.audio.setVoiceEnabled(next);
      if (MQ.saveSettings) MQ.saveSettings({ voice: next });
      vBtn.textContent = next ? '🔊 语音开' : '🔇 语音关';
      MQ.audio.sfxClick();
    };
    right.appendChild(vBtn);

    if (opts.onRead) {
      var rBtn = document.createElement('button');
      rBtn.className = 'btn btn-sky btn-sm';
      rBtn.textContent = '🔈 读题';
      rBtn.onclick = function () { MQ.audio.sfxClick(); opts.onRead(); };
      right.appendChild(rBtn);
    }

    bar.appendChild(left);
    bar.appendChild(right);
    return bar;
  }

  // ---------------- 屏幕数字键盘 ----------------
  function createKeypad(opts) {
    var allowDot = !!opts.allowDot;
    var val = '';
    var pad = document.createElement('div');
    pad.className = 'keypad' + (opts.compact ? ' compact' : '');
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', allowDot ? '.' : 'C', '0', '←'];
    function sync() {
      if (opts.displayEl) opts.displayEl.textContent = val === '' ? '?' : val;
      if (opts.onChange) opts.onChange(val);
    }
    keys.forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'kp-btn' + (k === '←' || k === 'C' ? ' kp-del' : '');
      b.textContent = k;
      b.onclick = function () {
        MQ.audio.sfxClick();
        if (k === '←') val = val.slice(0, -1);
        else if (k === 'C') val = '';
        else if (k === '.') {
          if (val.indexOf('.') >= 0) return;
          val = val === '' ? '0.' : val + '.';
        } else {
          if (val.length >= (opts.maxLen || 7)) return;
          val += k;
        }
        sync();
      };
      pad.appendChild(b);
    });
    if (!opts.hideOk) {
      var ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'kp-btn kp-ok';
      ok.textContent = opts.okLabel || '确定提交 ✓';
      ok.onclick = function () {
        MQ.audio.sfxClick();
        if (opts.onSubmit) opts.onSubmit(val);
      };
      pad.appendChild(ok);
    }
    pad.getValue = function () { return val; };
    pad.setValue = function (v) { val = String(v || ''); sync(); };
    return pad;
  }

  // ---------------- Pointer Events 拖拽（兼容平板触屏与鼠标） ----------------
  function makeDraggable(el, dropTargets, onDrop, onTap) {
    var startX = 0, startY = 0, origRect = null, clone = null, moved = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      startX = e.clientX;
      startY = e.clientY;
      origRect = el.getBoundingClientRect();
      moved = false;
    });
    el.addEventListener('pointermove', function (e) {
      if (!origRect) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 12) {
        moved = true;
        clone = el.cloneNode(true);
        clone.classList.add('dragging');
        clone.style.position = 'fixed';
        clone.style.left = origRect.left + 'px';
        clone.style.top = origRect.top + 'px';
        clone.style.width = origRect.width + 'px';
        clone.style.margin = '0';
        clone.style.zIndex = '9999';
        document.body.appendChild(clone);
        el.style.opacity = '0.3';
      }
      if (clone) {
        clone.style.left = (origRect.left + dx) + 'px';
        clone.style.top = (origRect.top + dy) + 'px';
        dropTargets.forEach(function (t) {
          var r = t.getBoundingClientRect();
          var hit = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          t.classList.toggle('over', hit);
        });
      }
    });
    function finish(e) {
      if (!origRect) return;
      var targetHit = null;
      if (moved) {
        dropTargets.forEach(function (t) {
          var r = t.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
            targetHit = t;
          }
          t.classList.remove('over');
        });
        if (clone) { clone.remove(); clone = null; }
        el.style.opacity = '';
        if (targetHit && onDrop) onDrop(el, targetHit);
      } else if (onTap) {
        onTap(el);
      }
      origRect = null;
      moved = false;
    }
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
  }

  // ---------------- 彩带 / Toast / 弹窗 ----------------
  function confetti() {
    var layer = document.getElementById('confetti-layer');
    if (!layer) return;
    var colors = ['#ff9f7f', '#ffd85d', '#67d5b5', '#7cc6fe', '#ff9ec4', '#b8a0ff'];
    for (var i = 0; i < 42; i++) {
      var p = document.createElement('div');
      p.className = 'confetti-piece';
      p.style.left = (Math.random() * 100) + '%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.4) + 's';
      p.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
      layer.appendChild(p);
      setTimeout(function (node) { node.remove(); }, 2200, p);
    }
  }

  var toastTimer = null;
  function toast(msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, ms || 2200);
  }

  function showModal(html, onBind) {
    var layer = document.getElementById('modal-layer');
    layer.innerHTML = '<div class="modal-card">' + html + '</div>';
    layer.classList.remove('hidden');
    if (onBind) onBind(layer);
  }

  function hideModal() {
    var layer = document.getElementById('modal-layer');
    layer.classList.add('hidden');
    layer.innerHTML = '';
  }

  function starsText(n) {
    var out = '';
    for (var i = 1; i <= 3; i++) {
      out += '<span class="' + (i <= n ? '' : 'off') + '">★</span>';
    }
    return out;
  }

  // ---------------- 统一关卡壳（供钟楼、集市、冲刺共用） ----------------
  function renderMascotBar(screen, mood, text) {
    var old = screen.querySelector('.mascot-bar');
    if (old) old.remove();
    var bar = document.createElement('div');
    bar.className = 'mascot-bar';
    var av = createSprite(mood === 'cheer' ? 'fox_cheer' : (mood === 'think' ? 'fox_think' : 'fox_idle'), 'avatar circle-card');
    av.onclick = function () { MQ.audio.sfxClick(); MQ.audio.speak(text); };
    var bub = document.createElement('div');
    bub.className = 'mascot-bubble';
    bub.textContent = text;
    bar.appendChild(av);
    bar.appendChild(bub);
    screen.appendChild(bar);
  }

  function updateHudCoins() {
    var el = document.querySelector('#hud-coins span');
    if (el && MQ.getState) el.textContent = MQ.getState().coins || 0;
  }

  MQ.ui = {
    fitStage: fitStage,
    createSprite: createSprite,
    appendBg: appendBg,
    createTopbar: createTopbar,
    createKeypad: createKeypad,
    makeDraggable: makeDraggable,
    confetti: confetti,
    toast: toast,
    showModal: showModal,
    hideModal: hideModal,
    starsText: starsText,
    renderMascotBar: renderMascotBar,
    updateHudCoins: updateHudCoins
  };
})(window);
