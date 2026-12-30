/* 主控制器：路由（hash）、存档（mq_v1_）、动态难度回合制、期末冲刺、贴纸图鉴、家长面板、防沉迷提醒 */
(function (root) {
  'use strict';

  var MQ = root.MQ = root.MQ || {};
  var G = root.MQ_GEN;
  var UI = MQ.ui;

  var STORE_KEY = 'mq_v1_state';
  var DEFAULT_EXAM = '2027-01-19';

  var STICKERS = [
    { id: 's1', emoji: '🦊', name: '探险橙橙', desc: '首次完成任意 1 关' },
    { id: 's2', emoji: '📅', name: '日历达人', desc: '大月小月拿满 3★' },
    { id: 's3', emoji: '🔍', name: '闰年侦探', desc: '通关闰年小侦探' },
    { id: 's4', emoji: '🕰️', name: '钟表匠人', desc: '通关拨钟塔' },
    { id: 's5', emoji: '🦉', name: '猫头鹰徽章', desc: '击败钟楼 Boss' },
    { id: 's6', emoji: '🏷️', name: '价签小能手', desc: '通关水果店价签' },
    { id: 's7', emoji: '💰', name: '金牌收银员', desc: '找零大师拿 2★ 以上' },
    { id: 's8', emoji: '🧮', name: '小熊算盘', desc: '通关小熊购物' },
    { id: 's9', emoji: '🐻', name: '集市之星', desc: '击败集市 Boss' },
    { id: 's10', emoji: '🔥', name: '冲刺小火苗', desc: '完成 1 次期末冲刺' },
    { id: 's11', emoji: '🌟', name: '十星闪耀', desc: '累计获得 10 颗星星' },
    { id: 's12', emoji: '👑', name: '数学小状元', desc: '累计获得 24 颗星星' },
    { id: 's13', emoji: '⚙️', name: '工坊小学徒', desc: '通关乘除工坊任意 1 关' },
    { id: 's14', emoji: '🧩', name: '拆分小能手', desc: '点子图拆分器拿 2★ 以上' },
    { id: 's15', emoji: '🐿️', name: '松鼠工程徽章', desc: '击败乘除工坊 Boss' },
    { id: 's16', emoji: '📐', name: '直角小卫士', desc: '通关角的识别站' },
    { id: 's17', emoji: '👀', name: '火眼观察家', desc: '通关多角度观察台' },
    { id: 's18', emoji: '🐲', name: '城堡建筑徽章', desc: '击败图形城堡 Boss' }
  ];

  var ZONE_META = {
    clock: {
      title: '🕰️ 钟楼小镇',
      desc: '北师大版 · 综合实践「探索年月日的秘密」｜先过 4 关解锁猫头鹰 Boss',
      bossSprite: 'boss_owl'
    },
    market: {
      title: '🛒 热闹集市',
      desc: '北师大版 · 第七单元「认识小数」+ 第三单元「大数加减」+ 第一单元「混合运算」｜先过 4 关解锁小熊 Boss',
      bossSprite: 'boss_bear'
    },
    workshop: {
      title: '⚙️ 乘除工坊',
      desc: '北师大版 · 第六单元「乘除法的应用」+ 第二单元「测量（二）」+ 搭配中的学问｜先过 4 关解锁松鼠 Boss',
      bossSprite: 'boss_squirrel'
    },
    castle: {
      title: '🏰 图形城堡',
      desc: '北师大版 · 第五单元「认识图形」+ 第四单元「我们生活的空间」+ 第八单元「调查与记录」｜先过 4 关解锁小龙 Boss',
      bossSprite: 'boss_dragon'
    }
  };

  var PRAISE_CLIPS = ['praise_1.mp3', 'praise_2.mp3', 'praise_3.mp3', 'praise_4.mp3', 'praise_5.mp3'];
  var ENCOURAGE_CLIPS = ['encourage_1.mp3', 'encourage_2.mp3', 'encourage_3.mp3'];

  function loadState() {
    var base = {
      coins: 0,
      stars: {},
      stats: {},
      wrongLog: [],
      stickers: {},
      streakDates: [],
      settings: { voice: true, limitMin: 20, examDate: DEFAULT_EXAM }
    };
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      return Object.assign(base, parsed, { settings: Object.assign(base.settings, parsed.settings || {}) });
    } catch (e) {
      return base;
    }
  }

  var state = loadState();
  MQ.audio.setVoiceEnabled(state.settings.voice !== false);

  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  MQ.getState = function () { return state; };
  MQ.saveSettings = function (patch) {
    state.settings = Object.assign(state.settings, patch || {});
    persist();
  };

  // ---------------- 游玩时长防沉迷提醒 ----------------
  var sessionStart = Date.now();
  var restShown = false;
  setInterval(function () {
    if (restShown) return;
    var limit = Math.max(5, Number(state.settings.limitMin || 20));
    var elapsedMin = (Date.now() - sessionStart) / 60000;
    if (elapsedMin >= limit) {
      restShown = true;
      MQ.audio.playClip('rest.mp3');
      UI.showModal(
        '<div style="font-size:64px;">👀🍵</div>'
        + '<h2>该休息一下啦！</h2>'
        + '<p>你已经认真闯关 ' + limit + ' 分钟啦！<br>站起来看看窗外远处的风景，喝口温水再继续吧～</p>'
        + '<button class="btn btn-mint btn-lg" id="btn-rest-ok">好呀，休息好再继续</button>',
        function (layer) {
          layer.querySelector('#btn-rest-ok').onclick = function () {
            sessionStart = Date.now();
            restShown = false;
            UI.hideModal();
          };
        }
      );
    }
  }, 15000);

  // ---------------- 统计与贴纸 ----------------
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function daysToExam() {
    var target = state.settings.examDate || DEFAULT_EXAM;
    var p = target.split('-').map(Number);
    var t = Date.UTC(p[0], p[1] - 1, p[2]);
    var now = new Date();
    var n = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(0, Math.round((t - n) / 86400000));
  }

  function totalStars() {
    return Object.keys(state.stars).reduce(function (s, k) { return s + (state.stars[k] || 0); }, 0);
  }

  function zoneStars(zone) {
    return G.LEVEL_LIST.filter(function (l) { return l.zone === zone; })
      .reduce(function (s, l) { return s + (state.stars[l.id] || 0); }, 0);
  }

  function zoneClearedCount(zone) {
    return G.LEVEL_LIST.filter(function (l) { return l.zone === zone && !l.boss && (state.stars[l.id] || 0) >= 1; }).length;
  }

  function recordResult(tag, ok, qText, userAns, hint) {
    if (!state.stats[tag]) state.stats[tag] = { ok: 0, total: 0 };
    state.stats[tag].total += 1;
    if (ok) state.stats[tag].ok += 1;
    else {
      state.wrongLog.unshift({
        ts: todayStr(),
        tag: tag,
        q: String(qText).slice(0, 80),
        userAns: String(userAns || ''),
        hint: String(hint || '').slice(0, 90)
      });
      if (state.wrongLog.length > 40) state.wrongLog.length = 40;
    }
    persist();
  }

  function checkStickers() {
    var newly = [];
    function unlock(id, cond) {
      if (cond && !state.stickers[id]) {
        state.stickers[id] = true;
        var st = STICKERS.find(function (x) { return x.id === id; });
        if (st) newly.push(st);
      }
    }
    var st = state.stars;
    var ts = totalStars();
    unlock('s1', Object.keys(st).some(function (k) { return st[k] >= 1; }));
    unlock('s2', (st['clock-1'] || 0) >= 3);
    unlock('s3', (st['clock-2'] || 0) >= 1);
    unlock('s4', (st['clock-4'] || 0) >= 1);
    unlock('s5', (st['clock-boss'] || 0) >= 1);
    unlock('s6', (st['market-1'] || 0) >= 1);
    unlock('s7', (st['market-4'] || 0) >= 2);
    unlock('s8', (st['market-5'] || 0) >= 1);
    unlock('s9', (st['market-boss'] || 0) >= 1);
    unlock('s10', state.streakDates.length >= 1);
    unlock('s11', ts >= 10);
    unlock('s12', ts >= 24);
    unlock('s13', ['workshop-1', 'workshop-2', 'workshop-3', 'workshop-4', 'workshop-5', 'workshop-6'].some(function (k) { return (st[k] || 0) >= 1; }));
    unlock('s14', (st['workshop-2'] || 0) >= 2);
    unlock('s15', (st['workshop-boss'] || 0) >= 1);
    unlock('s16', (st['castle-1'] || 0) >= 1);
    unlock('s17', (st['castle-4'] || 0) >= 1);
    unlock('s18', (st['castle-boss'] || 0) >= 1);
    if (newly.length) persist();
    return newly;
  }

  // ---------------- 路由渲染 ----------------
  var screenRoot = null;
  function clearAndMount(screen) {
    MQ.audio.stopAll();
    screenRoot.innerHTML = '';
    screenRoot.appendChild(screen);
  }

  function renderRoute() {
    var hash = (location.hash || '#home').replace(/^#/, '');
    if (hash === '' || hash === 'home') return renderHome();
    if (hash === 'map') return renderMap();
    if (hash === 'clock') return renderZone('clock');
    if (hash === 'market') return renderZone('market');
    if (hash === 'workshop') return renderZone('workshop');
    if (hash === 'castle') return renderZone('castle');
    if (hash === 'sprint') return renderSprint();
    if (hash === 'stickers') return renderStickers();
    if (hash === 'parent') return renderParentGate();
    if (G.GENERATORS[hash]) return renderLevel(hash);
    return renderHome();
  }

  // ---------------- 首页 ----------------
  function renderHome() {
    var s = document.createElement('div');
    s.className = 'screen';
    UI.appendBg(s, 'home');

    var topbar = UI.createTopbar({ title: '北师大版 · 三年级上册' });
    var parentBtn = document.createElement('button');
    parentBtn.className = 'btn btn-white btn-sm';
    parentBtn.textContent = '🔒 家长中心';
    parentBtn.onclick = function () { MQ.audio.sfxClick(); location.hash = '#parent'; };
    topbar.querySelector('.pill-group:last-child').appendChild(parentBtn);
    s.appendChild(topbar);

    var c = document.createElement('div');
    c.className = 'home-content';
    c.innerHTML = ''
      + '<div class="home-badge">✨ 第二版 · 四大奇境 28 关 · 离线畅玩 ✨</div>'
      + '<h1 class="home-title">数学奇境大冒险</h1>'
      + '<div class="home-sub">和小狐狸橙橙探索四大数学奇境，玩转三年级上册全书考点！</div>';

    var actions = document.createElement('div');
    actions.className = 'home-actions';

    var playBtn = document.createElement('button');
    playBtn.className = 'btn btn-peach btn-lg';
    playBtn.textContent = '🚀 开始冒险';
    playBtn.onclick = function () {
      MQ.audio.sfxClick();
      MQ.audio.playClip('welcome.mp3');
      location.hash = '#map';
    };

    var sprintBtn = document.createElement('button');
    sprintBtn.className = 'btn btn-sun btn-lg';
    sprintBtn.textContent = '🔥 期末冲刺';
    sprintBtn.onclick = function () { MQ.audio.sfxClick(); location.hash = '#sprint'; };

    var stickBtn = document.createElement('button');
    stickBtn.className = 'btn btn-pink';
    stickBtn.textContent = '🎨 贴纸图鉴';
    stickBtn.onclick = function () { MQ.audio.sfxClick(); location.hash = '#stickers'; };

    actions.appendChild(playBtn);
    actions.appendChild(sprintBtn);
    actions.appendChild(stickBtn);
    c.appendChild(actions);
    s.appendChild(c);

    var cd = document.createElement('div');
    cd.className = 'home-countdown';
    cd.innerHTML = '<div style="font-size:38px;">⏰</div>'
      + '<div><div style="font-size:13px;font-weight:800;color:#7a5c46;">距离期末考试还有</div>'
      + '<div><span class="days">' + daysToExam() + '</span> <span style="font-weight:900;">天</span></div></div>';
    s.appendChild(cd);

    var fox = UI.createSprite('fox_idle', 'home-fox circle-card');
    fox.style.cursor = 'pointer';
    fox.onclick = function () { MQ.audio.playClip('welcome.mp3', '欢迎来到数学奇境大冒险！'); };
    s.appendChild(fox);

    clearAndMount(s);
  }

  // ---------------- 世界地图 ----------------
  function renderMap() {
    var s = document.createElement('div');
    s.className = 'screen';
    UI.appendBg(s, 'map');
    s.appendChild(UI.createTopbar({ backHash: '#home', backLabel: '← 首页', title: '奇境世界地图 · 累计 ' + totalStars() + '★' }));

    var nodes = [
      { cls: 'clock', x: '24%', y: '34%', icon: '🕰️', label: '钟楼小镇（年月日）', stars: zoneStars('clock') + '/21 ★', hash: '#clock', clip: 'zone_clock.mp3' },
      { cls: 'market', x: '76%', y: '34%', icon: '🛒', label: '热闹集市（小数·加减·混合）', stars: zoneStars('market') + '/21 ★', hash: '#market', clip: 'zone_market.mp3' },
      { cls: 'workshop', x: '24%', y: '68%', icon: '⚙️', label: '乘除工坊（乘除·测量·搭配）', stars: zoneStars('workshop') + '/21 ★', hash: '#workshop', clip: 'zone_workshop.mp3' },
      { cls: 'castle', x: '76%', y: '68%', icon: '🏰', label: '图形城堡（图形·观察·统计）', stars: zoneStars('castle') + '/21 ★', hash: '#castle', clip: 'zone_castle.mp3' },
      { cls: 'sprint', x: '50%', y: '50%', icon: '🔥', label: '每日冲刺10题', stars: '已打卡 ' + state.streakDates.length + ' 天', hash: '#sprint' }
    ];

    nodes.forEach(function (n) {
      var el = document.createElement('div');
      el.className = 'map-node ' + n.cls;
      el.style.left = n.x;
      el.style.top = n.y;
      el.innerHTML = '<div class="map-node-badge">' + n.icon + '</div>'
        + '<div class="map-node-label">' + n.label + '</div>'
        + (n.stars ? '<div class="map-node-stars">' + n.stars + '</div>' : '');
      el.onclick = function () {
        MQ.audio.sfxClick();
        if (n.hash) {
          if (n.clip) MQ.audio.playClip(n.clip);
          location.hash = n.hash;
        }
      };
      s.appendChild(el);
    });

    UI.renderMascotBar(s, 'idle', '四个奇境都开放啦！想去钟楼、集市、乘除工坊，还是图形城堡冒险呢？');
    clearAndMount(s);
  }

  // ---------------- 区域关卡列表 ----------------
  function renderZone(zone) {
    var s = document.createElement('div');
    s.className = 'screen';
    UI.appendBg(s, zone);

    var zm = ZONE_META[zone] || ZONE_META.clock;
    var title = zm.title;
    var desc = zm.desc;

    s.appendChild(UI.createTopbar({ backHash: '#map', backLabel: '← 地图', title: title }));

    var panel = document.createElement('div');
    panel.className = 'zone-panel';
    panel.innerHTML = '<div class="zone-header"><div><h1>' + title + '</h1><p>' + desc + '</p></div>'
      + '<div class="pill" style="font-size:20px;">⭐ ' + zoneStars(zone) + ' / 21</div></div>';

    var grid = document.createElement('div');
    grid.className = 'level-grid';
    var cleared = zoneClearedCount(zone);

    G.LEVEL_LIST.filter(function (l) { return l.zone === zone; }).forEach(function (l) {
      var locked = l.boss && cleared < 4;
      var card = document.createElement('div');
      card.className = 'level-card' + (l.boss ? ' boss' : '') + (locked ? ' locked' : '');
      var st = state.stars[l.id] || 0;
      if (l.boss) {
        var bossWrap = UI.createSprite(zm.bossSprite, '');
        bossWrap.style.cssText = 'width:110px;height:110px;flex-shrink:0;';
        card.appendChild(bossWrap);
        var info = document.createElement('div');
        info.innerHTML = '<div class="level-num">守关 Boss</div>'
          + '<div class="level-title" style="font-size:26px;">' + l.title + '</div>'
          + '<div style="font-size:14px;color:#7a5c46;font-weight:700;">' + (locked ? ('再完成 ' + (4 - cleared) + ' 关即可挑战 Boss！') : '综合连环题，赢取专属徽章！') + '</div>'
          + '<div class="level-stars">' + UI.starsText(st) + '</div>';
        card.appendChild(info);
      } else {
        card.innerHTML = '<div class="level-num">第 ' + l.num + ' 关</div>'
          + '<div class="level-icon">' + l.icon + '</div>'
          + '<div class="level-title">' + l.title + '</div>'
          + '<div class="level-stars">' + UI.starsText(st) + '</div>';
      }
      card.onclick = function () {
        MQ.audio.sfxClick();
        if (locked) {
          UI.toast('先在前面任意 4 关拿到 1★，就能解锁 Boss 啦！');
          return;
        }
        MQ.audio.playClip(l.audio);
        location.hash = '#' + l.id;
      };
      grid.appendChild(card);
    });

    panel.appendChild(grid);
    s.appendChild(panel);
    clearAndMount(s);
  }

  // ---------------- 关卡主引擎（自适应难度 3 档 / 8 回合） ----------------
  function renderLevel(levelId, sprintOpts) {
    var meta = G.LEVEL_LIST.find(function (l) { return l.id === levelId; });
    var isSprint = !!sprintOpts;
    var zone = isSprint ? 'home' : meta.zone;
    var totalRounds = isSprint ? sprintOpts.questions.length : (meta.boss ? 5 : 8);

    var round = 0;
    var tier = 1;
    var streakOk = 0;
    var score = 0;
    var history = [];
    var lockedRound = false;
    var retryMode = false;
    var currentQ = null;

    var s = document.createElement('div');
    s.className = 'screen';
    UI.appendBg(s, zone === 'home' ? 'market' : zone);

    var topbar = UI.createTopbar({
      backHash: isSprint ? '#map' : '#' + zone,
      backLabel: isSprint ? '← 退出冲刺' : '← 关卡列表',
      title: isSprint ? '🔥 期末冲刺每日10题' : (meta.icon + ' ' + meta.title),
      onRead: function () { if (currentQ) MQ.audio.speak(currentQ.prompt); }
    });
    s.appendChild(topbar);

    var wrap = document.createElement('div');
    wrap.className = 'play-wrap';
    var card = document.createElement('div');
    card.className = 'play-card';
    wrap.appendChild(card);
    s.appendChild(wrap);
    clearAndMount(s);

    function nextQuestion(forced) {
      lockedRound = false;
      if (isSprint) {
        currentQ = sprintOpts.questions[round];
      } else {
        currentQ = forced || G.generate(levelId, tier);
      }
      renderQuestion();
    }

    function renderQuestion() {
      card.innerHTML = '';

      var qh = document.createElement('div');
      qh.className = 'q-header';
      var dots = document.createElement('div');
      dots.className = 'round-dots';
      for (var i = 0; i < totalRounds; i++) {
        var d = document.createElement('div');
        d.className = 'round-dot' + (history[i] === true ? ' ok' : (history[i] === false ? ' bad' : (i === round ? ' cur' : '')));
        dots.appendChild(d);
      }

      var tb = document.createElement('div');
      tb.className = 'tier-badge' + (currentQ.tier === 2 ? ' t2' : (currentQ.tier === 3 ? ' t3' : ''));
      tb.textContent = retryMode ? '同类巩固' : ('难度 ' + currentQ.tier + ' 档');

      var prompt = document.createElement('div');
      prompt.className = 'q-prompt';
      prompt.textContent = currentQ.prompt;

      qh.appendChild(dots);
      qh.appendChild(prompt);
      qh.appendChild(tb);
      card.appendChild(qh);

      var body = document.createElement('div');
      body.className = 'play-body';
      card.appendChild(body);

      var ctx = { submit: handleSubmit };
      var handled = false;
      if (MQ.clock && MQ.clock.renderSpecial) handled = MQ.clock.renderSpecial(body, currentQ, ctx);
      if (!handled && MQ.market && MQ.market.renderSpecial) handled = MQ.market.renderSpecial(body, currentQ, ctx);
      if (!handled && MQ.workshop && MQ.workshop.renderSpecial) handled = MQ.workshop.renderSpecial(body, currentQ, ctx);
      if (!handled && MQ.castle && MQ.castle.renderSpecial) handled = MQ.castle.renderSpecial(body, currentQ, ctx);
      if (!handled) {
        if (currentQ.mode === 'choice') renderChoiceBody(body, currentQ, ctx);
        else renderInputBody(body, currentQ, ctx);
      }

      UI.renderMascotBar(s, retryMode ? 'think' : 'idle', retryMode ? '再来一道同类型的巩固题，这次一定没问题！' : '仔细看题目，不会可以点右上角🔊听我读给你哦～');
    }

    function renderChoiceBody(body, q, ctx) {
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
      body.appendChild(grid);
    }

    function renderInputBody(body, q, ctx) {
      var row = document.createElement('div');
      row.className = 'input-row';
      var disp = document.createElement('div');
      disp.className = 'input-display-box';
      disp.innerHTML = '<span id="inp-val">?</span>' + (q.inputSuffix ? '<span class="suffix">' + q.inputSuffix + '</span>' : '');
      var kp = UI.createKeypad({
        allowDot: q.inputKind === 'decimal',
        onChange: function (v) { disp.querySelector('#inp-val').textContent = v || '?'; },
        onSubmit: function (v) {
          if (v === '') { UI.toast('请先输入答案再提交哦～'); return; }
          var ok = q.inputKind === 'decimal'
            ? (Math.round(Number(v) * 100) === Math.round(Number(q.answer) * 100))
            : (String(Number(v)) === String(Number(q.answer)));
          ctx.submit(ok, v);
        }
      });
      row.appendChild(disp);
      row.appendChild(kp);
      body.appendChild(row);
    }

    function handleSubmit(isOk, userAns) {
      if (lockedRound) return;
      lockedRound = true;

      if (!retryMode) {
        recordResult(currentQ.tag, isOk, currentQ.prompt, userAns, currentQ.hint);
      }

      var hb = document.createElement('div');
      hb.className = 'hint-box' + (isOk ? ' ok' : '');

      if (isOk) {
        MQ.audio.sfxCorrect();
        var coinGain = retryMode ? 3 : 5 + tier * 2;
        state.coins += coinGain;
        persist();
        UI.updateHudCoins();
        if (!retryMode) {
          history[round] = true;
          score += 1;
          streakOk += 1;
          if (streakOk >= 2 && tier < 3) { tier += 1; streakOk = 0; }
        }
        hb.textContent = '🎉 答对啦！+' + coinGain + ' 金币！' + (streakOk === 0 && !retryMode && tier > 1 ? '（太厉害，难度升级！）' : '');
        card.appendChild(hb);
        UI.renderMascotBar(s, 'cheer', '哇塞，真棒！给你点赞！');
        MQ.audio.playClip(PRAISE_CLIPS[Math.floor(Math.random() * PRAISE_CLIPS.length)]);
        retryMode = false;
        setTimeout(function () {
          round += 1;
          if (round >= totalRounds) finishLevel();
          else nextQuestion();
        }, 1150);
      } else {
        MQ.audio.sfxWrong();
        streakOk = 0;
        if (!isSprint && tier > 1) tier -= 1;
        hb.innerHTML = '💡 小提示：' + currentQ.hint + ' ';
        var btn = document.createElement('button');
        btn.className = 'btn btn-peach btn-sm';
        btn.style.marginLeft = '10px';
        if (!retryMode && !isSprint) {
          btn.textContent = '再练一题同类题 →';
          btn.onclick = function () {
            retryMode = true;
            nextQuestion(G.generate(levelId, tier));
          };
        } else {
          btn.textContent = '继续下一题 →';
          btn.onclick = function () {
            if (!retryMode) history[round] = false;
            retryMode = false;
            round += 1;
            if (round >= totalRounds) finishLevel();
            else nextQuestion();
          };
        }
        hb.appendChild(btn);
        card.appendChild(hb);
        UI.renderMascotBar(s, 'think', '没关系，看看提示再试一次，你肯定行！');
        MQ.audio.playClip(ENCOURAGE_CLIPS[Math.floor(Math.random() * ENCOURAGE_CLIPS.length)]);
      }
    }

    function finishLevel() {
      MQ.audio.sfxFanfare();
      UI.confetti();
      var rate = score / totalRounds;
      var earnedStars = rate >= 0.9 ? 3 : (rate >= 0.7 ? 2 : (rate >= 0.5 ? 1 : 0));
      var bonus = earnedStars * 10;
      state.coins += bonus;
      if (isSprint) {
        var td = todayStr();
        if (state.streakDates.indexOf(td) < 0) state.streakDates.push(td);
      } else if (earnedStars > (state.stars[levelId] || 0)) {
        state.stars[levelId] = earnedStars;
      }
      persist();
      var newStickers = checkStickers();
      var stickHtml = newStickers.length
        ? '<div style="margin-top:8px;padding:8px 16px;background:#fff4cc;border-radius:16px;font-weight:900;">🎉 解锁新贴纸：' + newStickers.map(function (x) { return x.emoji + x.name; }).join('、') + '</div>'
        : '';

      UI.showModal(
        '<div style="font-size:48px;color:#ffb800;letter-spacing:6px;">' + UI.starsText(earnedStars) + '</div>'
        + '<h2>' + (earnedStars === 3 ? '完美通关！超级小天才！' : (earnedStars >= 1 ? '闯关成功！' : '加油，再试一次！')) + '</h2>'
        + '<p>答对 <b>' + score + ' / ' + totalRounds + '</b> 题（正确率 ' + Math.round(rate * 100) + '%）<br>奖励 +' + bonus + ' 金币！</p>'
        + stickHtml
        + '<div style="display:flex;gap:12px;justify-content:center;margin-top:18px;">'
        + '<button class="btn btn-white" id="m-retry">再玩一次</button>'
        + '<button class="btn btn-mint" id="m-back">' + (isSprint ? '回地图' : '回关卡列表') + '</button></div>',
        function (layer) {
          layer.querySelector('#m-retry').onclick = function () { UI.hideModal(); renderRoute(); };
          layer.querySelector('#m-back').onclick = function () { UI.hideModal(); location.hash = isSprint ? '#map' : '#' + zone; };
        }
      );
    }

    nextQuestion();
  }

  // ---------------- 期末冲刺（每天10题，错题标签加权） ----------------
  function renderSprint() {
    var s = document.createElement('div');
    s.className = 'screen';
    UI.appendBg(s, 'home');
    s.appendChild(UI.createTopbar({ backHash: '#map', backLabel: '← 地图', title: '🔥 期末冲刺营' }));

    var wrap = document.createElement('div');
    wrap.className = 'dash-wrap';

    var calHtml = '';
    for (var i = 1; i <= 20; i++) {
      var done = i <= state.streakDates.length;
      calHtml += '<div class="cal-cell' + (done ? ' done' : '') + (i === state.streakDates.length + 1 ? ' today' : '') + '">D' + i + '</div>';
    }

    var selectedZone = 'all';
    var filterDefs = [
      { key: 'all', label: '全部4区混合' },
      { key: 'clock', label: '🕰️ 钟楼小镇' },
      { key: 'market', label: '🛒 热闹集市' },
      { key: 'workshop', label: '⚙️ 乘除工坊' },
      { key: 'castle', label: '🏰 图形城堡' }
    ];
    var filterHtml = filterDefs.map(function (f) {
      return '<button type="button" class="sprint-filter-btn' + (f.key === 'all' ? ' active' : '') + '" data-z="' + f.key + '">' + f.label + '</button>';
    }).join('');

    wrap.innerHTML = ''
      + '<div class="dash-card" style="display:flex;align-items:center;justify-content:space-between;gap:20px;">'
      + '<div><h2 style="margin:0 0 6px;font-size:30px;">⏰ 距期末考试还有 <span style="color:#e86b9d;">' + daysToExam() + '</span> 天</h2>'
      + '<p style="margin:0 0 10px;color:#7a5c46;font-weight:700;">每天 10 道特训题，可自由切换练习范围，自动多练薄弱知识点！</p>'
      + '<div class="sprint-filters">' + filterHtml + '</div></div>'
      + '<button class="btn btn-peach btn-lg" id="btn-start-sprint" style="flex-shrink:0;">立即开始今日 10 题 🚀</button></div>'
      + '<div class="dash-card"><h3 style="margin:0 0 8px;">📅 20 天打卡进度（已打卡 ' + state.streakDates.length + ' 天）</h3>'
      + '<div class="cal-grid">' + calHtml + '</div></div>';

    s.appendChild(wrap);
    wrap.querySelectorAll('.sprint-filter-btn').forEach(function (btn) {
      btn.onclick = function () {
        MQ.audio.sfxClick();
        selectedZone = btn.dataset.z;
        wrap.querySelectorAll('.sprint-filter-btn').forEach(function (x) { x.classList.remove('active'); });
        btn.classList.add('active');
      };
    });
    wrap.querySelector('#btn-start-sprint').onclick = function () {
      MQ.audio.sfxClick();
      var pool = G.LEVEL_LIST.filter(function (l) {
        return !l.boss && (selectedZone === 'all' || l.zone === selectedZone);
      });
      // 加权：正确率低于 75% 的知识点权重翻倍
      var weighted = [];
      pool.forEach(function (l) {
        weighted.push(l);
        var st = state.stats[l.tag];
        if (st && st.total >= 2 && (st.ok / st.total) < 0.75) {
          weighted.push(l);
          weighted.push(l);
        }
      });
      var qs = [];
      for (var k = 0; k < 10; k++) {
        var picked = weighted[Math.floor(Math.random() * weighted.length)];
        qs.push(G.generate(picked.id, k < 4 ? 1 : (k < 8 ? 2 : 3)));
      }
      renderLevel(null, { questions: qs });
    };

    clearAndMount(s);
  }

  // ---------------- 贴纸图鉴 ----------------
  function renderStickers() {
    var s = document.createElement('div');
    s.className = 'screen';
    UI.appendBg(s, 'home');
    s.appendChild(UI.createTopbar({ backHash: '#home', backLabel: '← 首页', title: '🎨 奇境贴纸图鉴' }));

    var wrap = document.createElement('div');
    wrap.className = 'dash-wrap';
    var unlocked = Object.keys(state.stickers).length;
    var cards = STICKERS.map(function (st) {
      var has = !!state.stickers[st.id];
      return '<div class="sticker-card' + (has ? '' : ' locked') + '">'
        + '<div class="s-emoji">' + (has ? st.emoji : '❔') + '</div>'
        + '<div class="s-name">' + (has ? st.name : '未解锁') + '</div>'
        + '<div class="s-desc">' + st.desc + '</div></div>';
    }).join('');
    wrap.innerHTML = '<div class="dash-card"><h2 style="margin:0;">已收集贴纸：' + unlocked + ' / ' + STICKERS.length + '</h2>'
      + '<div class="sticker-grid">' + cards + '</div></div>';
    s.appendChild(wrap);
    clearAndMount(s);
  }

  // ---------------- 家长中心（含算术门） ----------------
  function renderParentGate() {
    var a = 6 + Math.floor(Math.random() * 4);
    var b = 6 + Math.floor(Math.random() * 4);
    var ans = a * b;

    var s = document.createElement('div');
    s.className = 'screen';
    UI.appendBg(s, 'clock');
    s.appendChild(UI.createTopbar({ backHash: '#home', backLabel: '← 返回首页', title: '🔒 家长中心验证' }));

    var wrap = document.createElement('div');
    wrap.className = 'play-wrap';
    var card = document.createElement('div');
    card.className = 'play-card';
    card.style.maxWidth = '640px';
    card.innerHTML = '<h2 style="margin:6px 0;">请家长回答这道题进入后台</h2>'
      + '<div style="font-size:48px;font-weight:900;color:#6b4ad4;">' + a + ' × ' + b + ' = ?</div>';

    var disp = document.createElement('div');
    disp.className = 'input-display-box small';
    disp.innerHTML = '<span id="pg-v">?</span>';

    var kp = UI.createKeypad({
      compact: true,
      allowDot: false,
      onChange: function (v) { disp.querySelector('#pg-v').textContent = v || '?'; },
      onSubmit: function (v) {
        if (Number(v) === ans) {
          MQ.audio.sfxCorrect();
          renderParentDashboard();
        } else {
          MQ.audio.sfxWrong();
          UI.toast('算错啦，再算一下哦～');
        }
      }
    });
    card.appendChild(disp);
    card.appendChild(kp);
    wrap.appendChild(card);
    s.appendChild(wrap);
    clearAndMount(s);
  }

  function renderParentDashboard() {
    var s = document.createElement('div');
    s.className = 'screen';
    UI.appendBg(s, 'clock');
    s.appendChild(UI.createTopbar({ backHash: '#home', backLabel: '← 返回首页', title: '👨‍👩‍👧 家长后台' }));

    var wrap = document.createElement('div');
    wrap.className = 'dash-wrap';

    var tags = Object.keys(state.stats);
    var barsHtml = tags.length === 0
      ? '<p style="color:#7a5c46;font-weight:700;">还没有答题记录，让宝贝先去闯一关吧～</p>'
      : tags.map(function (t) {
        var st = state.stats[t];
        var pct = Math.round((st.ok / st.total) * 100);
        var cls = pct >= 80 ? '' : (pct >= 55 ? ' warn' : ' low');
        return '<div class="bar-row"><div class="bar-label">' + t + '</div>'
          + '<div class="bar-track"><div class="bar-fill' + cls + '" style="width:' + pct + '%"></div></div>'
          + '<div style="width:92px;">' + pct + '% (' + st.ok + '/' + st.total + ')</div></div>';
      }).join('');

    var wrongsHtml = state.wrongLog.length === 0
      ? '<p style="color:#7a5c46;font-weight:700;">暂无错题记录，太棒了！</p>'
      : state.wrongLog.slice(0, 12).map(function (w) {
        return '<div class="wrong-item">[' + w.ts + ' · ' + w.tag + '] ' + w.q + '<br><span style="color:#c43f3f;">孩子填了：' + w.userAns + '</span> ｜ 提示：' + w.hint + '</div>';
      }).join('');

    wrap.innerHTML = ''
      + '<div class="dash-grid-2">'
      + '<div class="dash-card"><h3 style="margin:0 0 10px;">📊 知识点掌握度</h3><div class="bars-scroll">' + barsHtml + '</div></div>'
      + '<div class="dash-card"><h3 style="margin:0 0 10px;">⚙️ 学习设置</h3>'
      + '<div style="display:flex;flex-direction:column;gap:12px;font-weight:800;">'
      + '<label>单次时长提醒上限（分钟）：<input id="set-limit" type="number" min="5" max="60" value="' + (state.settings.limitMin || 20) + '" style="width:72px;padding:6px;border-radius:10px;border:2px solid #e2cfad;font-size:16px;"></label>'
      + '<label>期末考试日期：<input id="set-exam" type="date" value="' + (state.settings.examDate || DEFAULT_EXAM) + '" style="padding:6px;border-radius:10px;border:2px solid #e2cfad;font-size:16px;"></label>'
      + '<label><input id="set-voice" type="checkbox" ' + (state.settings.voice !== false ? 'checked' : '') + '> 开启温柔女声朗读</label>'
      + '<div style="display:flex;gap:10px;"><button class="btn btn-mint btn-sm" id="btn-save-set">保存设置</button>'
      + '<button class="btn btn-white btn-sm" id="btn-reset">清空进度重置</button></div></div></div></div>'
      + '<div class="dash-card"><h3 style="margin:0 0 10px;">📝 最近错题本（' + state.wrongLog.length + ' 条）</h3><div class="wrong-list">' + wrongsHtml + '</div></div>';

    s.appendChild(wrap);
    wrap.querySelector('#btn-save-set').onclick = function () {
      var lim = Math.max(5, Math.min(60, Number(wrap.querySelector('#set-limit').value || 20)));
      var ex = wrap.querySelector('#set-exam').value || DEFAULT_EXAM;
      var vc = wrap.querySelector('#set-voice').checked;
      MQ.saveSettings({ limitMin: lim, examDate: ex, voice: vc });
      MQ.audio.setVoiceEnabled(vc);
      UI.toast('设置已保存！');
    };
    wrap.querySelector('#btn-reset').onclick = function () {
      if (confirm('确定要清空所有星星、金币和错题记录吗？')) {
        localStorage.removeItem(STORE_KEY);
        state = loadState();
        UI.toast('已重置进度');
        renderParentDashboard();
      }
    };
    clearAndMount(s);
  }

  // ---------------- 启动 ----------------
  window.addEventListener('DOMContentLoaded', function () {
    screenRoot = document.getElementById('screen-root');
    UI.fitStage();
    window.addEventListener('resize', UI.fitStage);
    window.addEventListener('orientationchange', function () { setTimeout(UI.fitStage, 120); });
    window.addEventListener('hashchange', renderRoute);
    try {
      if (sessionStorage.getItem('mq_allow_portrait') === '1') {
        document.body.classList.add('allow-portrait');
      }
    } catch (e) {}
    var forceBtn = document.getElementById('btn-force-portrait');
    if (forceBtn) {
      forceBtn.onclick = function () {
        document.body.classList.add('allow-portrait');
        try { sessionStorage.setItem('mq_allow_portrait', '1'); } catch (e) {}
        UI.fitStage();
      };
    }
    renderRoute();
  });
})(window);
