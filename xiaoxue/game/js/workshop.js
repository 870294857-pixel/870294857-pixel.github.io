/* 乘除工坊特殊题型（点子图/面积拆分器、穿搭搭配大师、工坊总装Boss） */
(function (root) {
  'use strict';

  var MQ = root.MQ = root.MQ || {};
  var UI = MQ.ui;

  function renderWorkshopSpecial(body, q, ctx) {
    if (q.mode === 'dot-split') {
      renderDotSplit(body, q, ctx);
    } else if (q.mode === 'outfit-match') {
      renderOutfitMatch(body, q, ctx);
    } else if (q.mode === 'workshop-boss') {
      renderWorkshopBoss(body, q, ctx);
    } else {
      return false;
    }
    return true;
  }

  // 2. 点子图 / 面积拆分器（两位数乘一位数）
  function buildDotOrAreaSvg(q) {
    if (q.visual === 'dots') {
      var cols = q.a;
      var rows = q.b;
      var gap = 14;
      var sep = 16;
      var w = cols * gap + sep + 24;
      var h = rows * gap + 36;
      var dots = '';
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var isTen = c < q.tens;
          var cx = 14 + c * gap + (isTen ? 0 : sep);
          var cy = 22 + r * gap;
          dots += '<circle cx="' + cx + '" cy="' + cy + '" r="4.8" fill="' + (isTen ? '#67d5b5' : '#ff9f7f') + '" stroke="#4a3525" stroke-width="1.2"/>';
        }
      }
      var splitX = 14 + q.tens * gap + sep / 2 - 7;
      var tenMid = 14 + (q.tens - 1) * gap / 2;
      var oneMid = 14 + q.tens * gap + sep + (q.ones - 1) * gap / 2;
      return '<svg class="split-svg" viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="100%">'
        + '<rect x="2" y="2" width="' + (w - 4) + '" height="' + (h - 4) + '" rx="14" fill="#fffdf7" stroke="#f0dec1" stroke-width="2.5"/>'
        + '<line x1="' + splitX + '" y1="10" x2="' + splitX + '" y2="' + (h - 16) + '" stroke="#8c6fe6" stroke-width="2.2" stroke-dasharray="5 4"/>'
        + dots
        + '<text x="' + tenMid + '" y="' + (h - 6) + '" font-size="11" font-weight="800" fill="#2c8f73" text-anchor="middle">' + q.tens + '列</text>'
        + '<text x="' + oneMid + '" y="' + (h - 6) + '" font-size="11" font-weight="800" fill="#cc5a38" text-anchor="middle">' + q.ones + '列</text>'
        + '</svg>';
    }
    // 面积拆分块（适合较大两位数）
    var totalW = 280;
    var tenW = Math.max(130, Math.min(205, Math.round(totalW * (q.tens / q.a))));
    var oneW = totalW - tenW;
    return '<svg class="split-svg" viewBox="0 0 340 164" width="100%" height="100%">'
      + '<rect x="40" y="34" width="' + tenW + '" height="100" rx="10" fill="#c9f5e6" stroke="#3ab390" stroke-width="3"/>'
      + '<rect x="' + (40 + tenW) + '" y="34" width="' + oneW + '" height="100" rx="10" fill="#ffe1d1" stroke="#eb7350" stroke-width="3"/>'
      + '<text x="' + (40 + tenW / 2) + '" y="24" font-size="16" font-weight="900" fill="#2c8f73" text-anchor="middle">' + q.tens + '</text>'
      + '<text x="' + (40 + tenW + oneW / 2) + '" y="24" font-size="16" font-weight="900" fill="#cc5a38" text-anchor="middle">' + q.ones + '</text>'
      + '<text x="20" y="90" font-size="18" font-weight="900" fill="#4a3525" text-anchor="middle">' + q.b + '</text>'
      + '<text x="' + (40 + tenW / 2) + '" y="88" font-size="18" font-weight="900" fill="#1e6e58" text-anchor="middle">' + q.tens + '×' + q.b + '</text>'
      + '<text x="' + (40 + tenW + oneW / 2) + '" y="88" font-size="17" font-weight="900" fill="#b34625" text-anchor="middle">' + q.ones + '×' + q.b + '</text>'
      + '<text x="180" y="156" font-size="14" font-weight="800" fill="#7a5c46" text-anchor="middle">整块面积 = 两部分相加</text>'
      + '</svg>';
  }

  function renderDotSplit(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'split-layout';

    var left = document.createElement('div');
    left.className = 'split-visual';
    left.innerHTML = buildDotOrAreaSvg(q)
      + '<div class="split-tip">' + (q.visual === 'dots' ? ('共 ' + q.b + ' 行，拆成 ' + q.tens + ' + ' + q.ones + ' 两块') : ('面积拆分法：先算左块和右块，再相加！')) + '</div>';

    var mid = document.createElement('div');
    mid.className = 'split-steps';
    var vals = { p1: '', p2: '', total: '' };
    var active = 'p1';

    function makeSlot(key, label) {
      var row = document.createElement('div');
      row.className = 'split-slot' + (key === active ? ' active' : '');
      row.dataset.k = key;
      row.innerHTML = '<span class="sl-label">' + label + '</span><span class="sl-val">?</span>';
      row.onclick = function () {
        MQ.audio.sfxClick();
        active = key;
        syncUI();
      };
      return row;
    }

    var s1 = makeSlot('p1', '① ' + q.tens + ' × ' + q.b + ' =');
    var s2 = makeSlot('p2', '② ' + q.ones + ' × ' + q.b + ' =');
    var s3 = makeSlot('total', '③ 合起来 =');
    mid.appendChild(s1);
    mid.appendChild(s2);
    mid.appendChild(s3);

    var slots = { p1: s1, p2: s2, total: s3 };

    var kp = UI.createKeypad({
      compact: true,
      maxLen: 4,
      hideOk: true,
      onChange: function (v) {
        vals[active] = v;
        syncUI();
      }
    });

    function syncUI() {
      ['p1', 'p2', 'total'].forEach(function (k) {
        slots[k].classList.toggle('active', k === active);
        slots[k].querySelector('.sl-val').textContent = vals[k] === '' ? '?' : vals[k];
      });
    }

    // 切换焦点时同步键盘内部值
    ['p1', 'p2', 'total'].forEach(function (k) {
      slots[k].onclick = function () {
        MQ.audio.sfxClick();
        active = k;
        kp.setValue(vals[k]);
        syncUI();
      };
    });

    var okBtn = document.createElement('button');
    okBtn.className = 'btn btn-mint';
    okBtn.style.width = '100%';
    okBtn.textContent = '检查拆分结果 ✓';
    okBtn.onclick = function () {
      if (vals.p1 === '' || vals.p2 === '' || vals.total === '') {
        UI.toast('要把 ①、②、③ 三个空都填上哦～');
        return;
      }
      var ok1 = Number(vals.p1) === q.answer.part1;
      var ok2 = Number(vals.p2) === q.answer.part2;
      var ok3 = Number(vals.total) === q.answer.total;
      s1.classList.toggle('ok', ok1); s1.classList.toggle('bad', !ok1);
      s2.classList.toggle('ok', ok2); s2.classList.toggle('bad', !ok2);
      s3.classList.toggle('ok', ok3); s3.classList.toggle('bad', !ok3);
      ctx.submit(ok1 && ok2 && ok3, vals.p1 + '+' + vals.p2 + '=' + vals.total);
    };

    var right = document.createElement('div');
    right.className = 'split-right';
    right.appendChild(kp);
    right.appendChild(okBtn);

    wrap.appendChild(left);
    wrap.appendChild(mid);
    wrap.appendChild(right);
    body.appendChild(wrap);
  }

  // 6. 穿搭搭配大师（搭配中的学问）
  function renderOutfitMatch(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'outfit-layout';

    var left = document.createElement('div');
    left.className = 'outfit-left';

    var chosen = q.groups.map(function (g) { return g.items[0]; });
    var preview = document.createElement('div');
    preview.className = 'outfit-preview';

    function renderPreview() {
      if (q.reverse) {
        preview.innerHTML = '<span class="op-title">共能配出 <b>' + q.totalWays + '</b> 种</span>'
          + '<span class="op-items">' + chosen[0].emoji + ' ＋ ❓</span>';
      } else {
        preview.innerHTML = '<span class="op-title">试试搭配预览</span>'
          + '<span class="op-items">' + chosen.map(function (x) { return x.emoji; }).join(' ＋ ') + '</span>';
      }
    }

    q.groups.forEach(function (grp, gIdx) {
      var row = document.createElement('div');
      row.className = 'outfit-group';
      var lab = document.createElement('div');
      lab.className = 'outfit-label';
      lab.textContent = grp.label + '（' + grp.items.length + '）';
      row.appendChild(lab);

      var list = document.createElement('div');
      list.className = 'outfit-items';
      grp.items.forEach(function (it, iIdx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'outfit-chip' + (iIdx === 0 ? ' active' : '');
        btn.innerHTML = '<span class="oc-em">' + it.emoji + '</span><span class="oc-nm">' + it.name + '</span>';
        btn.onclick = function () {
          MQ.audio.sfxClick();
          chosen[gIdx] = it;
          list.querySelectorAll('.outfit-chip').forEach(function (x) { x.classList.remove('active'); });
          btn.classList.add('active');
          renderPreview();
        };
        list.appendChild(btn);
      });
      row.appendChild(list);
      left.appendChild(row);
    });

    if (q.reverse) {
      var unk = document.createElement('div');
      unk.className = 'outfit-group';
      unk.innerHTML = '<div class="outfit-label">下装（?）</div><div class="outfit-items"><span class="outfit-chip" style="border-style:dashed;">❓ 条</span></div>';
      left.appendChild(unk);
    }

    renderPreview();
    left.appendChild(preview);

    var right = document.createElement('div');
    right.className = 'outfit-right';
    var disp = document.createElement('div');
    disp.className = 'input-display-box small';
    disp.innerHTML = '<span id="om-val">?</span><span class="suffix">' + (q.reverse ? '条' : '种') + '</span>';
    var kp = UI.createKeypad({
      compact: true,
      maxLen: 3,
      onChange: function (v) { disp.querySelector('#om-val').textContent = v || '?'; },
      onSubmit: function (v) {
        if (v === '') { UI.toast('请先输入数字再提交哦～'); return; }
        ctx.submit(Number(v) === Number(q.answer), v);
      }
    });
    right.appendChild(disp);
    right.appendChild(kp);

    wrap.appendChild(left);
    wrap.appendChild(right);
    body.appendChild(wrap);
  }

  // 7. 乘除工坊 Boss：松鼠工程师总装机
  function renderWorkshopBoss(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'width:100%;display:flex;flex-direction:column;gap:10px;align-items:center;';

    var banner = document.createElement('div');
    banner.className = 'boss-banner';
    var spr = UI.createSprite('boss_squirrel', '');
    spr.style.cssText = 'width:68px;height:68px;flex-shrink:0;';
    banner.appendChild(spr);
    var bt = document.createElement('div');
    bt.innerHTML = '<div style="font-size:19px;font-weight:900;color:#2c8f73;">🐿️ 松鼠工程师 · 飞行器总装验收</div>'
      + '<div style="font-size:14px;font-weight:700;color:#7a5c46;">点击卡片切换输入位置，三项全部填对即可通关！</div>';
    banner.appendChild(bt);

    var mainRow = document.createElement('div');
    mainRow.style.cssText = 'width:100%;display:flex;gap:14px;align-items:center;justify-content:center;';

    var steps = document.createElement('div');
    steps.className = 'boss-steps';
    steps.style.flex = '1';

    var vals = { p1: '', p2: '', p3: '' };
    var active = 'p1';

    function makeCard(key, title, desc, unit) {
      var c = document.createElement('div');
      c.className = 'boss-step boss-input-card' + (key === active ? ' active' : '');
      c.innerHTML = '<h4>' + title + '</h4>'
        + '<div style="font-size:15px;font-weight:800;text-align:center;">' + desc + '</div>'
        + '<div class="boss-val-box"><span class="bv-num">?</span><span class="bv-unit">' + unit + '</span></div>';
      return c;
    }

    var c1 = makeCard('p1', '① 零件总数', q.p1A + ' 盒 × ' + q.p1B + ' 个/盒', '个');
    var c2 = makeCard('p2', '② 横梁剩余', q.totalM + ' 米截去 ' + q.cutDm + ' 分米', '分米');
    var c3 = makeCard('p3', '③ 涂装搭配', q.p3Desc, '种');
    var cards = { p1: c1, p2: c2, p3: c3 };
    steps.appendChild(c1);
    steps.appendChild(c2);
    steps.appendChild(c3);

    var kpWrap = document.createElement('div');
    kpWrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;align-items:center;flex-shrink:0;';

    var kp = UI.createKeypad({
      compact: true,
      maxLen: 4,
      hideOk: true,
      onChange: function (v) {
        vals[active] = v;
        sync();
      }
    });

    function sync() {
      ['p1', 'p2', 'p3'].forEach(function (k) {
        cards[k].classList.toggle('active', k === active);
        cards[k].querySelector('.bv-num').textContent = vals[k] === '' ? '?' : vals[k];
      });
    }

    ['p1', 'p2', 'p3'].forEach(function (k) {
      cards[k].onclick = function () {
        MQ.audio.sfxClick();
        active = k;
        kp.setValue(vals[k]);
        sync();
      };
    });

    var okBtn = document.createElement('button');
    okBtn.className = 'btn btn-mint';
    okBtn.style.width = '100%';
    okBtn.textContent = '提交总装 ✓';
    okBtn.onclick = function () {
      if (vals.p1 === '' || vals.p2 === '' || vals.p3 === '') {
        UI.toast('要把三项验收结果都填上哦～');
        return;
      }
      var o1 = Number(vals.p1) === q.answer.p1;
      var o2 = Number(vals.p2) === q.answer.p2;
      var o3 = Number(vals.p3) === q.answer.p3;
      c1.classList.toggle('done', o1);
      c2.classList.toggle('done', o2);
      c3.classList.toggle('done', o3);
      ctx.submit(o1 && o2 && o3, vals.p1 + '/' + vals.p2 + '/' + vals.p3);
    };

    kpWrap.appendChild(kp);
    kpWrap.appendChild(okBtn);
    mainRow.appendChild(steps);
    mainRow.appendChild(kpWrap);

    wrap.appendChild(banner);
    wrap.appendChild(mainRow);
    body.appendChild(wrap);
  }

  MQ.workshop = { renderSpecial: renderWorkshopSpecial };
})(window);
