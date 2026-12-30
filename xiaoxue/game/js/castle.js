/* 图形城堡特殊题型（角的识别+三角板工具、图形实验室、数图形、多角度观察、正字统计表、城堡竣工Boss） */
(function (root) {
  'use strict';

  var MQ = root.MQ = root.MQ || {};
  var UI = MQ.ui;

  function renderCastleSpecial(body, q, ctx) {
    if (q.mode === 'angle-judge') {
      renderAngleJudge(body, q, ctx);
    } else if (q.mode === 'shape-lab') {
      renderShapeLab(body, q, ctx);
    } else if (q.mode === 'count-shapes') {
      renderCountShapes(body, q, ctx);
    } else if (q.mode === 'observe-3d') {
      renderObserve3D(body, q, ctx);
    } else if (q.mode === 'tally-chart') {
      renderTallyChart(body, q, ctx);
    } else if (q.mode === 'castle-boss') {
      renderCastleBoss(body, q, ctx);
    } else {
      return false;
    }
    return true;
  }

  // ---------------- 公共 SVG 工具 ----------------
  function drawAngleSvg(deg, rot, showRuler) {
    var cx = 130, cy = 128, r = 82;
    var rad = deg * Math.PI / 180;
    var x1 = r, y1 = 0;
    var x2 = Math.cos(-rad) * r, y2 = Math.sin(-rad) * r;
    var arcR = 26;
    var ax2 = Math.cos(-rad) * arcR, ay2 = Math.sin(-rad) * arcR;
    var isRight = Math.abs(deg - 90) < 0.5;
    var mark = isRight
      ? '<polyline points="18,0 18,-18 0,-18" fill="none" stroke="#ff7675" stroke-width="3"/>'
      : '<path d="M ' + arcR + ' 0 A ' + arcR + ' ' + arcR + ' 0 0 0 ' + ax2.toFixed(1) + ' ' + ay2.toFixed(1) + '" fill="none" stroke="#ff9f43" stroke-width="3.5"/>';
    var ruler = showRuler
      ? '<g opacity="0.58"><polygon points="0,0 76,0 0,-76" fill="#ffd85d" stroke="#d99300" stroke-width="2.5"/>'
        + '<polyline points="12,0 12,-12 0,-12" fill="none" stroke="#b85600" stroke-width="2"/></g>'
      : '';
    return '<svg viewBox="0 0 260 250" width="240" height="230" class="castle-svg">'
      + '<rect x="6" y="6" width="248" height="238" rx="22" fill="#fffdf7" stroke="#e2cfad" stroke-width="3"/>'
      + '<g transform="translate(' + cx + ',' + cy + ') rotate(' + (rot || 0) + ')">'
      + ruler
      + '<line x1="0" y1="0" x2="' + x1 + '" y2="' + y1 + '" stroke="#4a3525" stroke-width="5" stroke-linecap="round"/>'
      + '<line x1="0" y1="0" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#4a3525" stroke-width="5" stroke-linecap="round"/>'
      + mark
      + '<circle cx="0" cy="0" r="6" fill="#8c6fe6" stroke="#fff" stroke-width="2"/>'
      + '</g></svg>';
  }

  function drawNonAngleSvg(kind) {
    var inner = '';
    if (kind === 'valid') {
      inner = '<line x1="65" y1="165" x2="205" y2="165" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/>'
        + '<line x1="65" y1="165" x2="170" y2="62" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/>'
        + '<circle cx="65" cy="165" r="7" fill="#8c6fe6"/>';
    } else if (kind === 'curved') {
      inner = '<line x1="65" y1="165" x2="205" y2="165" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/>'
        + '<path d="M65 165 Q95 75 180 72" fill="none" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/>'
        + '<circle cx="65" cy="165" r="7" fill="#8c6fe6"/>';
    } else if (kind === 'gap') {
      inner = '<line x1="82" y1="165" x2="205" y2="165" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/>'
        + '<line x1="62" y1="138" x2="155" y2="60" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/>';
    } else {
      inner = '<line x1="45" y1="125" x2="215" y2="125" stroke="#4a3525" stroke-width="6" stroke-linecap="round"/>';
    }
    return '<svg viewBox="0 0 260 250" width="240" height="230" class="castle-svg">'
      + '<rect x="6" y="6" width="248" height="238" rx="22" fill="#fffdf7" stroke="#e2cfad" stroke-width="3"/>'
      + inner + '</svg>';
  }

  function drawClockAngleSvg(hour) {
    var cx = 130, cy = 125, r = 92;
    var ticks = '';
    for (var i = 1; i <= 12; i++) {
      var a = (i * 30 - 90) * Math.PI / 180;
      var tx = cx + Math.cos(a) * (r - 18);
      var ty = cy + Math.sin(a) * (r - 18) + 6;
      ticks += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" font-size="16" font-weight="900" fill="#4a3525" text-anchor="middle">' + i + '</text>';
    }
    var ha = (hour * 30 - 90) * Math.PI / 180;
    var hx = cx + Math.cos(ha) * 52;
    var hy = cy + Math.sin(ha) * 52;
    return '<svg viewBox="0 0 260 250" width="240" height="230" class="castle-svg">'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fffdf7" stroke="#b8a0ff" stroke-width="8"/>'
      + ticks
      + '<line x1="' + cx + '" y1="' + cy + '" x2="' + cx + '" y2="' + (cy - 68) + '" stroke="#439ce0" stroke-width="5" stroke-linecap="round"/>'
      + '<line x1="' + cx + '" y1="' + cy + '" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '" stroke="#eb7350" stroke-width="7" stroke-linecap="round"/>'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="#4a3525"/>'
      + '</svg>';
  }

  function drawCountRightFig(figId) {
    var inner = '';
    if (figId === 'rect') {
      inner = '<rect x="50" y="65" width="160" height="110" fill="#d9f0ff" stroke="#439ce0" stroke-width="5"/>';
    } else if (figId === 'right-trap') {
      inner = '<polygon points="60,65 145,65 205,175 60,175" fill="#ffe7f2" stroke="#e86b9d" stroke-width="5"/>';
    } else if (figId === 'right-tri') {
      inner = '<polygon points="65,65 65,175 195,175" fill="#d8fae6" stroke="#3ab390" stroke-width="5"/>';
    } else {
      inner = '<polygon points="60,55 125,55 125,120 200,120 200,185 60,185" fill="#fff0cc" stroke="#e6ac24" stroke-width="5" stroke-linejoin="round"/>';
    }
    return '<svg viewBox="0 0 260 250" width="240" height="230" class="castle-svg">'
      + '<rect x="6" y="6" width="248" height="238" rx="22" fill="#fffdf7" stroke="#e2cfad" stroke-width="3"/>'
      + inner + '</svg>';
  }

  // 1. 角的识别站
  function renderAngleJudge(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'castle-split';

    var figWrap = document.createElement('div');
    figWrap.className = 'castle-fig-box';
    var showRuler = false;

    function updateFig() {
      if (q.subType === 'is-angle') figWrap.innerHTML = drawNonAngleSvg(q.shapeKind);
      else if (q.subType === 'angle-type') figWrap.innerHTML = drawAngleSvg(q.deg, q.rot, showRuler);
      else if (q.subType === 'clock-angle') figWrap.innerHTML = drawClockAngleSvg(q.hour);
      else figWrap.innerHTML = drawCountRightFig(q.figId);
    }
    updateFig();

    var leftCol = document.createElement('div');
    leftCol.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:10px;';
    leftCol.appendChild(figWrap);

    if (q.subType === 'angle-type') {
      var rulerBtn = document.createElement('button');
      rulerBtn.className = 'btn btn-sun btn-sm';
      rulerBtn.textContent = '📐 三角板比一比';
      rulerBtn.onclick = function () {
        MQ.audio.sfxClick();
        showRuler = !showRuler;
        rulerBtn.textContent = showRuler ? '📐 收起三角板' : '📐 三角板比一比';
        updateFig();
      };
      leftCol.appendChild(rulerBtn);
    }

    var grid = document.createElement('div');
    grid.className = 'choice-grid' + (q.choices.length === 3 ? ' cols-3' : '');
    q.choices.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'choice-btn';
      b.textContent = c;
      b.onclick = function () {
        MQ.audio.sfxClick();
        var ok = String(c) === String(q.answer);
        b.classList.add(ok ? 'correct' : 'wrong');
        ctx.submit(ok, c);
      };
      grid.appendChild(b);
    });

    wrap.appendChild(leftCol);
    wrap.appendChild(grid);
    body.appendChild(wrap);
  }

  // 2. 图形实验室
  function drawShapeLabSvg(q) {
    var inner = '';
    if (q.kind === 'sq-side') {
      inner = '<rect x="75" y="55" width="130" height="130" fill="#d9f0ff" stroke="#439ce0" stroke-width="5"/>'
        + '<text x="54" y="125" font-size="18" font-weight="900" fill="#4a3525" text-anchor="end">' + q.side + 'cm</text>'
        + '<text x="140" y="42" font-size="22" font-weight="900" fill="#e86b9d" text-anchor="middle">? cm</text>';
    } else if (q.kind === 'rect-side') {
      inner = '<rect x="55" y="70" width="170" height="100" fill="#ffe9d6" stroke="#eb7350" stroke-width="5"/>'
        + (q.askLong
          ? '<text x="140" y="196" font-size="18" font-weight="900" fill="#4a3525" text-anchor="middle">' + q.L + ' cm</text><text x="140" y="56" font-size="22" font-weight="900" fill="#e86b9d" text-anchor="middle">? cm</text>'
          : '<text x="45" y="126" font-size="18" font-weight="900" fill="#4a3525" text-anchor="end">' + q.W + 'cm</text><text x="234" y="126" font-size="22" font-weight="900" fill="#e86b9d" text-anchor="start">? cm</text>');
    } else if (q.kind === 'rect-perim') {
      inner = '<rect x="55" y="70" width="170" height="100" fill="#e2f7eb" stroke="#3ab390" stroke-width="5"/>'
        + '<text x="140" y="56" font-size="18" font-weight="900" fill="#2c8f73" text-anchor="middle">' + q.L + ' cm</text>'
        + '<text x="46" y="126" font-size="18" font-weight="900" fill="#2c8f73" text-anchor="end">' + q.W + 'cm</text>';
    } else if (q.kind === 'cut-sq') {
      var sqW = Math.round(190 * (q.W / q.L));
      if (sqW < 85) sqW = 85;
      if (sqW > 135) sqW = 135;
      inner = '<rect x="45" y="65" width="' + sqW + '" height="110" fill="#ffe7f2" stroke="#e86b9d" stroke-width="4"/>'
        + '<rect x="' + (45 + sqW) + '" y="65" width="' + (190 - sqW) + '" height="110" fill="#fff4cc" stroke="#e6ac24" stroke-width="4"/>'
        + '<line x1="' + (45 + sqW) + '" y1="54" x2="' + (45 + sqW) + '" y2="186" stroke="#c43f3f" stroke-width="3.5" stroke-dasharray="6 5"/>'
        + '<text x="140" y="45" font-size="18" font-weight="900" fill="#4a3525" text-anchor="middle">总长 ' + q.L + ' cm</text>'
        + '<text x="36" y="125" font-size="17" font-weight="900" fill="#4a3525" text-anchor="end">' + q.W + '</text>'
        + '<text x="' + (45 + sqW / 2) + '" y="126" font-size="15" font-weight="900" fill="#b02863" text-anchor="middle">最大正方形</text>'
        + '<text x="' + (45 + sqW + (190 - sqW) / 2) + '" y="126" font-size="14" font-weight="900" fill="#9c6a00" text-anchor="middle">剩</text>';
    } else if (q.kind === 'join-sq') {
      inner = '<rect x="55" y="75" width="85" height="85" fill="#d9f0ff" stroke="#439ce0" stroke-width="4"/>'
        + '<rect x="140" y="75" width="85" height="85" fill="#d9f0ff" stroke="#439ce0" stroke-width="4"/>'
        + '<line x1="140" y1="75" x2="140" y2="160" stroke="#439ce0" stroke-width="3" stroke-dasharray="5 4"/>'
        + '<text x="97" y="62" font-size="17" font-weight="900" fill="#4a3525" text-anchor="middle">' + q.side + 'cm</text>'
        + '<text x="182" y="62" font-size="17" font-weight="900" fill="#4a3525" text-anchor="middle">' + q.side + 'cm</text>'
        + '<text x="46" y="122" font-size="16" font-weight="900" fill="#4a3525" text-anchor="end">' + q.side + '</text>';
    } else {
      inner = '<rect x="75" y="55" width="130" height="130" fill="none" stroke="#8c6fe6" stroke-width="6" stroke-dasharray="10 5"/>'
        + '<text x="140" y="125" font-size="18" font-weight="900" fill="#5b3ec2" text-anchor="middle">铁丝共 ' + q.wire + 'cm</text>'
        + '<text x="140" y="42" font-size="20" font-weight="900" fill="#e86b9d" text-anchor="middle">每边 ? cm</text>';
    }
    return '<svg viewBox="0 0 280 230" width="270" height="220" class="castle-svg">'
      + '<rect x="6" y="6" width="268" height="218" rx="22" fill="#fffdf7" stroke="#e2cfad" stroke-width="3"/>'
      + inner + '</svg>';
  }

  function renderShapeLab(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'castle-split';
    var fig = document.createElement('div');
    fig.innerHTML = drawShapeLabSvg(q);

    var right = document.createElement('div');
    right.className = 'input-row';
    right.style.width = 'auto';
    var disp = document.createElement('div');
    disp.className = 'input-display-box small';
    disp.innerHTML = '<span id="sl-v">?</span><span class="suffix">' + q.inputSuffix + '</span>';
    var kp = UI.createKeypad({
      compact: true,
      maxLen: 4,
      onChange: function (v) { disp.querySelector('#sl-v').textContent = v || '?'; },
      onSubmit: function (v) {
        if (v === '') { UI.toast('请先输入答案再提交哦～'); return; }
        ctx.submit(Number(v) === Number(q.answer), v);
      }
    });
    right.appendChild(disp);
    right.appendChild(kp);

    wrap.appendChild(fig);
    wrap.appendChild(right);
    body.appendChild(wrap);
  }

  // 3. 图形侦探数一数
  function drawCountSvg(kind) {
    var inner = '';
    if (kind === 'rects-2' || kind === 'rects-3' || kind === 'rects-4') {
      var n = Number(kind.split('-')[1]);
      var w = 220 / n;
      for (var i = 0; i < n; i++) {
        inner += '<rect x="' + (30 + i * w) + '" y="78" width="' + w + '" height="76" fill="' + (i % 2 ? '#e9f6ff' : '#d2eeff') + '" stroke="#439ce0" stroke-width="4"/>';
      }
    } else if (kind === 'tris-2' || kind === 'tris-3') {
      var nt = Number(kind.split('-')[1]);
      var xs = nt === 2 ? [140] : [112, 168];
      inner = '<polygon points="140,42 40,182 240,182" fill="#e8fcf4" stroke="#3ab390" stroke-width="4.5"/>';
      xs.forEach(function (x) {
        inner += '<line x1="140" y1="42" x2="' + x + '" y2="182" stroke="#3ab390" stroke-width="4"/>';
      });
    } else if (kind === 'sq-2x2' || kind === 'rects-2x2') {
      inner = '<rect x="70" y="45" width="140" height="140" fill="#fff4cc" stroke="#e6ac24" stroke-width="5"/>'
        + '<line x1="140" y1="45" x2="140" y2="185" stroke="#e6ac24" stroke-width="4"/>'
        + '<line x1="70" y1="115" x2="210" y2="115" stroke="#e6ac24" stroke-width="4"/>';
    } else if (kind === 'sq-3x2') {
      inner = '<rect x="44" y="52" width="192" height="128" fill="#f3efff" stroke="#8c6fe6" stroke-width="5"/>'
        + '<line x1="108" y1="52" x2="108" y2="180" stroke="#8c6fe6" stroke-width="3.5"/>'
        + '<line x1="172" y1="52" x2="172" y2="180" stroke="#8c6fe6" stroke-width="3.5"/>'
        + '<line x1="44" y1="116" x2="236" y2="116" stroke="#8c6fe6" stroke-width="3.5"/>';
    } else if (kind.indexOf('rays-') === 0) {
      var nr = Number(kind.split('-')[1]);
      var ox = 56, oy = 186, len = 165;
      for (var r = 0; r < nr; r++) {
        var ang = (-10 - r * (70 / (nr - 1))) * Math.PI / 180;
        var ex = ox + Math.cos(ang) * len;
        var ey = oy + Math.sin(ang) * len;
        inner += '<line x1="' + ox + '" y1="' + oy + '" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '" stroke="#eb7350" stroke-width="4.5" stroke-linecap="round"/>';
      }
      inner += '<circle cx="' + ox + '" cy="' + oy + '" r="7" fill="#4a3525"/>';
    }
    return '<svg viewBox="0 0 280 230" width="270" height="220" class="castle-svg">'
      + '<rect x="6" y="6" width="268" height="218" rx="22" fill="#fffdf7" stroke="#e2cfad" stroke-width="3"/>'
      + inner + '</svg>';
  }

  function renderCountShapes(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'castle-split';
    var fig = document.createElement('div');
    fig.innerHTML = drawCountSvg(q.kind);

    var right = document.createElement('div');
    right.className = 'input-row';
    right.style.width = 'auto';
    var disp = document.createElement('div');
    disp.className = 'input-display-box small';
    disp.innerHTML = '<span id="cs-v">?</span><span class="suffix">' + q.inputSuffix + '</span>';
    var kp = UI.createKeypad({
      compact: true,
      maxLen: 3,
      onChange: function (v) { disp.querySelector('#cs-v').textContent = v || '?'; },
      onSubmit: function (v) {
        if (v === '') { UI.toast('请先输入个数哦～'); return; }
        ctx.submit(Number(v) === Number(q.answer), v);
      }
    });
    right.appendChild(disp);
    right.appendChild(kp);

    wrap.appendChild(fig);
    wrap.appendChild(right);
    body.appendChild(wrap);
  }

  // 4. 多角度观察台
  function renderObjViewSvg(model, dir) {
    var g = '';
    if (model === 'cup') {
      if (dir === 'front') g = '<path d="M72 42 Q90 42 90 54 Q90 66 72 66" fill="none" stroke="#eb7350" stroke-width="6"/><rect x="34" y="30" width="40" height="50" rx="6" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/>';
      else if (dir === 'back') g = '<path d="M36 42 Q18 42 18 54 Q18 66 36 66" fill="none" stroke="#eb7350" stroke-width="6"/><rect x="34" y="30" width="40" height="50" rx="6" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/>';
      else if (dir === 'left') g = '<rect x="34" y="30" width="40" height="50" rx="6" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><rect x="49" y="40" width="10" height="28" rx="5" fill="#eb7350" stroke="#4a3525" stroke-width="2.5"/>';
      else g = '<rect x="34" y="30" width="40" height="50" rx="6" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/>';
    } else if (model === 'car') {
      if (dir === 'front') g = '<rect x="20" y="46" width="68" height="24" rx="8" fill="#7cc6fe" stroke="#4a3525" stroke-width="3"/><rect x="36" y="30" width="38" height="20" rx="6" fill="#d9f0ff" stroke="#4a3525" stroke-width="3"/><circle cx="34" cy="72" r="9" fill="#4a3525"/><circle cx="74" cy="72" r="9" fill="#4a3525"/><circle cx="24" cy="56" r="4" fill="#ffd85d"/>';
      else if (dir === 'back') g = '<rect x="20" y="46" width="68" height="24" rx="8" fill="#7cc6fe" stroke="#4a3525" stroke-width="3"/><rect x="34" y="30" width="38" height="20" rx="6" fill="#d9f0ff" stroke="#4a3525" stroke-width="3"/><circle cx="34" cy="72" r="9" fill="#4a3525"/><circle cx="74" cy="72" r="9" fill="#4a3525"/><circle cx="84" cy="56" r="4" fill="#ffd85d"/>';
      else if (dir === 'left') g = '<rect x="32" y="34" width="44" height="36" rx="8" fill="#7cc6fe" stroke="#4a3525" stroke-width="3"/><rect x="38" y="39" width="32" height="14" rx="3" fill="#d9f0ff"/><circle cx="42" cy="61" r="5" fill="#ffd85d"/><circle cx="66" cy="61" r="5" fill="#ffd85d"/>';
      else g = '<rect x="32" y="34" width="44" height="36" rx="8" fill="#7cc6fe" stroke="#4a3525" stroke-width="3"/><rect x="38" y="39" width="32" height="14" rx="3" fill="#d9f0ff"/><rect x="38" y="58" width="12" height="7" rx="2" fill="#ff7675"/><rect x="58" y="58" width="12" height="7" rx="2" fill="#ff7675"/>';
    } else if (model === 'house') {
      if (dir === 'front') g = '<rect x="68" y="18" width="12" height="26" fill="#d4935d" stroke="#4a3525" stroke-width="2.5"/><polygon points="20,44 54,18 88,44" fill="#ff9ec4" stroke="#4a3525" stroke-width="3"/><rect x="28" y="44" width="52" height="38" fill="#fff4cc" stroke="#4a3525" stroke-width="3"/><rect x="46" y="56" width="16" height="26" fill="#8c6fe6"/>';
      else if (dir === 'back') g = '<rect x="28" y="18" width="12" height="26" fill="#d4935d" stroke="#4a3525" stroke-width="2.5"/><polygon points="20,44 54,18 88,44" fill="#ff9ec4" stroke="#4a3525" stroke-width="3"/><rect x="28" y="44" width="52" height="38" fill="#fff4cc" stroke="#4a3525" stroke-width="3"/>';
      else if (dir === 'left') g = '<polygon points="26,44 54,20 82,44" fill="#ff9ec4" stroke="#4a3525" stroke-width="3"/><rect x="30" y="44" width="48" height="38" fill="#fff4cc" stroke="#4a3525" stroke-width="3"/>';
      else g = '<rect x="48" y="14" width="12" height="26" fill="#d4935d" stroke="#4a3525" stroke-width="2.5"/><polygon points="26,44 54,20 82,44" fill="#ff9ec4" stroke="#4a3525" stroke-width="3"/><rect x="30" y="44" width="48" height="38" fill="#fff4cc" stroke="#4a3525" stroke-width="3"/>';
    } else if (model === 'duck') {
      if (dir === 'front') g = '<circle cx="38" cy="40" r="16" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><polygon points="22,42 10,46 22,50" fill="#ff9f43"/><circle cx="34" cy="36" r="2.6" fill="#4a3525"/><ellipse cx="60" cy="60" rx="22" ry="15" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><polygon points="78,54 92,42 84,62" fill="#ffd85d" stroke="#4a3525" stroke-width="2.5"/>';
      else if (dir === 'back') g = '<circle cx="70" cy="40" r="16" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><polygon points="86,42 98,46 86,50" fill="#ff9f43"/><circle cx="74" cy="36" r="2.6" fill="#4a3525"/><ellipse cx="48" cy="60" rx="22" ry="15" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><polygon points="30,54 16,42 24,62" fill="#ffd85d" stroke="#4a3525" stroke-width="2.5"/>';
      else if (dir === 'left') g = '<ellipse cx="54" cy="62" rx="18" ry="14" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><circle cx="54" cy="40" r="16" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><circle cx="48" cy="36" r="2.6" fill="#4a3525"/><circle cx="60" cy="36" r="2.6" fill="#4a3525"/><ellipse cx="54" cy="44" rx="9" ry="4.5" fill="#ff9f43"/>';
      else g = '<ellipse cx="54" cy="60" rx="20" ry="16" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><circle cx="54" cy="38" r="14" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><polygon points="44,60 54,40 64,60" fill="#ffe583" stroke="#4a3525" stroke-width="2.5"/>';
    } else if (model === 'ball-cube') {
      if (dir === 'front') g = '<circle cx="34" cy="54" r="18" fill="#ff9ec4" stroke="#4a3525" stroke-width="3"/><rect x="58" y="34" width="36" height="38" rx="4" fill="#7cc6fe" stroke="#4a3525" stroke-width="3"/>';
      else if (dir === 'back') g = '<rect x="16" y="34" width="36" height="38" rx="4" fill="#7cc6fe" stroke="#4a3525" stroke-width="3"/><circle cx="74" cy="54" r="18" fill="#ff9ec4" stroke="#4a3525" stroke-width="3"/>';
      else if (dir === 'left') g = '<rect x="44" y="30" width="32" height="36" rx="4" fill="#7cc6fe" stroke="#4a3525" stroke-width="3"/><circle cx="48" cy="56" r="18" fill="#ff9ec4" stroke="#4a3525" stroke-width="3"/>';
      else g = '<rect x="34" y="34" width="40" height="40" rx="4" fill="#7cc6fe" stroke="#4a3525" stroke-width="3"/>';
    } else if (model === 'cyl-box') {
      if (dir === 'front') g = '<rect x="24" y="20" width="26" height="54" rx="8" fill="#67d5b5" stroke="#4a3525" stroke-width="3"/><rect x="58" y="46" width="30" height="28" rx="3" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/>';
      else if (dir === 'back') g = '<rect x="20" y="46" width="30" height="28" rx="3" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/><rect x="58" y="20" width="26" height="54" rx="8" fill="#67d5b5" stroke="#4a3525" stroke-width="3"/>';
      else if (dir === 'left') g = '<rect x="40" y="20" width="28" height="54" rx="8" fill="#67d5b5" stroke="#4a3525" stroke-width="3"/>';
      else g = '<rect x="40" y="20" width="28" height="54" rx="8" fill="#67d5b5" stroke="#4a3525" stroke-width="3"/><rect x="36" y="46" width="36" height="28" rx="3" fill="#ffd85d" stroke="#4a3525" stroke-width="3"/>';
    } else if (model === 'kettle-cup') {
      if (dir === 'front') g = '<ellipse cx="38" cy="52" rx="18" ry="18" fill="#b8a0ff" stroke="#4a3525" stroke-width="3"/><rect x="30" y="28" width="16" height="8" rx="3" fill="#8c6fe6"/><rect x="64" y="54" width="20" height="20" rx="4" fill="#ff9f7f" stroke="#4a3525" stroke-width="3"/>';
      else if (dir === 'back') g = '<rect x="24" y="54" width="20" height="20" rx="4" fill="#ff9f7f" stroke="#4a3525" stroke-width="3"/><ellipse cx="70" cy="52" rx="18" ry="18" fill="#b8a0ff" stroke="#4a3525" stroke-width="3"/><rect x="62" y="28" width="16" height="8" rx="3" fill="#8c6fe6"/>';
      else if (dir === 'left') g = '<ellipse cx="54" cy="52" rx="22" ry="20" fill="#b8a0ff" stroke="#4a3525" stroke-width="3"/><rect x="45" y="26" width="18" height="8" rx="3" fill="#8c6fe6"/>';
      else g = '<ellipse cx="54" cy="48" rx="20" ry="18" fill="#b8a0ff" stroke="#4a3525" stroke-width="3"/><rect x="44" y="52" width="20" height="20" rx="4" fill="#ff9f7f" stroke="#4a3525" stroke-width="3"/>';
    }
    return '<svg viewBox="0 0 108 92" width="110" height="90">' + g + '</svg>';
  }

  function renderIsoBlocksSvg(heights) {
    // 简易等轴测立体积木绘图：heights[y][x], y=0(后), y=1(前), x=0(左), x=1(右)
    var ox = 120, oy = 112, sx = 34, sy = 18, sz = 28;
    function cube(gx, gy, gz) {
      var px = ox + (gx - gy) * sx;
      var py = oy + (gx + gy) * sy - gz * sz;
      var top = px + ',' + (py - sy) + ' ' + (px + sx) + ',' + py + ' ' + px + ',' + (py + sy) + ' ' + (px - sx) + ',' + py;
      var left = (px - sx) + ',' + py + ' ' + px + ',' + (py + sy) + ' ' + px + ',' + (py + sy + sz) + ' ' + (px - sx) + ',' + (py + sz);
      var right = (px + sx) + ',' + py + ' ' + px + ',' + (py + sy) + ' ' + px + ',' + (py + sy + sz) + ' ' + (px + sx) + ',' + (py + sz);
      return '<polygon points="' + top + '" fill="#ffe583" stroke="#4a3525" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<polygon points="' + left + '" fill="#67d5b5" stroke="#4a3525" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<polygon points="' + right + '" fill="#43a98d" stroke="#4a3525" stroke-width="2.5" stroke-linejoin="round"/>';
    }
    var out = '';
    for (var gy = 0; gy < 2; gy++) {
      for (var gx = 0; gx < 2; gx++) {
        var h = heights[gy][gx];
        for (var gz = 0; gz < h; gz++) out += cube(gx, gy, gz);
      }
    }
    return '<svg viewBox="0 0 240 210" width="230" height="200" class="castle-svg">'
      + '<rect x="6" y="6" width="228" height="198" rx="22" fill="#fffdf7" stroke="#e2cfad" stroke-width="3"/>'
      + out
      + '<text x="165" y="190" font-size="13" font-weight="900" fill="#e86b9d">↙ 前面</text>'
      + '<text x="30" y="190" font-size="13" font-weight="900" fill="#439ce0">右面 ↘</text>'
      + '</svg>';
  }

  function renderMatrixSvg(mat) {
    var cells = '';
    for (var r = 0; r < 2; r++) {
      for (var c = 0; c < 2; c++) {
        var fill = mat[r][c] ? '#67d5b5' : '#f4eee0';
        var dash = mat[r][c] ? '' : 'stroke-dasharray="4 3"';
        cells += '<rect x="' + (24 + c * 32) + '" y="' + (14 + r * 32) + '" width="30" height="30" rx="5" fill="' + fill + '" stroke="#4a3525" stroke-width="2" ' + dash + '/>';
      }
    }
    return '<svg viewBox="0 0 110 92" width="110" height="90">' + cells + '</svg>';
  }

  function renderObserve3D(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'castle-split';

    var refBox = document.createElement('div');
    refBox.className = 'observe-ref';
    if (q.subType === 'blocks') {
      refBox.innerHTML = renderIsoBlocksSvg(q.heights) + '<div class="obs-badge">目标方向：<b>' + ({ front: '前面', back: '后面', left: '左面', right: '右面', top: '上面' })[q.view] + '</b></div>';
    } else {
      refBox.innerHTML = '<div class="obs-stage">'
        + '<div class="obs-dir top' + (q.view === 'back' ? ' hi' : '') + '">后面</div>'
        + '<div class="obs-mid">'
        + '<span class="obs-dir' + (q.view === 'left' ? ' hi' : '') + '">左</span>'
        + '<div class="obs-center">' + renderObjViewSvg(q.model, 'front') + '</div>'
        + '<span class="obs-dir' + (q.view === 'right' ? ' hi' : '') + '">右</span>'
        + '</div>'
        + '<div class="obs-dir bottom' + (q.view === 'front' ? ' hi' : '') + '">前面（正面）</div>'
        + '</div>';
    }

    var grid = document.createElement('div');
    grid.className = 'obs-opt-grid';
    q.options.forEach(function (opt, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'obs-opt-btn';
      btn.innerHTML = '<span class="obs-opt-tag">' + ['A', 'B', 'C', 'D'][idx] + '</span>'
        + (q.subType === 'blocks' ? renderMatrixSvg(opt.matrix) : renderObjViewSvg(opt.model, opt.key));
      btn.onclick = function () {
        MQ.audio.sfxClick();
        var ok = opt.key === q.answer;
        btn.classList.add(ok ? 'correct' : 'wrong');
        ctx.submit(ok, ['A', 'B', 'C', 'D'][idx]);
      };
      grid.appendChild(btn);
    });

    wrap.appendChild(refBox);
    wrap.appendChild(grid);
    body.appendChild(wrap);
  }

  // 5. 「正」字 SVG 绘制与统计表
  function drawZhengGlyph(strokes) {
    var s = [
      '<line x1="6" y1="6" x2="26" y2="6" />',
      '<line x1="16" y1="6" x2="16" y2="26" />',
      '<line x1="16" y1="15" x2="25" y2="15" />',
      '<line x1="8" y1="14" x2="8" y2="26" />',
      '<line x1="4" y1="26" x2="28" y2="26" />'
    ];
    return '<svg viewBox="0 0 32 32" width="28" height="28" style="stroke:#4a3525;stroke-width:3;stroke-linecap:round;vertical-align:middle;margin-right:2px;">'
      + s.slice(0, strokes).join('') + '</svg>';
  }

  function renderTallyHtml(count) {
    var full = Math.floor(count / 5);
    var rem = count % 5;
    var out = '';
    for (var i = 0; i < full; i++) out += drawZhengGlyph(5);
    if (rem > 0) out += drawZhengGlyph(rem);
    return out;
  }

  function buildTallyTableHtml(title, rows) {
    var trs = rows.map(function (r) {
      return '<tr><td class="tc-name">' + r.emoji + ' ' + r.name + '</td>'
        + '<td class="tc-tally">' + (r.hidden ? '<span class="tc-hidden">？墨水遮挡</span>' : renderTallyHtml(r.count)) + '</td></tr>';
    }).join('');
    return '<div class="tally-card"><div class="tally-title">📊 ' + title + '（一个完整「正」= 5票）</div>'
      + '<table class="tally-table">' + trs + '</table></div>';
  }

  function renderTallyChart(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'castle-split';

    var tableWrap = document.createElement('div');
    tableWrap.innerHTML = buildTallyTableHtml(q.surveyTitle, q.rows);

    var right = document.createElement('div');
    if (q.subType === 'choice') {
      var grid = document.createElement('div');
      grid.className = 'choice-grid' + (q.choices.length === 2 ? '' : '');
      q.choices.forEach(function (c) {
        var b = document.createElement('button');
        b.className = 'choice-btn';
        b.style.minWidth = '150px';
        b.textContent = c;
        b.onclick = function () {
          MQ.audio.sfxClick();
          var ok = String(c) === String(q.answer);
          b.classList.add(ok ? 'correct' : 'wrong');
          ctx.submit(ok, c);
        };
        grid.appendChild(b);
      });
      right.appendChild(grid);
    } else {
      var ir = document.createElement('div');
      ir.className = 'input-row';
      ir.style.width = 'auto';
      var disp = document.createElement('div');
      disp.className = 'input-display-box small';
      disp.innerHTML = '<span id="tc-v">?</span><span class="suffix">' + q.inputSuffix + '</span>';
      var kp = UI.createKeypad({
        compact: true,
        maxLen: 3,
        onChange: function (v) { disp.querySelector('#tc-v').textContent = v || '?'; },
        onSubmit: function (v) {
          if (v === '') { UI.toast('请先输入答案哦～'); return; }
          ctx.submit(Number(v) === Number(q.answer), v);
        }
      });
      ir.appendChild(disp);
      ir.appendChild(kp);
      right.appendChild(ir);
    }

    wrap.appendChild(tableWrap);
    wrap.appendChild(right);
    body.appendChild(wrap);
  }

  // 7. 图形城堡 Boss：小龙建筑师竣工大典
  function renderCastleBoss(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'width:100%;display:flex;flex-direction:column;gap:8px;align-items:center;';

    var banner = document.createElement('div');
    banner.className = 'boss-banner';
    var spr = UI.createSprite('boss_dragon', '');
    spr.style.cssText = 'width:64px;height:64px;flex-shrink:0;';
    banner.appendChild(spr);
    var bt = document.createElement('div');
    bt.innerHTML = '<div style="font-size:18px;font-weight:900;color:#8c6fe6;">🐲 小龙建筑师 · 城堡竣工验收</div>'
      + '<div style="font-size:13px;font-weight:700;color:#7a5c46;">完成角识别、彩窗剪纸、旗帜正字统计 3 项任务即可拿徽章！</div>';
    banner.appendChild(bt);

    var steps = document.createElement('div');
    steps.className = 'boss-steps';

    // Step 1: 角度
    var s1 = document.createElement('div');
    s1.className = 'boss-step';
    var pickAngle = '';
    s1.innerHTML = '<h4>① 尖塔是什么角？</h4>' + drawAngleSvg(q.deg, q.rot, false).replace('width="240" height="230"', 'width="110" height="105"');
    var aRow = document.createElement('div');
    aRow.style.cssText = 'display:flex;gap:6px;';
    ['锐角', '直角', '钝角'].forEach(function (lbl) {
      var b = document.createElement('button');
      b.className = 'btn btn-white btn-sm';
      b.textContent = lbl;
      b.onclick = function () {
        MQ.audio.sfxClick();
        pickAngle = lbl;
        aRow.querySelectorAll('button').forEach(function (x) { x.className = 'btn btn-white btn-sm'; });
        b.className = 'btn btn-lav btn-sm';
      };
      aRow.appendChild(b);
    });
    s1.appendChild(aRow);

    // Step 2: 剪正方形
    var s2 = document.createElement('div');
    s2.className = 'boss-step';
    s2.innerHTML = '<h4>② 彩窗剩几厘米短边？</h4>'
      + '<div style="font-size:14px;font-weight:800;text-align:center;">长 ' + q.L + 'cm × 宽 ' + q.W + 'cm<br>剪最大正方形后剩短边：</div>'
      + '<input id="cb-s2" type="number" class="boss-num-inp" placeholder="?"> <span style="font-size:13px;font-weight:800;">厘米</span>';

    // Step 3: 正字表
    var s3 = document.createElement('div');
    s3.className = 'boss-step';
    var miniRows = q.rows.map(function (r) {
      return '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;font-size:13px;font-weight:800;">'
        + '<span>' + r.emoji + r.name + '</span><span>' + renderTallyHtml(r.count).replace(/width="28" height="28"/g, 'width="20" height="20"') + '</span></div>';
    }).join('');
    s3.innerHTML = '<h4>③ 旗帜一共投了几票？</h4>'
      + '<div style="width:100%;display:flex;flex-direction:column;gap:2px;">' + miniRows + '</div>'
      + '<div style="display:flex;align-items:center;gap:6px;"><input id="cb-s3" type="number" class="boss-num-inp" placeholder="?"><span style="font-size:13px;font-weight:800;">票</span></div>';

    steps.appendChild(s1);
    steps.appendChild(s2);
    steps.appendChild(s3);

    var okBtn = document.createElement('button');
    okBtn.className = 'btn btn-mint btn-lg';
    okBtn.textContent = '提交竣工验收 ✓';
    okBtn.onclick = function () {
      var v2 = s2.querySelector('#cb-s2').value.trim();
      var v3 = s3.querySelector('#cb-s3').value.trim();
      if (!pickAngle || v2 === '' || v3 === '') {
        UI.toast('要把 3 张验收卡都完成哦～');
        return;
      }
      var o1 = pickAngle === q.answer.angle;
      var o2 = Number(v2) === q.answer.remShort;
      var o3 = Number(v3) === q.answer.totalVotes;
      s1.classList.toggle('done', o1);
      s2.classList.toggle('done', o2);
      s3.classList.toggle('done', o3);
      ctx.submit(o1 && o2 && o3, pickAngle + '/' + v2 + '/' + v3);
    };

    wrap.appendChild(banner);
    wrap.appendChild(steps);
    wrap.appendChild(okBtn);
    body.appendChild(wrap);
  }

  MQ.castle = { renderSpecial: renderCastleSpecial };
})(window);
