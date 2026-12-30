/* 热闹集市特殊题型（价签排序、竖式小数、找零大师、小熊购物混合运算、集市大采购Boss） */
(function (root) {
  'use strict';

  var MQ = root.MQ = root.MQ || {};
  var G = root.MQ_GEN;
  var UI = MQ.ui;

  function renderMarketSpecial(body, q, ctx) {
    if (q.mode === 'sort-prices') {
      renderSortPrices(body, q, ctx);
    } else if (q.mode === 'vertical-decimal') {
      renderVerticalDecimal(body, q, ctx);
    } else if (q.mode === 'make-change') {
      renderMakeChange(body, q, ctx);
    } else if (q.mode === 'mixed-op') {
      renderMixedOp(body, q, ctx);
    } else if (q.mode === 'market-boss') {
      renderMarketBoss(body, q, ctx);
    } else {
      return false;
    }
    return true;
  }

  // 2. 价签从小到大排队（支持拖拽 + 点击放入空槽）
  function renderSortPrices(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'sort-layout';

    var tray = document.createElement('div');
    tray.className = 'card-tray';
    tray.dataset.slot = 'tray';

    var slotsRow = document.createElement('div');
    slotsRow.className = 'price-slots';
    var slotEls = [];
    var targets = [tray];
    for (var i = 0; i < 4; i++) {
      var sl = document.createElement('div');
      sl.className = 'price-slot';
      sl.dataset.slot = String(i);
      sl.innerHTML = '<span class="slot-idx">第' + (i + 1) + '便宜</span>';
      slotEls.push(sl);
      targets.push(sl);
      slotsRow.appendChild(sl);
    }

    var selected = null;
    function placeInSlot(chip, targetSlot) {
      MQ.audio.sfxDrop();
      if (targetSlot === tray) {
        tray.appendChild(chip);
      } else {
        var existing = targetSlot.querySelector('.drag-chip');
        if (existing && existing !== chip) tray.appendChild(existing);
        targetSlot.appendChild(chip);
      }
      chip.classList.remove('active');
      if (selected === chip) selected = null;
    }

    q.items.forEach(function (it) {
      var chip = document.createElement('div');
      chip.className = 'drag-chip';
      chip.textContent = it.text;
      chip.dataset.cents = String(it.cents);
      UI.makeDraggable(
        chip,
        targets,
        function (el, t) { placeInSlot(el, t); },
        function (el) {
          MQ.audio.sfxClick();
          // 若在槽内再次点击，放回托盘；否则寻找第一个空槽放入
          if (el.parentElement !== tray) {
            placeInSlot(el, tray);
          } else {
            var empty = slotEls.find(function (s) { return !s.querySelector('.drag-chip'); });
            if (empty) placeInSlot(el, empty);
          }
        }
      );
      tray.appendChild(chip);
    });

    var okBtn = document.createElement('button');
    okBtn.className = 'btn btn-mint btn-lg';
    okBtn.textContent = '排好队啦，检查 ✓';
    okBtn.onclick = function () {
      var picked = slotEls.map(function (s) {
        var c = s.querySelector('.drag-chip');
        return c ? Number(c.dataset.cents) : null;
      });
      if (picked.some(function (v) { return v === null; })) {
        UI.toast('要把 4 张价签都放进槽位哦～');
        return;
      }
      var allOk = picked.every(function (v, idx) { return v === q.answer[idx]; });
      ctx.submit(allOk, picked.map(function (v) { return G.formatCents(v); }).join(' < '));
    };

    wrap.appendChild(tray);
    wrap.appendChild(slotsRow);
    wrap.appendChild(okBtn);
    body.appendChild(wrap);
  }

  // 3. 存零用钱（小数竖式加减）
  function renderVerticalDecimal(body, q, ctx) {
    var wrap = document.createElement('div');
    wrap.className = 'vertical-layout';

    var board = document.createElement('div');
    board.className = 'vertical-board';
    board.innerHTML = ''
      + '<div class="v-row">' + q.aStr + '</div>'
      + '<div class="v-row"><span class="v-op">' + (q.op === '-' ? '−' : '+') + '</span>' + q.bStr + '</div>'
      + '<div class="v-line"></div>'
      + '<div class="v-row v-ans" id="vd-ans">?</div>';

    var ansEl = board.querySelector('#vd-ans');
    var kp = UI.createKeypad({
      allowDot: true,
      onChange: function (v) { ansEl.textContent = v || '?'; },
      onSubmit: function (v) {
        if (v === '' || Number.isNaN(Number(v))) {
          UI.toast('请先输入答案哦～');
          return;
        }
        var ok = Math.round(Number(v) * 100) === Math.round(Number(q.answer) * 100);
        ctx.submit(ok, v);
      }
    });

    wrap.appendChild(board);
    wrap.appendChild(kp);
    body.appendChild(wrap);
  }

  // 4. 找零大师（拖动或点击纸币硬币放进托盘）
  function renderMakeChange(body, q, ctx) {
    var trayItems = [];
    var wrap = document.createElement('div');
    wrap.className = 'change-layout';

    var top = document.createElement('div');
    top.className = 'change-top';
    q.items.forEach(function (it) {
      var c = document.createElement('div');
      c.className = 'receipt-chip';
      c.textContent = it.name + ' ' + G.formatCents(it.cents, it.cents % 100 === 0 ? 0 : 1) + '元';
      top.appendChild(c);
    });
    var paid = document.createElement('div');
    paid.className = 'receipt-chip';
    paid.style.background = '#e8f4ff';
    paid.style.borderColor = '#7cc6fe';
    paid.textContent = '顾客付款：' + G.formatCents(q.paidCents, 0) + '元';
    top.appendChild(paid);

    var trayBox = document.createElement('div');
    trayBox.className = 'tray-box';
    var trayTip = document.createElement('div');
    trayTip.style.cssText = 'color:#469b7f;font-size:15px;font-weight:800;width:100%;text-align:center;';
    trayTip.textContent = '零钱托盘（点击或拖入下面的钱，点托盘里的钱可以放回）';
    trayBox.appendChild(trayTip);

    var palette = document.createElement('div');
    palette.className = 'money-palette';

    function renderTray() {
      trayBox.querySelectorAll('.money-item').forEach(function (n) { n.remove(); });
      trayTip.textContent = trayItems.length === 0
        ? '零钱托盘（点击或拖入下面的钱，点托盘里的钱可以放回）'
        : '托盘里已有 ' + trayItems.length + ' 张/枚零钱（点任意一个可拿走）';
      trayItems.forEach(function (d, idx) {
        var m = document.createElement('div');
        m.className = 'money-item in-tray ' + d.kind;
        m.style.background = d.color;
        m.textContent = d.label;
        m.onclick = function () {
          MQ.audio.sfxClick();
          trayItems.splice(idx, 1);
          renderTray();
        };
        trayBox.appendChild(m);
      });
    }

    q.denoms.forEach(function (d) {
      var m = document.createElement('div');
      m.className = 'money-item ' + d.kind;
      m.style.background = d.color;
      m.textContent = d.label;
      UI.makeDraggable(
        m,
        [trayBox],
        function () {
          MQ.audio.sfxDrop();
          trayItems.push(d);
          renderTray();
        },
        function () {
          MQ.audio.sfxDrop();
          trayItems.push(d);
          renderTray();
        }
      );
      palette.appendChild(m);
    });

    var btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:14px;';
    var clearBtn = document.createElement('button');
    clearBtn.className = 'btn btn-white';
    clearBtn.textContent = '清空重拿';
    clearBtn.onclick = function () { MQ.audio.sfxClick(); trayItems = []; renderTray(); };

    var okBtn = document.createElement('button');
    okBtn.className = 'btn btn-mint btn-lg';
    okBtn.textContent = '交给顾客 ✓';
    okBtn.onclick = function () {
      var sum = trayItems.reduce(function (s, d) { return s + d.value; }, 0);
      ctx.submit(sum === q.answer, G.formatCents(sum, sum % 100 === 0 ? 0 : 1) + '元');
    };
    btnRow.appendChild(clearBtn);
    btnRow.appendChild(okBtn);

    wrap.appendChild(top);
    wrap.appendChild(trayBox);
    wrap.appendChild(palette);
    wrap.appendChild(btnRow);
    body.appendChild(wrap);
  }

  // 5. 小熊购物（先选综合算式，再算结果）
  function renderMixedOp(body, q, ctx) {
    var pickedExpr = null;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:28px;width:100%;';

    var left = document.createElement('div');
    left.style.cssText = 'display:flex;flex-direction:column;gap:10px;align-items:center;';
    var lb = document.createElement('div');
    lb.style.cssText = 'font-size:17px;font-weight:900;color:#7a5c46;';
    lb.textContent = '第1步：选出正确的综合算式';
    var cg = document.createElement('div');
    cg.className = 'choice-grid';
    cg.style.gridTemplateColumns = 'repeat(2, minmax(175px, 210px))';
    var exprBtns = [];
    q.choices.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'choice-btn';
      b.style.fontSize = '21px';
      b.style.padding = '14px 12px';
      b.textContent = c;
      b.onclick = function () {
        MQ.audio.sfxClick();
        pickedExpr = c;
        exprBtns.forEach(function (x) { x.classList.toggle('selected', x === b); });
      };
      exprBtns.push(b);
      cg.appendChild(b);
    });
    left.appendChild(lb);
    left.appendChild(cg);

    var right = document.createElement('div');
    right.style.cssText = 'display:flex;flex-direction:column;gap:8px;align-items:center;';
    var rb = document.createElement('div');
    rb.style.cssText = 'font-size:17px;font-weight:900;color:#7a5c46;';
    rb.textContent = '第2步：算出得数';
    var disp = document.createElement('div');
    disp.className = 'input-display-box small';
    disp.innerHTML = '<span id="mo-v">?</span>';
    var kp = UI.createKeypad({
      compact: true,
      allowDot: false,
      onChange: function (v) { disp.querySelector('#mo-v').textContent = v || '?'; },
      onSubmit: function (v) {
        if (!pickedExpr) { UI.toast('先在左边选一个综合算式哦～'); return; }
        if (v === '') { UI.toast('请在右边输入算出多少呀～'); return; }
        var ok = pickedExpr === q.answer.expr && Number(v) === q.answer.value;
        ctx.submit(ok, pickedExpr + '=' + v);
      }
    });
    right.appendChild(rb);
    right.appendChild(disp);
    right.appendChild(kp);

    wrap.appendChild(left);
    wrap.appendChild(right);
    body.appendChild(wrap);
  }

  // Boss：集市大采购
  function renderMarketBoss(body, q, ctx) {
    var pickedIds = [];
    var activeField = 'sum';
    var sumVal = '';
    var chgVal = '';

    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:10px;width:100%;align-items:center;';

    var banner = document.createElement('div');
    banner.className = 'boss-banner';
    var bear = UI.createSprite('boss_bear', '');
    bear.style.cssText = 'width:64px;height:64px;flex-shrink:0;';
    var bt = document.createElement('div');
    bt.style.cssText = 'font-weight:900;font-size:16px;';
    bt.textContent = '小熊老板：预算 ' + G.formatCents(q.budgetCents, 0) + '元，挑 ' + q.pickCount + ' 件不同商品（必买 ' + q.mustName + '），不能超预算！';
    banner.appendChild(bear); banner.appendChild(bt);

    var goodsGrid = document.createElement('div');
    goodsGrid.className = 'goods-grid';
    q.goods.forEach(function (g) {
      var card = document.createElement('div');
      card.className = 'goods-card';
      card.innerHTML = (g.id === q.mustId ? '<span class="must-tag">必买</span>' : '')
        + '<div class="g-emoji">' + g.emoji + '</div>'
        + '<div class="g-name">' + g.name + '</div>'
        + '<div class="g-price">' + G.formatCents(g.cents, g.cents % 100 === 0 ? 0 : 1) + '元</div>';
      card.onclick = function () {
        MQ.audio.sfxClick();
        var idx = pickedIds.indexOf(g.id);
        if (idx >= 0) {
          pickedIds.splice(idx, 1);
          card.classList.remove('picked');
        } else if (pickedIds.length < q.pickCount) {
          pickedIds.push(g.id);
          card.classList.add('picked');
        } else {
          UI.toast('最多只能挑 ' + q.pickCount + ' 件哦，先取消一件再换吧～');
        }
      };
      goodsGrid.appendChild(card);
    });

    var bottom = document.createElement('div');
    bottom.style.cssText = 'display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center;';

    var sumBox = document.createElement('div');
    sumBox.className = 'input-display-box small';
    sumBox.style.cursor = 'pointer';
    sumBox.innerHTML = '<span style="font-size:14px;color:#7a5c46;">总价</span><span id="mb-sum">?</span><span class="suffix">元</span>';

    var chgBox = document.createElement('div');
    chgBox.className = 'input-display-box small';
    chgBox.style.cursor = 'pointer';
    chgBox.style.borderColor = '#d6c6ae';
    chgBox.innerHTML = '<span style="font-size:14px;color:#7a5c46;">找零</span><span id="mb-chg">?</span><span class="suffix">元</span>';

    var miniKeys = document.createElement('div');
    miniKeys.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;max-width:320px;justify-content:center;';
    ['1','2','3','4','5','6','7','8','9','0','.','←'].forEach(function (k) {
      var kb = document.createElement('button');
      kb.className = 'kp-btn' + (k === '←' ? ' kp-del' : '');
      kb.style.cssText = 'width:44px;height:40px;font-size:19px;border-radius:10px;';
      kb.textContent = k;
      kb.onclick = function () {
        MQ.audio.sfxClick();
        var cur = activeField === 'sum' ? sumVal : chgVal;
        if (k === '←') cur = cur.slice(0, -1);
        else if (k === '.') { if (cur.indexOf('.') < 0) cur = cur === '' ? '0.' : cur + '.'; }
        else if (cur.length < 6) cur += k;
        if (activeField === 'sum') { sumVal = cur; sumBox.querySelector('#mb-sum').textContent = cur || '?'; }
        else { chgVal = cur; chgBox.querySelector('#mb-chg').textContent = cur || '?'; }
      };
      miniKeys.appendChild(kb);
    });

    sumBox.onclick = function () {
      activeField = 'sum';
      sumBox.style.borderColor = 'var(--sky)';
      chgBox.style.borderColor = '#d6c6ae';
    };
    chgBox.onclick = function () {
      activeField = 'chg';
      chgBox.style.borderColor = 'var(--sky)';
      sumBox.style.borderColor = '#d6c6ae';
    };

    var okBtn = document.createElement('button');
    okBtn.className = 'btn btn-mint';
    okBtn.textContent = '结账提交 ✓';
    okBtn.onclick = function () {
      if (pickedIds.length !== q.pickCount) {
        UI.toast('请先在货架挑满 ' + q.pickCount + ' 件商品哦～');
        return;
      }
      if (pickedIds.indexOf(q.mustId) < 0) {
        UI.toast('别忘了必买品：' + q.mustName + '！');
        return;
      }
      var realSum = pickedIds.reduce(function (s, id) {
        var item = q.goods.find(function (x) { return x.id === id; });
        return s + (item ? item.cents : 0);
      }, 0);
      if (realSum > q.budgetCents) {
        UI.toast('哇，超预算啦（' + G.formatCents(realSum, realSum % 100 === 0 ? 0 : 1) + '元 > ' + G.formatCents(q.budgetCents, 0) + '元），换个便宜点的试试！');
        return;
      }
      if (sumVal === '' || chgVal === '') {
        UI.toast('请把「总价」和「找零」都算出来填好哦～');
        return;
      }
      var realChg = q.budgetCents - realSum;
      var ok = Math.round(Number(sumVal) * 100) === realSum && Math.round(Number(chgVal) * 100) === realChg;
      ctx.submit(ok, '总价' + sumVal + ' / 找零' + chgVal);
    };

    bottom.appendChild(sumBox);
    bottom.appendChild(chgBox);
    bottom.appendChild(miniKeys);
    bottom.appendChild(okBtn);

    wrap.appendChild(banner);
    wrap.appendChild(goodsGrid);
    wrap.appendChild(bottom);
    body.appendChild(wrap);
  }

  MQ.market = { renderSpecial: renderMarketSpecial };
})(window);
