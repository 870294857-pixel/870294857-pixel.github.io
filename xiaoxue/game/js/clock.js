/* 通用答题引擎 + 钟楼小镇特殊题型（月份分拣、闰年侦探、拨钟塔、经过时间、钟楼大修Boss） */
(function (root) {
  'use strict';

  var MQ = root.MQ = root.MQ || {};
  var G = root.MQ_GEN;
  var UI = MQ.ui;

  function renderClockSpecial(body, q, ctx) {
    if (q.mode === 'sort-months') {
      renderSortMonths(body, q, ctx);
    } else if (q.mode === 'leap-year') {
      renderLeapYear(body, q, ctx);
    } else if (q.mode === 'dial') {
      renderDial(body, q, ctx);
    } else if (q.mode === 'elapsed') {
      renderElapsed(body, q, ctx);
    } else if (q.mode === 'clock-boss') {
      renderClockBoss(body, q, ctx);
    } else {
      return false;
    }
    return true;
  }

  // 1. 大月小月分拣（支持拖拽 + 点击选中再点篮子）
  function renderSortMonths(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'sort-layout';

    var tray = document.createElement('div');
    tray.className = 'card-tray';
    tray.dataset.bucket = 'tray';

    var basketsRow = document.createElement('div');
    basketsRow.className = 'baskets-row';
    var defs = [
      { key: 'big', title: '大月（31天）', cls: 'basket-big' },
      { key: 'small', title: '小月（30天）', cls: 'basket-small' },
      { key: 'feb', title: '特别的二月（28/29天）', cls: 'basket-feb' }
    ];
    var baskets = {};
    var targets = [tray];
    defs.forEach(function (d) {
      var b = document.createElement('div');
      b.className = 'basket ' + d.cls;
      b.dataset.bucket = d.key;
      b.innerHTML = '<div class="basket-title">' + d.title + '</div><div class="basket-items"></div>';
      baskets[d.key] = b;
      targets.push(b);
      basketsRow.appendChild(b);
    });

    var placement = {};
    var selectedChip = null;

    function moveChip(chip, bucketKey) {
      MQ.audio.sfxDrop();
      chip.classList.remove('active', 'bad', 'good');
      if (bucketKey === 'tray') {
        tray.appendChild(chip);
        delete placement[chip.dataset.m];
      } else {
        baskets[bucketKey].querySelector('.basket-items').appendChild(chip);
        placement[chip.dataset.m] = bucketKey;
      }
      if (selectedChip === chip) selectedChip = null;
    }

    q.months.forEach(function (m) {
      var chip = document.createElement('div');
      chip.className = 'drag-chip';
      chip.textContent = m + '月';
      chip.dataset.m = String(m);
      UI.makeDraggable(
        chip,
        targets,
        function (el, target) { moveChip(el, target.dataset.bucket); },
        function (el) {
          MQ.audio.sfxClick();
          if (selectedChip === el) {
            el.classList.remove('active');
            selectedChip = null;
          } else {
            if (selectedChip) selectedChip.classList.remove('active');
            selectedChip = el;
            el.classList.add('active');
          }
        }
      );
      tray.appendChild(chip);
    });

    Object.keys(baskets).forEach(function (k) {
      baskets[k].onclick = function () {
        if (selectedChip) moveChip(selectedChip, k);
      };
    });
    tray.onclick = function () {
      if (selectedChip) moveChip(selectedChip, 'tray');
    };

    var submitBtn = document.createElement('button');
    submitBtn.className = 'btn btn-mint';
    submitBtn.textContent = '检查篮子 ✓';
    submitBtn.onclick = function () {
      if (Object.keys(placement).length < q.months.length) {
        UI.toast('还有月份卡片没放进篮子哦～');
        return;
      }
      var allOk = true;
      wrap.querySelectorAll('.drag-chip').forEach(function (chip) {
        var m = Number(chip.dataset.m);
        if (placement[m] === q.answer[m]) {
          chip.classList.add('good');
        } else {
          chip.classList.add('bad');
          allOk = false;
        }
      });
      ctx.submit(allOk, '分拣结果');
    };

    wrap.appendChild(tray);
    wrap.appendChild(basketsRow);
    wrap.appendChild(submitBtn);
    body.appendChild(wrap);
  }

  // 2. 闰年小侦探
  function renderLeapYear(body, q, ctx) {
    var pickedType = null;
    var pickedDays = null;

    var wrap = document.createElement('div');
    wrap.className = 'boss-steps';
    wrap.style.alignItems = 'center';

    var yearBadge = document.createElement('div');
    yearBadge.style.cssText = 'font-size:62px;font-weight:900;color:#6b4ad4;background:#f3efff;border:5px solid #b8a0ff;border-radius:28px;padding:18px 34px;box-shadow:var(--shadow);';
    yearBadge.textContent = q.year + ' 年';

    var right = document.createElement('div');
    right.style.cssText = 'display:flex;flex-direction:column;gap:14px;align-items:center;';

    var row1 = document.createElement('div');
    row1.style.cssText = 'display:flex;gap:12px;';
    var bCommon = makeToggleBtn('平年', function () { pickedType = 'common'; sync(); });
    var bLeap = makeToggleBtn('闰年', function () { pickedType = 'leap'; sync(); });
    row1.appendChild(bCommon); row1.appendChild(bLeap);

    var row2 = document.createElement('div');
    row2.style.cssText = 'display:flex;gap:12px;';
    var b28 = makeToggleBtn('二月 28 天', function () { pickedDays = 28; sync(); });
    var b29 = makeToggleBtn('二月 29 天', function () { pickedDays = 29; sync(); });
    row2.appendChild(b28); row2.appendChild(b29);

    function sync() {
      bCommon.classList.toggle('selected', pickedType === 'common');
      bLeap.classList.toggle('selected', pickedType === 'leap');
      b28.classList.toggle('selected', pickedDays === 28);
      b29.classList.toggle('selected', pickedDays === 29);
    }

    var ok = document.createElement('button');
    ok.className = 'btn btn-mint btn-lg';
    ok.textContent = '提交判断 ✓';
    ok.onclick = function () {
      if (!pickedType || !pickedDays) {
        UI.toast('先把「平年/闰年」和「二月天数」都选好呀～');
        return;
      }
      var isOk = pickedType === q.answer.type && pickedDays === q.answer.febDays;
      ctx.submit(isOk, (pickedType === 'leap' ? '闰年' : '平年') + '/' + pickedDays + '天');
    };

    right.appendChild(row1);
    right.appendChild(row2);
    right.appendChild(ok);
    wrap.appendChild(yearBadge);
    wrap.appendChild(right);
    body.appendChild(wrap);
  }

  function makeToggleBtn(label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice-btn';
    b.style.padding = '14px 26px';
    b.style.fontSize = '22px';
    b.textContent = label;
    b.onclick = function () { MQ.audio.sfxClick(); onClick(); };
    return b;
  }

  // 4. 拨钟塔（SVG 可拖动时针分针 + 白天/黑夜切换 + 微调按钮）
  function renderDial(body, q, ctx) {
    var hour = (q.answer.h12 + 4) % 12;
    var minute = q.tier === 1 ? 0 : (q.answer.m === 0 ? 30 : 0);
    var isDay = !q.answer.isDay;
    var stepMin = q.tier === 1 ? 60 : (q.tier === 2 ? 30 : 5);

    var wrap = document.createElement('div');
    wrap.className = 'dial-layout';

    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 300');
    svg.classList.add('dial-svg');

    // 表盘底圆
    svg.innerHTML = ''
      + '<circle cx="150" cy="150" r="138" fill="#ffd85d" stroke="#d99a1e" stroke-width="8"/>'
      + '<circle cx="150" cy="150" r="120" fill="#fffdf7" stroke="#f0d9a3" stroke-width="5"/>';

    // 刻度与数字
    for (var i = 0; i < 60; i++) {
      var ang = (i * 6 - 90) * Math.PI / 180;
      var r1 = i % 5 === 0 ? 104 : 111;
      var r2 = 117;
      var line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', 150 + Math.cos(ang) * r1);
      line.setAttribute('y1', 150 + Math.sin(ang) * r1);
      line.setAttribute('x2', 150 + Math.cos(ang) * r2);
      line.setAttribute('y2', 150 + Math.sin(ang) * r2);
      line.setAttribute('stroke', i % 5 === 0 ? '#7a5c46' : '#d6c6ae');
      line.setAttribute('stroke-width', i % 5 === 0 ? 4 : 2);
      line.setAttribute('stroke-linecap', 'round');
      svg.appendChild(line);
    }
    for (var n = 1; n <= 12; n++) {
      var na = (n * 30 - 90) * Math.PI / 180;
      var txt = document.createElementNS(svgNS, 'text');
      txt.setAttribute('x', 150 + Math.cos(na) * 86);
      txt.setAttribute('y', 150 + Math.sin(na) * 86 + 7);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', '22');
      txt.setAttribute('font-weight', '900');
      txt.setAttribute('fill', '#4a3525');
      txt.textContent = String(n);
      svg.appendChild(txt);
    }

    // 时针 & 分针
    var hHand = document.createElementNS(svgNS, 'line');
    hHand.setAttribute('x1', 150); hHand.setAttribute('y1', 150);
    hHand.setAttribute('stroke', '#ff7f50'); hHand.setAttribute('stroke-width', 11);
    hHand.setAttribute('stroke-linecap', 'round');
    hHand.style.cursor = 'pointer';

    var mHand = document.createElementNS(svgNS, 'line');
    mHand.setAttribute('x1', 150); mHand.setAttribute('y1', 150);
    mHand.setAttribute('stroke', '#439ce0'); mHand.setAttribute('stroke-width', 7);
    mHand.setAttribute('stroke-linecap', 'round');
    mHand.style.cursor = 'pointer';

    var hHit = document.createElementNS(svgNS, 'circle');
    hHit.setAttribute('r', 18); hHit.setAttribute('fill', 'rgba(255,127,80,0.28)'); hHit.style.cursor = 'grab';
    var mHit = document.createElementNS(svgNS, 'circle');
    mHit.setAttribute('r', 16); mHit.setAttribute('fill', 'rgba(67,156,224,0.28)'); mHit.style.cursor = 'grab';

    var pin = document.createElementNS(svgNS, 'circle');
    pin.setAttribute('cx', 150); pin.setAttribute('cy', 150); pin.setAttribute('r', 10);
    pin.setAttribute('fill', '#4a3525');

    svg.appendChild(hHand);
    svg.appendChild(mHand);
    svg.appendChild(hHit);
    svg.appendChild(mHit);
    svg.appendChild(pin);

    var side = document.createElement('div');
    side.className = 'dial-side';

    var readout = document.createElement('div');
    readout.className = 'dial-readout';

    var dnRow = document.createElement('div');
    dnRow.className = 'daynight-toggle';
    var btnDay = document.createElement('button');
    btnDay.className = 'dn-btn day active';
    btnDay.textContent = '☀️ 白天';
    var btnNight = document.createElement('button');
    btnNight.className = 'dn-btn night';
    btnNight.textContent = '🌙 黑夜';
    btnDay.onclick = function () { MQ.audio.sfxClick(); isDay = true; updateHands(); };
    btnNight.onclick = function () { MQ.audio.sfxClick(); isDay = false; updateHands(); };
    dnRow.appendChild(btnDay); dnRow.appendChild(btnNight);

    var tip = document.createElement('div');
    tip.style.cssText = 'font-size:14px;color:#7a5c46;font-weight:700;text-align:center;';
    tip.textContent = '拖动橙色时针、蓝色分针，或点下面微调（6:00~17:59 为☀️白天）';

    var fineRow = document.createElement('div');
    fineRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;';
    [
      ['时针-1', function () { hour = (hour + 11) % 12; }],
      ['时针+1', function () { hour = (hour + 1) % 12; }],
      ['分-' + (stepMin === 60 ? 5 : stepMin), function () { var s = stepMin === 60 ? 5 : stepMin; minute = (minute - s + 60) % 60; }],
      ['分+' + (stepMin === 60 ? 5 : stepMin), function () { var s = stepMin === 60 ? 5 : stepMin; minute = (minute + s) % 60; }]
    ].forEach(function (pair) {
      var b = document.createElement('button');
      b.className = 'btn btn-white btn-sm';
      b.textContent = pair[0];
      b.onclick = function () { MQ.audio.sfxClick(); pair[1](); updateHands(); };
      fineRow.appendChild(b);
    });

    var okBtn = document.createElement('button');
    okBtn.className = 'btn btn-mint btn-lg';
    okBtn.textContent = '拨好啦，检查 ✓';
    okBtn.onclick = function () {
      var ok = (hour % 12 === q.answer.h12) && (minute === q.answer.m) && (isDay === q.answer.isDay);
      ctx.submit(ok, readout.textContent);
    };

    function updateHands() {
      var ha = (((hour % 12) + minute / 60) * 30 - 90) * Math.PI / 180;
      var ma = (minute * 6 - 90) * Math.PI / 180;
      var hx = 150 + Math.cos(ha) * 62, hy = 150 + Math.sin(ha) * 62;
      var mx = 150 + Math.cos(ma) * 96, my = 150 + Math.sin(ma) * 96;
      hHand.setAttribute('x2', hx); hHand.setAttribute('y2', hy);
      hHit.setAttribute('cx', hx); hHit.setAttribute('cy', hy);
      mHand.setAttribute('x2', mx); mHand.setAttribute('y2', my);
      mHit.setAttribute('cx', mx); mHit.setAttribute('cy', my);
      btnDay.classList.toggle('active', isDay);
      btnNight.classList.toggle('active', !isDay);
      var showH = hour % 12 === 0 ? 12 : hour % 12;
      readout.textContent = (isDay ? '☀️ ' : '🌙 ') + showH + ':' + (minute < 10 ? '0' + minute : minute);
    }

    var dragging = null;
    function angleFromEvent(e) {
      var rect = svg.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var deg = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI + 90;
      return (deg + 360) % 360;
    }
    svg.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      svg.setPointerCapture(e.pointerId);
      var target = e.target;
      if (target === hHand || target === hHit) dragging = 'h';
      else if (target === mHand || target === mHit) dragging = 'm';
      else {
        var rect = svg.getBoundingClientRect();
        var dist = Math.hypot(e.clientX - (rect.left + rect.width / 2), e.clientY - (rect.top + rect.height / 2)) / (rect.width / 300);
        dragging = dist < 74 ? 'h' : 'm';
      }
      applyDrag(e);
    });
    svg.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      applyDrag(e);
    });
    svg.addEventListener('pointerup', function () { dragging = null; });
    svg.addEventListener('pointercancel', function () { dragging = null; });

    function applyDrag(e) {
      var deg = angleFromEvent(e);
      if (dragging === 'h') {
        hour = Math.round(deg / 30) % 12;
      } else {
        var rawM = Math.round(deg / 6) % 60;
        minute = (Math.round(rawM / stepMin) * stepMin) % 60;
      }
      updateHands();
    }

    updateHands();
    side.appendChild(readout);
    side.appendChild(dnRow);
    side.appendChild(tip);
    side.appendChild(fineRow);
    side.appendChild(okBtn);
    wrap.appendChild(svg);
    wrap.appendChild(side);
    body.appendChild(wrap);
  }

  // 5. 经过时间
  function renderElapsed(body, q, ctx) {
    var active = 'h';
    var hv = '';
    var mv = '';

    var wrap = document.createElement('div');
    wrap.className = 'input-row';

    var left = document.createElement('div');
    left.style.cssText = 'display:flex;flex-direction:column;gap:16px;align-items:center;';

    var board = document.createElement('div');
    board.style.cssText = 'background:#fff6e0;border:4px solid #f0be59;border-radius:22px;padding:16px 26px;font-size:28px;font-weight:900;text-align:center;';
    board.innerHTML = '<div style="font-size:16px;color:#8a653c;margin-bottom:6px;">' + q.scene + '</div>'
      + '<span>' + q.start + '</span> → <span>' + q.end + '</span>';

    var boxes = document.createElement('div');
    boxes.style.cssText = 'display:flex;gap:12px;align-items:center;';
    var hBox = document.createElement('div');
    hBox.className = 'input-display-box small';
    hBox.style.cursor = 'pointer';
    hBox.innerHTML = '<span id="el-h">?</span><span class="suffix">小时</span>';
    var mBox = document.createElement('div');
    mBox.className = 'input-display-box small';
    mBox.style.cursor = 'pointer';
    mBox.style.borderColor = '#d6c6ae';
    mBox.innerHTML = '<span id="el-m">0</span><span class="suffix">分</span>';
    boxes.appendChild(hBox); boxes.appendChild(mBox);

    var kp = UI.createKeypad({
      compact: true,
      allowDot: false,
      onChange: function (v) {
        if (active === 'h') { hv = v; hBox.querySelector('#el-h').textContent = v || '?'; }
        else { mv = v; mBox.querySelector('#el-m').textContent = v || '0'; }
      },
      onSubmit: function () {
        var uh = Number(hv || 0);
        var um = Number(mv || 0);
        if (hv === '' && mv === '') { UI.toast('请先输入经过的时间哦～'); return; }
        var ok = uh === q.answer.h && um === q.answer.m;
        ctx.submit(ok, uh + '小时' + um + '分');
      }
    });

    function switchTo(target) {
      active = target;
      hBox.style.borderColor = target === 'h' ? 'var(--sky)' : '#d6c6ae';
      mBox.style.borderColor = target === 'm' ? 'var(--sky)' : '#d6c6ae';
      kp.setValue(target === 'h' ? hv : mv);
    }
    hBox.onclick = function () { MQ.audio.sfxClick(); switchTo('h'); };
    mBox.onclick = function () { MQ.audio.sfxClick(); switchTo('m'); };

    left.appendChild(board);
    left.appendChild(boxes);
    wrap.appendChild(left);
    wrap.appendChild(kp);
    body.appendChild(wrap);
  }

  // Boss：钟楼大修（三步连环题）
  function renderClockBoss(body, q, ctx) {
    var pickedType = null;
    var pickedDays = null;
    var pickedWeek = null;
    var totalVal = '';

    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:10px;width:100%;align-items:center;';

    var banner = document.createElement('div');
    banner.className = 'boss-banner';
    var owl = UI.createSprite('boss_owl', '');
    owl.style.cssText = 'width:68px;height:68px;flex-shrink:0;';
    var bt = document.createElement('div');
    bt.style.cssText = 'font-weight:900;font-size:17px;';
    bt.textContent = '猫头鹰馆长：「' + q.year + '年，从 ' + q.startDate + '（' + q.startWeekday + '）修到 ' + q.endDate + '，连闯三步才算修好大钟！」';
    banner.appendChild(owl); banner.appendChild(bt);

    var steps = document.createElement('div');
    steps.className = 'boss-steps';

    // Step 1
    var s1 = document.createElement('div');
    s1.className = 'boss-step';
    s1.innerHTML = '<h4>第1步：' + q.year + '年是？</h4>';
    var bC = makeToggleBtn('平年', function () { pickedType = 'common'; sync(); });
    var bL = makeToggleBtn('闰年', function () { pickedType = 'leap'; sync(); });
    bC.style.fontSize = bL.style.fontSize = '18px';
    bC.style.padding = bL.style.padding = '8px 18px';
    var r1 = document.createElement('div'); r1.style.cssText = 'display:flex;gap:8px;';
    r1.appendChild(bC); r1.appendChild(bL);
    s1.appendChild(r1);

    // Step 2
    var s2 = document.createElement('div');
    s2.className = 'boss-step';
    s2.innerHTML = '<h4>第2步：这一年2月有？</h4>';
    var b28 = makeToggleBtn('28天', function () { pickedDays = 28; sync(); });
    var b29 = makeToggleBtn('29天', function () { pickedDays = 29; sync(); });
    b28.style.fontSize = b29.style.fontSize = '18px';
    b28.style.padding = b29.style.padding = '8px 18px';
    var r2 = document.createElement('div'); r2.style.cssText = 'display:flex;gap:8px;';
    r2.appendChild(b28); r2.appendChild(b29);
    s2.appendChild(r2);

    // Step 3
    var s3 = document.createElement('div');
    s3.className = 'boss-step';
    s3.style.maxWidth = '380px';
    s3.innerHTML = '<h4>第3步：一共修几天（含首尾）？</h4>';
    var disp = document.createElement('div');
    disp.className = 'input-display-box small';
    disp.innerHTML = '<span id="cb-d">?</span><span class="suffix">天</span>';
    var numInp = document.createElement('div');
    numInp.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:280px;';
    ['1','2','3','4','5','6','7','8','9','0','←'].forEach(function (k) {
      var kb = document.createElement('button');
      kb.className = 'kp-btn' + (k === '←' ? ' kp-del' : '');
      kb.style.cssText = 'width:40px;height:38px;font-size:18px;border-radius:10px;';
      kb.textContent = k;
      kb.onclick = function () {
        MQ.audio.sfxClick();
        if (k === '←') totalVal = totalVal.slice(0, -1);
        else if (totalVal.length < 3) totalVal += k;
        disp.querySelector('#cb-d').textContent = totalVal || '?';
      };
      numInp.appendChild(kb);
    });
    s3.appendChild(disp);
    s3.appendChild(numInp);

    // 可选：星期几
    var s4 = null;
    var wBtns = [];
    if (q.askWeek) {
      s4 = document.createElement('div');
      s4.className = 'boss-step';
      s4.innerHTML = '<h4>加分关：' + q.endDate + '是？</h4>';
      var wg = document.createElement('div');
      wg.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;justify-content:center;';
      G.WEEKDAYS.forEach(function (w) {
        var wb = document.createElement('button');
        wb.className = 'choice-btn';
        wb.style.cssText = 'padding:5px 9px;font-size:14px;border-radius:12px;';
        wb.textContent = w.replace('星期', '周');
        wb.onclick = function () { MQ.audio.sfxClick(); pickedWeek = w; sync(); };
        wBtns.push({ el: wb, val: w });
        wg.appendChild(wb);
      });
      s4.appendChild(wg);
    }

    function sync() {
      bC.classList.toggle('selected', pickedType === 'common');
      bL.classList.toggle('selected', pickedType === 'leap');
      b28.classList.toggle('selected', pickedDays === 28);
      b29.classList.toggle('selected', pickedDays === 29);
      wBtns.forEach(function (o) { o.el.classList.toggle('selected', pickedWeek === o.val); });
    }

    var okBtn = document.createElement('button');
    okBtn.className = 'btn btn-mint';
    okBtn.textContent = '修好大钟，提交检查 ✓';
    okBtn.onclick = function () {
      if (!pickedType || !pickedDays || totalVal === '' || (q.askWeek && !pickedWeek)) {
        UI.toast('请把每一步都填完再提交哦～');
        return;
      }
      var ok = pickedType === q.answer.type
        && pickedDays === q.answer.febDays
        && Number(totalVal) === q.answer.totalDays
        && (!q.askWeek || pickedWeek === q.answer.endWeekday);
      ctx.submit(ok, totalVal + '天' + (pickedWeek ? ('/' + pickedWeek) : ''));
    };

    steps.appendChild(s1); steps.appendChild(s2); steps.appendChild(s3);
    if (s4) steps.appendChild(s4);
    wrap.appendChild(banner);
    wrap.appendChild(steps);
    wrap.appendChild(okBtn);
    body.appendChild(wrap);
  }

  MQ.clock = { renderSpecial: renderClockSpecial };
})(window);
