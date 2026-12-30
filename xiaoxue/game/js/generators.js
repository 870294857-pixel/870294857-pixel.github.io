/* 数学奇境大冒险 - 纯函数出题器（UMD：同时支持 Node.js 测试与浏览器 file:// 全局加载）
 * 教材基准：北师大版三年级上册数学（新版 [待核对]）
 * 金额一律使用整数「分」运算，避免浮点误差；日期一律使用 UTC Date 校验。
 */
(function (root) {
  'use strict';

  // ---------------- 基础工具 ----------------
  function randInt(rng, min, max) {
    return Math.floor(rng() * (max - min + 1)) + min;
  }

  function pick(rng, arr) {
    return arr[randInt(rng, 0, arr.length - 1)];
  }

  function shuffle(rng, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = randInt(rng, 0, i);
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function uniqueChoices(rng, correct, pool, count) {
    var seen = {};
    var out = [correct];
    seen[String(correct)] = true;
    var candidates = shuffle(rng, pool);
    for (var i = 0; i < candidates.length && out.length < count; i++) {
      var key = String(candidates[i]);
      if (!seen[key]) {
        seen[key] = true;
        out.push(candidates[i]);
      }
    }
    return shuffle(rng, out);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  // 金额格式化：分 -> 字符串
  function formatCents(cents, decimals) {
    var neg = cents < 0;
    var abs = Math.abs(Math.round(cents));
    var yuan = Math.floor(abs / 100);
    var rem = abs % 100;
    var d = decimals === undefined ? (rem % 10 === 0 ? 1 : 2) : decimals;
    var str;
    if (d === 0 && rem === 0) {
      str = String(yuan);
    } else if (d === 1 && rem % 10 === 0) {
      str = yuan + '.' + (rem / 10);
    } else {
      str = yuan + '.' + pad2(rem);
    }
    return neg ? '-' + str : str;
  }

  function centsToYJF(cents) {
    var yuan = Math.floor(cents / 100);
    var jiao = Math.floor((cents % 100) / 10);
    var fen = cents % 10;
    var parts = [];
    if (yuan > 0 || (jiao === 0 && fen === 0)) parts.push(yuan + '元');
    if (jiao > 0 || (yuan > 0 && fen > 0)) parts.push(jiao + '角');
    if (fen > 0) parts.push(fen + '分');
    return parts.join('');
  }

  // 日期工具（统一 UTC 零点，防止时区/夏令时干扰）
  var WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  }

  function daysInMonth(y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function makeUTC(y, m, d) {
    return new Date(Date.UTC(y, m - 1, d));
  }

  function daysBetweenInclusive(y1, m1, d1, y2, m2, d2) {
    var t1 = makeUTC(y1, m1, d1).getTime();
    var t2 = makeUTC(y2, m2, d2).getTime();
    return Math.round((t2 - t1) / 86400000) + 1;
  }

  function addDays(y, m, d, delta) {
    var dt = new Date(makeUTC(y, m, d).getTime() + delta * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), w: dt.getUTCDay() };
  }

  function weekdayOf(y, m, d) {
    return makeUTC(y, m, d).getUTCDay();
  }

  function monthBucket(m) {
    if (m === 2) return 'feb';
    if ([1, 3, 5, 7, 8, 10, 12].indexOf(m) >= 0) return 'big';
    return 'small';
  }

  // ---------------- 钟楼小镇 ----------------
  // 第1关：大月小月分拣
  function genClock1(tier, rng) {
    rng = rng || Math.random;
    if (tier <= 2) {
      var count = tier === 1 ? 6 : 8;
      // 确保至少包含 2 月和一个大月、一个小月，让孩子三种篮子都能练到
      var must = [2, pick(rng, [1, 3, 5, 7, 8, 10, 12]), pick(rng, [4, 6, 9, 11])];
      var rest = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(function (m) {
        return must.indexOf(m) < 0;
      }));
      var months = shuffle(rng, must.concat(rest.slice(0, count - must.length)));
      var answers = {};
      months.forEach(function (m) { answers[m] = monthBucket(m); });
      return {
        id: 'clock-1',
        tag: '大月与小月',
        mode: 'sort-months',
        tier: tier,
        prompt: '把月份卡片拖进正确的篮子里吧！',
        months: months,
        answer: answers,
        hint: '拳头口诀：一三五七八十腊（12月），三十一天永不差；四六九冬（11月）三十天，只有二月最特别（28或29天）！'
      };
    }
    // Tier 3：根据天数/特征反推月份（单选题）
    var qType = randInt(rng, 0, 2);
    if (qType === 0) {
      var isBig = randInt(rng, 0, 1) === 1;
      var targetPool = isBig ? [1, 3, 5, 7, 8, 10, 12] : [4, 6, 9, 11];
      var wrongPool = isBig ? [2, 4, 6, 9, 11] : [1, 2, 3, 5, 7, 8, 10, 12];
      var correctM = pick(rng, targetPool);
      var choices = shuffle(rng, [correctM].concat(shuffle(rng, wrongPool).slice(0, 3))).map(function (m) { return m + '月'; });
      return {
        id: 'clock-1',
        tag: '大月与小月',
        mode: 'choice',
        tier: tier,
        prompt: '下面哪个月份有 ' + (isBig ? '31' : '30') + ' 天？',
        choices: choices,
        answer: correctM + '月',
        hint: '记住：七月和八月是连着的两个大月，都是31天；四、六、九、十一月是小月，30天；二月只有28或29天。'
      };
    } else if (qType === 1) {
      var pair = pick(rng, [
        { q: '一年中，连续两个月都是 31 天的是哪两个月？', a: '7月和8月', wrong: ['6月和7月', '8月和9月', '11月和12月'] },
        { q: '儿童节（6月1日）所在的那个月一共有几天？', a: '30天', wrong: ['28天', '29天', '31天'] },
        { q: '国庆节（10月1日）所在的那个月一共有几天？', a: '31天', wrong: ['28天', '29天', '30天'] },
        { q: '植树节（3月12日）所在的那个月一共有几天？', a: '31天', wrong: ['28天', '29天', '30天'] },
        { q: '教师节（9月10日）所在的那个月一共有几天？', a: '30天', wrong: ['28天', '29天', '31天'] }
      ]);
      return {
        id: 'clock-1',
        tag: '大月与小月',
        mode: 'choice',
        tier: tier,
        prompt: pair.q,
        choices: shuffle(rng, [pair.a].concat(pair.wrong)),
        answer: pair.a,
        hint: '先回忆那个节日是几月，再用拳头口诀：一三五七八十腊31天，四六九冬30天。'
      };
    } else {
      var m = pick(rng, [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      var nextM = m === 12 ? 1 : m + 1;
      var sumDays = daysInMonth(2025, m) + daysInMonth(2025, nextM);
      var wrongSums = [sumDays - 1, sumDays + 1, sumDays - 2, sumDays + 2].filter(function (v) { return v !== sumDays; });
      return {
        id: 'clock-1',
        tag: '大月与小月',
        mode: 'choice',
        tier: tier,
        prompt: m + '月 和 ' + nextM + '月 一共有多少天？',
        choices: uniqueChoices(rng, sumDays + '天', wrongSums.map(function (v) { return v + '天'; }), 4),
        answer: sumDays + '天',
        hint: m + '月有 ' + daysInMonth(2025, m) + ' 天，' + nextM + '月有 ' + daysInMonth(2025, nextM) + ' 天，把它们加起来就行！'
      };
    }
  }

  // 第2关：闰年小侦探
  function genClock2(tier, rng) {
    rng = rng || Math.random;
    var year;
    if (tier === 1) {
      var pool1 = [];
      for (var y = 2004; y <= 2036; y++) pool1.push(y);
      year = pick(rng, pool1);
    } else if (tier === 2) {
      var pool2 = [];
      for (var y2 = 1952; y2 <= 2096; y2++) {
        if (y2 % 100 !== 0) pool2.push(y2);
      }
      year = pick(rng, pool2);
    } else {
      // Tier 3：50% 概率出整百年份考验 400 的倍数规则
      if (randInt(rng, 0, 1) === 0) {
        year = pick(rng, [1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400]);
      } else {
        var pool3 = [];
        for (var y3 = 1949; y3 <= 2099; y3++) pool3.push(y3);
        year = pick(rng, pool3);
      }
    }
    var leap = isLeapYear(year);
    var febDays = leap ? 29 : 28;
    var yearDays = leap ? 366 : 365;
    var hint;
    if (year % 100 === 0) {
      hint = year + ' 是整百年份！要除以 400：' + year + ' ÷ 400 ' + (year % 400 === 0 ? '没有余数，所以是闰年，二月29天！' : '有余数，所以是平年，二月只有28天！');
    } else {
      var rem = year % 4;
      hint = '看 ' + year + ' 除以 4（只要看后两位 ' + pad2(year % 100) + '）：' + year + ' ÷ 4 余 ' + rem + (rem === 0 ? '，没有余数，是闰年，二月29天！' : '，有余数，是平年，二月28天！');
    }
    return {
      id: 'clock-2',
      tag: '闰年与平年',
      mode: 'leap-year',
      tier: tier,
      year: year,
      prompt: year + ' 年是平年还是闰年？这一年的二月有多少天？',
      answer: { type: leap ? 'leap' : 'common', febDays: febDays, yearDays: yearDays },
      hint: hint
    };
  }

  // 第3关：24时计时法转换
  function format12Hour(h24, m) {
    var period, h12;
    if (h24 === 0) { period = '凌晨'; h12 = 12; }
    else if (h24 < 6) { period = '凌晨'; h12 = h24; }
    else if (h24 < 12) { period = '上午'; h12 = h24; }
    else if (h24 === 12) { period = '中午'; h12 = 12; }
    else if (h24 < 18) { period = '下午'; h12 = h24 - 12; }
    else { period = '晚上'; h12 = h24 - 12; }
    if (m === 0) return period + h12 + '时';
    return period + h12 + '时' + pad2(m) + '分';
  }

  function format24Hour(h24, m) {
    return pad2(h24) + ':' + pad2(m);
  }

  function genClock3(tier, rng) {
    rng = rng || Math.random;
    var h24, m;
    if (tier === 1) {
      h24 = randInt(rng, 1, 23);
      m = 0;
    } else if (tier === 2) {
      h24 = randInt(rng, 0, 23);
      m = pick(rng, [0, 30]);
    } else {
      h24 = randInt(rng, 0, 23);
      m = randInt(rng, 0, 11) * 5;
    }
    var to24 = randInt(rng, 0, 1) === 0;
    var s12 = format12Hour(h24, m);
    var s24 = format24Hour(h24, m);

    if (to24) {
      var wrongs = [];
      wrongs.push(format24Hour((h24 + 12) % 24, m));
      wrongs.push(format24Hour((h24 + 2) % 24, m));
      wrongs.push(format24Hour((h24 + 23) % 24, m));
      wrongs.push(format24Hour((h24 + 10) % 24, m));
      wrongs.push(format24Hour((h24 + 1) % 24, m));
      var hint24 = h24 >= 13
        ? '下午/晚上转 24 时计时法：把小时加上 12！' + (h24 - 12) + ' + 12 = ' + h24 + '，所以是 ' + s24 + '。'
        : (h24 === 0
          ? '凌晨12时就是一天的开始，写成 00:' + pad2(m) + ' 哦！'
          : '凌晨/上午/中午12时转 24 时计时法：去掉时段词，小时数不变，写成 ' + s24 + '。');
      var isInput24 = tier >= 2 && m === 0;
      var out3 = {
        id: 'clock-3',
        tag: '24时计时法',
        mode: isInput24 ? 'input' : 'choice',
        inputKind: 'int',
        inputSuffix: ':00',
        prompt: '用 24 时计时法表示「' + s12 + '」' + (isInput24 ? '，小时数是几？' : '，正确的是？'),
        tier: tier,
        h24: h24,
        m: m,
        answer: isInput24 ? String(h24) : s24,
        displayAnswer: s24,
        hint: hint24
      };
      if (!isInput24) out3.choices = uniqueChoices(rng, s24, wrongs, 4);
      return out3;
    } else {
      var wrong12 = [];
      wrong12.push(format12Hour((h24 + 12) % 24, m));
      wrong12.push(format12Hour((h24 + 2) % 24, m));
      wrong12.push(format12Hour((h24 + 22) % 24, m));
      wrong12.push(format12Hour((h24 + 1) % 24, m));
      wrong12.push(format12Hour((h24 + 23) % 24, m));
      var hint12 = h24 >= 13
        ? '24 时计时法超过 12 时，要减 12 并加上“下午”或“晚上”：' + h24 + ' - 12 = ' + (h24 - 12) + '，就是 ' + s12 + '！'
        : (h24 === 0
          ? '00:' + pad2(m) + ' 是一天刚开始，叫做 ' + s12 + '。'
          : '不超过 12 时，小时数不变，根据早晚加上“凌晨/上午/中午”：就是 ' + s12 + '！');
      return {
        id: 'clock-3',
        tag: '24时计时法',
        mode: 'choice',
        tier: tier,
        h24: h24,
        m: m,
        prompt: '把 24 时计时法「' + s24 + '」写成普通计时法：',
        choices: uniqueChoices(rng, s12, wrong12, 4),
        answer: s12,
        hint: hint12
      };
    }
  }

  // 第4关：拨钟塔
  function genClock4(tier, rng) {
    rng = rng || Math.random;
    var h24 = randInt(rng, 0, 23);
    var m = tier === 1 ? 0 : (tier === 2 ? pick(rng, [0, 30]) : randInt(rng, 0, 11) * 5);
    var isDay = h24 >= 6 && h24 < 18;
    var h12 = h24 % 12;
    return {
      id: 'clock-4',
      tag: '拨钟与昼夜',
      mode: 'dial',
      tier: tier,
      h24: h24,
      h12: h12,
      m: m,
      isDay: isDay,
      prompt: '把大钟拨到 ' + format24Hour(h24, m) + '，并选好☀️白天还是🌙黑夜！',
      answer: { h12: h12, m: m, isDay: isDay },
      hint: format24Hour(h24, m) + ' 是' + format12Hour(h24, m) + '。时针指在 ' + (h12 === 0 ? 12 : h12) + '（过了' + m + '分会稍微往前走一点），分针指在 ' + (m / 5 === 0 ? 12 : m / 5) + '。6:00~17:59 选太阳，其他选月亮！'
    };
  }

  // 第5关：经过时间（同一天内）
  function genClock5(tier, rng) {
    rng = rng || Math.random;
    var sh, sm, eh, em;
    if (tier === 1) {
      sh = randInt(rng, 6, 17);
      sm = 0;
      eh = sh + randInt(rng, 1, Math.min(6, 22 - sh));
      em = 0;
    } else if (tier === 2) {
      sh = randInt(rng, 7, 16);
      sm = randInt(rng, 0, 6) * 5;
      var durH = randInt(rng, 1, 5);
      var extraM = randInt(rng, 1, Math.floor((55 - sm) / 5)) * 5;
      eh = sh + durH;
      em = sm + extraM;
    } else {
      // 跨整点需退位：em < sm
      sh = randInt(rng, 7, 17);
      sm = randInt(rng, 4, 11) * 5; // 20~55
      em = randInt(rng, 0, Math.floor((sm - 5) / 5)) * 5;
      eh = sh + randInt(rng, 1, Math.min(5, 22 - sh));
    }
    var totalMin = (eh * 60 + em) - (sh * 60 + sm);
    var ansH = Math.floor(totalMin / 60);
    var ansM = totalMin % 60;
    var scene = pick(rng, ['童话书店营业', '观光小火车行驶', '草莓蛋糕烘烤', '博物馆开放', '游乐园花车巡游']);
    var hint;
    if (em >= sm) {
      hint = '先算小时：' + eh + ' - ' + sh + ' = ' + ansH + ' 小时；再算分钟：' + em + ' - ' + sm + ' = ' + ansM + ' 分。';
    } else {
      var toNext = 60 - sm;
      hint = '分段算更简单！从 ' + format24Hour(sh, sm) + ' 到 ' + format24Hour(sh + 1, 0) + ' 是 ' + toNext + ' 分；再到 ' + format24Hour(eh, em) + ' 是 ' + (eh - sh - 1) + ' 小时 ' + em + ' 分。合起来是 ' + ansH + ' 小时 ' + ansM + ' 分！';
    }
    return {
      id: 'clock-5',
      tag: '经过时间',
      mode: 'elapsed',
      tier: tier,
      scene: scene,
      start: format24Hour(sh, sm),
      end: format24Hour(eh, em),
      prompt: scene + '：从 ' + format24Hour(sh, sm) + ' 到 ' + format24Hour(eh, em) + '，一共经过了多久？',
      answer: { h: ansH, m: ansM, totalMin: totalMin },
      hint: hint
    };
  }

  // 第6关：日期天数与星期推算
  function genClock6(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      // 同月含首尾
      var y = pick(rng, [2025, 2026]);
      var m = pick(rng, [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      var maxD = daysInMonth(y, m);
      var d1 = randInt(rng, 2, 15);
      var d2 = d1 + randInt(rng, 3, Math.min(14, maxD - d1));
      var days = daysBetweenInclusive(y, m, d1, y, m, d2);
      return {
        id: 'clock-6',
        tag: '日期天数',
        mode: 'input',
        inputKind: 'int',
        inputSuffix: '天',
        tier: tier,
        prompt: '绘本节从 ' + m + '月' + d1 + '日 开始，到 ' + m + '月' + d2 + '日 结束（含第一天和最后一天），一共举办几天？',
        answer: String(days),
        hint: '记住公式：结束日 − 开始日 + 1！' + d2 + ' − ' + d1 + ' + 1 = ' + days + ' 天。别忘了加回第一天哦！'
      };
    } else if (tier === 2) {
      var type = randInt(rng, 0, 1);
      if (type === 0) {
        // 跨相邻两月含首尾
        var y2 = pick(rng, [2024, 2025, 2026]);
        var m1 = randInt(rng, 1, 11);
        var dim1 = daysInMonth(y2, m1);
        var sd = randInt(rng, Math.max(15, dim1 - 10), dim1 - 1);
        var ed = randInt(rng, 2, 10);
        var days2 = daysBetweenInclusive(y2, m1, sd, y2, m1 + 1, ed);
        var part1 = dim1 - sd + 1;
        return {
          id: 'clock-6',
          tag: '日期天数',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '天',
          tier: tier,
          prompt: y2 + '年，夏令营从 ' + m1 + '月' + sd + '日 到 ' + (m1 + 1) + '月' + ed + '日（含首尾），一共几天？',
          answer: String(days2),
          hint: '分两段数：' + m1 + '月有 ' + dim1 + ' 天，从' + sd + '日到月底有 ' + dim1 + '−' + sd + '+1 = ' + part1 + ' 天；' + (m1 + 1) + '月还有 ' + ed + ' 天。合计 ' + part1 + ' + ' + ed + ' = ' + days2 + ' 天！'
        };
      } else {
        // 季度/上半年/下半年
        var y3 = pick(rng, [2024, 2025, 2026, 2028]);
        var q = pick(rng, [
          { name: '第一季度（1~3月）', months: [1, 2, 3] },
          { name: '第二季度（4~6月）', months: [4, 5, 6] },
          { name: '第三季度（7~9月）', months: [7, 8, 9] },
          { name: '第四季度（10~12月）', months: [10, 11, 12] },
          { name: '上半年（1~6月）', months: [1, 2, 3, 4, 5, 6] },
          { name: '下半年（7~12月）', months: [7, 8, 9, 10, 11, 12] }
        ]);
        var sum = 0;
        var detail = [];
        q.months.forEach(function (mm) {
          var dd = daysInMonth(y3, mm);
          sum += dd;
          detail.push(mm + '月' + dd);
        });
        return {
          id: 'clock-6',
          tag: '日期天数',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '天',
          tier: tier,
          prompt: y3 + ' 年（' + (isLeapYear(y3) ? '闰年' : '平年') + '）的' + q.name + '一共有多少天？',
          answer: String(sum),
          hint: '把每个月的天数加起来：' + detail.join(' + ') + ' = ' + sum + ' 天！'
        };
      }
    } else {
      // Tier 3：推算星期几
      var y4 = pick(rng, [2025, 2026]);
      var m4 = randInt(rng, 1, 11);
      var d4 = randInt(rng, 1, 18);
      var delta = randInt(rng, 5, 22);
      var target = addDays(y4, m4, d4, delta);
      var wStart = weekdayOf(y4, m4, d4);
      var wEnd = target.w;
      return {
        id: 'clock-6',
        tag: '星期推算',
        mode: 'choice',
        tier: tier,
        prompt: '已知 ' + y4 + '年' + m4 + '月' + d4 + '日 是' + WEEKDAYS[wStart] + '，那么 ' + target.m + '月' + target.d + '日 是星期几？',
        choices: shuffle(rng, WEEKDAYS.slice()).slice(0, 0).concat(
          uniqueChoices(rng, WEEKDAYS[wEnd], WEEKDAYS, 4)
        ),
        answer: WEEKDAYS[wEnd],
        hint: '先算往后过了多少天（不含开始那天）：' + delta + ' 天。再除以 7：' + delta + ' ÷ 7 = ' + Math.floor(delta / 7) + ' 周余 ' + (delta % 7) + ' 天。从' + WEEKDAYS[wStart] + '往后数 ' + (delta % 7) + ' 天就是' + WEEKDAYS[wEnd] + '！'
      };
    }
  }

  // 钟楼小镇 Boss：钟楼大修（三步连环题）
  function genClockBoss(tier, rng) {
    rng = rng || Math.random;
    var year = tier >= 3
      ? pick(rng, [1900, 2000, 2024, 2026, 2028, 2100])
      : pick(rng, [2020, 2022, 2024, 2025, 2026, 2027, 2028, 2030]);
    var leap = isLeapYear(year);
    var febDays = leap ? 29 : 28;
    var startD = randInt(rng, 22, 26);
    var endD = randInt(rng, 2, 7);
    var totalDays = daysBetweenInclusive(year, 2, startD, year, 3, endD);
    var wStart = weekdayOf(year, 2, startD);
    var wEnd = weekdayOf(year, 3, endD);
    var askWeek = tier >= 2;
    return {
      id: 'clock-boss',
      tag: '钟楼大修Boss',
      mode: 'clock-boss',
      tier: tier,
      year: year,
      startDate: '2月' + startD + '日',
      endDate: '3月' + endD + '日',
      startWeekday: WEEKDAYS[wStart],
      askWeek: askWeek,
      prompt: year + '年钟楼大修从 2月' + startD + '日（' + WEEKDAYS[wStart] + '）开始，到 3月' + endD + '日 结束（含首尾）。请连闯三关！',
      answer: {
        type: leap ? 'leap' : 'common',
        febDays: febDays,
        totalDays: totalDays,
        endWeekday: WEEKDAYS[wEnd]
      },
      hint: year + '年是' + (leap ? '闰年' : '平年') + '，2月有' + febDays + '天；2月部分有 ' + (febDays - startD + 1) + ' 天，加上3月 ' + endD + ' 天，共 ' + totalDays + ' 天；往后过 ' + (totalDays - 1) + ' 天，余 ' + ((totalDays - 1) % 7) + '，结束日是' + WEEKDAYS[wEnd] + '。'
    };
  }

  // ---------------- 热闹集市 ----------------
  var FRUITS = ['🍎 苹果', '🍓 草莓', '🍑 水蜜桃', '🍌 香蕉', '🍊 甜橙', '🍇 葡萄', '🍉 西瓜', '🥛 牛奶', '🧁 纸杯蛋糕', '✏️ 铅笔', '📓 笔记本', '🧸 小挂件'];

  // 第1关：水果店价签
  function genMarket1(tier, rng) {
    rng = rng || Math.random;
    var item = pick(rng, FRUITS);
    var yuan, jiao, fen;
    if (tier === 1) {
      yuan = randInt(rng, 1, 15);
      jiao = randInt(rng, 1, 9);
      fen = 0;
    } else if (tier === 2) {
      if (randInt(rng, 0, 1) === 0) {
        yuan = 0; jiao = randInt(rng, 1, 9); fen = 0;
      } else {
        yuan = randInt(rng, 1, 20); jiao = 0; fen = randInt(rng, 1, 9);
      }
    } else {
      yuan = randInt(rng, 0, 18);
      jiao = randInt(rng, 0, 9);
      fen = randInt(rng, 1, 9);
      if (yuan === 0 && jiao === 0) jiao = randInt(rng, 1, 9);
    }
    var cents = yuan * 100 + jiao * 10 + fen;
    var decStr = fen === 0 ? formatCents(cents, 1) : formatCents(cents, 2);
    var yjf = yuan + '元' + jiao + '角' + (tier >= 2 && fen > 0 ? fen + '分' : '');
    var toDec = randInt(rng, 0, 1) === 0;

    if (toDec) {
      var label = (fen > 0) ? (yuan + '元' + jiao + '角' + fen + '分') : (yuan + '元' + jiao + '角');
      return {
        id: 'market-1',
        tag: '认识小数价签',
        mode: 'input',
        inputKind: 'decimal',
        inputSuffix: '元',
        tier: tier,
        item: item,
        cents: cents,
        prompt: item + ' 的价格是 ' + label + '，写成小数是多少元？',
        answer: decStr,
        hint: '小数点左边是「元」，右边第一位是「角」，第二位是「分」：' + label + ' = ' + decStr + ' 元。' + (jiao === 0 && fen > 0 ? '角位没有就写 0 占位哦！' : '')
      };
    } else {
      var wrongYJF = [
        yuan + '元' + fen + '角' + (jiao > 0 ? jiao + '分' : ''),
        (yuan + 1) + '元' + jiao + '角' + (fen > 0 ? fen + '分' : ''),
        yuan + '元' + (jiao === 0 ? 5 : 0) + '角' + (fen > 0 ? fen + '分' : ''),
        jiao + '元' + yuan + '角' + (fen > 0 ? fen + '分' : '')
      ];
      return {
        id: 'market-1',
        tag: '认识小数价签',
        mode: 'choice',
        tier: tier,
        item: item,
        cents: cents,
        prompt: item + ' 价签写着 ' + decStr + ' 元，表示多少钱？',
        choices: uniqueChoices(rng, yjf, wrongYJF, 4),
        answer: yjf,
        hint: '看小数点位置：左边是 ' + yuan + ' 元，小数点后第1位是 ' + jiao + ' 角' + (fen > 0 ? '，第2位是 ' + fen + ' 分' : '') + '。'
      };
    }
  }

  // 第2关：货比三家
  function genMarket2(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      var c1 = randInt(rng, 5, 95) * 10;
      var c2 = randInt(rng, 5, 95) * 10;
      if (c1 === c2 && randInt(rng, 0, 2) !== 0) c2 += 10;
      var cmp = c1 < c2 ? '<' : (c1 > c2 ? '>' : '=');
      return {
        id: 'market-2',
        tag: '小数比大小',
        mode: 'choice',
        tier: tier,
        prompt: '比一比：' + formatCents(c1, 1) + ' 元  〇  ' + formatCents(c2, 1) + ' 元，〇里填什么？',
        choices: ['<', '>', '='],
        answer: cmp,
        hint: '先比整数部分（元），一样大再比小数点后第一位（角）！' + formatCents(c1, 1) + ' ' + cmp + ' ' + formatCents(c2, 1) + '。'
      };
    } else if (tier === 2) {
      // 易错位数比较：例如 3.2 与 3.18
      var baseY = randInt(rng, 1, 12);
      var j1 = randInt(rng, 1, 9);
      var d2 = randInt(rng, Math.max(10, j1 * 10 - 15), Math.min(99, j1 * 10 + 15));
      var ca = baseY * 100 + j1 * 10;
      var cb = baseY * 100 + d2;
      if (randInt(rng, 0, 1) === 0) { var tmp = ca; ca = cb; cb = tmp; }
      var cmp2 = ca < cb ? '<' : (ca > cb ? '>' : '=');
      return {
        id: 'market-2',
        tag: '小数比大小',
        mode: 'choice',
        tier: tier,
        prompt: '小心陷阱！' + formatCents(ca) + ' 元  〇  ' + formatCents(cb) + ' 元，〇里填什么？',
        choices: ['<', '>', '='],
        answer: cmp2,
        hint: '比大小不是比谁的数字多！可以补成两位小数再比：' + formatCents(ca, 2) + ' 和 ' + formatCents(cb, 2) + '，所以填 ' + cmp2 + '。'
      };
    } else {
      // Tier 3：4 张价签从小到大拖拽排序（无重复）
      var set = {};
      var arr = [];
      var base = randInt(rng, 1, 8);
      while (arr.length < 4) {
        var cents = (base + randInt(rng, 0, 1)) * 100 + randInt(rng, 1, 99);
        if (!set[cents]) {
          set[cents] = true;
          arr.push(cents);
        }
      }
      var items = arr.map(function (c, idx) {
        return { id: 'p' + idx, cents: c, text: formatCents(c) + '元' };
      });
      var sortedIds = items.slice().sort(function (a, b) { return a.cents - b.cents; }).map(function (x) { return x.cents; });
      return {
        id: 'market-2',
        tag: '小数比大小',
        mode: 'sort-prices',
        tier: tier,
        prompt: '把 4 张价签按【从便宜到贵】拖动排队吧！',
        items: shuffle(rng, items),
        answer: sortedIds,
        hint: '先把元相同的放一起，再依次比较小数点后第一位（角）和第二位（分），从小到大排。'
      };
    }
  }

  // 第3关：存零用钱（小数加减竖式）
  function genMarket3(tier, rng) {
    rng = rng || Math.random;
    var isAdd = randInt(rng, 0, 1) === 0;
    var a, b;
    if (tier === 1) {
      // 一位小数，不进位/不退位
      var ay = randInt(rng, 1, 6), aj = randInt(rng, 1, 4);
      var by = randInt(rng, 1, 5), bj = randInt(rng, 1, 4);
      if (isAdd) {
        a = ay * 100 + aj * 10;
        b = by * 100 + bj * 10;
      } else {
        var yhi = randInt(rng, 4, 9), jhi = randInt(rng, 4, 9);
        var ylo = randInt(rng, 1, yhi - 1), jlo = randInt(rng, 1, jhi - 1);
        a = yhi * 100 + jhi * 10;
        b = ylo * 100 + jlo * 10;
      }
    } else if (tier === 2) {
      if (isAdd) {
        // 一位小数进位加
        var j1 = randInt(rng, 4, 9);
        var j2 = randInt(rng, 10 - j1, 9);
        a = randInt(rng, 1, 12) * 100 + j1 * 10;
        b = randInt(rng, 1, 12) * 100 + j2 * 10;
      } else {
        // 一位小数退位减
        var jhi2 = randInt(rng, 0, 6);
        var jlo2 = randInt(rng, jhi2 + 1, 9);
        var yhi2 = randInt(rng, 5, 18);
        var ylo2 = randInt(rng, 1, yhi2 - 1);
        a = yhi2 * 100 + jhi2 * 10;
        b = ylo2 * 100 + jlo2 * 10;
      }
    } else {
      // Tier 3：含整元减一位小数或两位小数加减
      if (randInt(rng, 0, 1) === 0) {
        isAdd = false;
        a = randInt(rng, 8, 20) * 100;
        b = randInt(rng, 1, 7) * 100 + randInt(rng, 1, 9) * 10;
      } else {
        a = randInt(rng, 2, 15) * 100 + randInt(rng, 1, 99);
        b = randInt(rng, 1, 10) * 100 + randInt(rng, 1, 99);
        if (!isAdd && a <= b) {
          var t = a; a = b; b = t;
          if (a === b) a += 125;
        }
      }
    }
    var res = isAdd ? a + b : a - b;
    var dec = (a % 10 !== 0 || b % 10 !== 0 || res % 10 !== 0) ? 2 : 1;
    var aStr = formatCents(a, dec);
    var bStr = formatCents(b, dec);
    var ansStr = formatCents(res, dec);
    var op = isAdd ? '+' : '-';
    return {
      id: 'market-3',
      tag: '小数加减法',
      mode: 'vertical-decimal',
      tier: tier,
      aStr: aStr,
      bStr: bStr,
      op: op,
      dec: dec,
      prompt: '小数点对齐算竖式：' + aStr + ' ' + op + ' ' + bStr + ' = ?',
      answer: ansStr,
      hint: isAdd
        ? '小数点对齐！先从右边小数部分算起，满十向前一位进 1：' + aStr + ' + ' + bStr + ' = ' + ansStr + '。'
        : '小数点对齐！整数可以补成 ' + aStr + '。右边不够减就向前一位借 1 当 10：' + aStr + ' − ' + bStr + ' = ' + ansStr + '。'
    };
  }

  // 第4关：找零大师（拖动纸币硬币凑总额，面额全为整数分）
  var DENOMS = [
    { value: 1000, label: '10元', kind: 'bill', color: '#84c9ff' },
    { value: 500, label: '5元', kind: 'bill', color: '#c4a7ff' },
    { value: 100, label: '1元', kind: 'coin', color: '#f7d560' },
    { value: 50, label: '5角', kind: 'coin', color: '#ffb870' },
    { value: 10, label: '1角', kind: 'coin', color: '#d7e3ee' }
  ];

  function genMarket4(tier, rng) {
    rng = rng || Math.random;
    var items, totalCents, paidCents;
    if (tier === 1) {
      var p1 = pick(rng, [150, 200, 250, 300, 350, 400, 450, 550, 600, 650, 750, 800, 850]);
      paidCents = p1 < 500 ? 500 : 1000;
      items = [{ name: pick(rng, FRUITS), cents: p1 }];
      totalCents = p1;
    } else if (tier === 2) {
      var p2 = randInt(rng, 12, 98) * 10;
      paidCents = p2 < 1000 ? 1000 : 2000;
      items = [{ name: pick(rng, FRUITS), cents: p2 }];
      totalCents = p2;
    } else {
      var f1 = pick(rng, FRUITS);
      var f2 = pick(rng, FRUITS.filter(function (x) { return x !== f1; }));
      var c1 = randInt(rng, 15, 79) * 10;
      var c2 = randInt(rng, 12, 69) * 10;
      items = [{ name: f1, cents: c1 }, { name: f2, cents: c2 }];
      totalCents = c1 + c2;
      paidCents = totalCents < 1000 ? 1000 : 2000;
    }
    var change = paidCents - totalCents;
    var desc = items.map(function (it) { return it.name + ' ' + formatCents(it.cents, it.cents % 100 === 0 ? 0 : 1) + '元'; }).join('、');
    return {
      id: 'market-4',
      tag: '找零大师',
      mode: 'make-change',
      tier: tier,
      items: items,
      totalCents: totalCents,
      paidCents: paidCents,
      denoms: DENOMS,
      prompt: '顾客买了 ' + desc + '，付了 ' + formatCents(paidCents, 0) + ' 元。请拖出正确的零钱放进托盘！',
      answer: change,
      hint: (items.length > 1 ? ('先算总价：' + formatCents(items[0].cents, items[0].cents % 100 === 0 ? 0 : 1) + ' + ' + formatCents(items[1].cents, items[1].cents % 100 === 0 ? 0 : 1) + ' = ' + formatCents(totalCents, totalCents % 100 === 0 ? 0 : 1) + ' 元。') : '') +
        '应找：' + formatCents(paidCents, 0) + ' − ' + formatCents(totalCents, totalCents % 100 === 0 ? 0 : 1) + ' = ' + formatCents(change, change % 100 === 0 ? 0 : 1) + ' 元。'
    };
  }

  // 第5关：小熊购物（混合运算：先选算式，再算结果）
  function genMarket5(tier, rng) {
    rng = rng || Math.random;
    var story, expr, wrongExprs, value, hint;
    if (tier === 1) {
      var unit = randInt(rng, 3, 9);
      var cnt = randInt(rng, 2, 6);
      var extra = randInt(rng, 4, 15);
      var subMode = randInt(rng, 0, 1);
      if (subMode === 0) {
        story = '小熊买了 ' + cnt + ' 个面包（每个 ' + unit + ' 元）和 1 瓶 ' + extra + ' 元的果汁，一共花了多少元？';
        expr = unit + '×' + cnt + '+' + extra;
        value = unit * cnt + extra;
        wrongExprs = [unit + '×(' + cnt + '+' + extra + ')', '(' + unit + '+' + extra + ')×' + cnt, unit + '+' + cnt + '×' + extra];
        hint = '先算乘法：' + cnt + ' 个面包 ' + unit + '×' + cnt + '=' + (unit * cnt) + ' 元，再加上果汁 ' + extra + ' 元，共 ' + value + ' 元！';
      } else {
        var pay = unit * cnt + randInt(rng, 5, 25);
        story = '小熊带了 ' + pay + ' 元，买了 ' + cnt + ' 支铅笔（每支 ' + unit + ' 元），还剩多少元？';
        expr = pay + '-' + unit + '×' + cnt;
        value = pay - unit * cnt;
        wrongExprs = ['(' + pay + '-' + unit + ')×' + cnt, pay + '+' + unit + '×' + cnt, unit + '×' + cnt + '-' + pay];
        hint = '先算花掉多少：' + unit + '×' + cnt + '=' + (unit * cnt) + ' 元，再用 ' + pay + '−' + (unit * cnt) + '=' + value + ' 元！';
      }
    } else if (tier === 2) {
      var perBox = randInt(rng, 2, 8);
      var boxPrice = perBox * randInt(rng, 3, 9);
      var onePrice = randInt(rng, 3, 12);
      var singleUnit = boxPrice / perBox;
      if (randInt(rng, 0, 1) === 0) {
        story = perBox + ' 瓶酸奶一共 ' + boxPrice + ' 元，1 盒饼干 ' + onePrice + ' 元。买 1 瓶酸奶和 1 盒饼干一共要多少元？';
        expr = boxPrice + '÷' + perBox + '+' + onePrice;
        value = singleUnit + onePrice;
        wrongExprs = ['(' + boxPrice + '+' + onePrice + ')÷' + perBox, boxPrice + '÷(' + perBox + '+' + onePrice + ')', boxPrice + '×' + perBox + '+' + onePrice];
        hint = '先求 1 瓶酸奶：' + boxPrice + '÷' + perBox + '=' + singleUnit + ' 元，再加饼干 ' + onePrice + ' 元，共 ' + value + ' 元！';
      } else {
        var a = randInt(rng, 4, 9), b = randInt(rng, 3, 8), m = randInt(rng, 2, 5);
        story = '每份套餐有 1 个 ' + a + ' 元汉堡和 1 杯 ' + b + ' 元牛奶，买 ' + m + ' 份套餐一共多少元？';
        expr = '(' + a + '+' + b + ')×' + m;
        value = (a + b) * m;
        wrongExprs = [a + '+' + b + '×' + m, a + '×' + m + '+' + b, a + '+' + b + '+' + m];
        hint = '必须先算一份套餐的钱，所以要加小括号！(' + a + '+' + b + ')×' + m + ' = ' + (a + b) + '×' + m + ' = ' + value + ' 元！';
      }
    } else {
      // Tier 3：带括号先减后除 / 先加后除
      var kids = randInt(rng, 3, 6);
      var each = randInt(rng, 4, 12);
      var used = randInt(rng, 5, 22);
      var total = kids * each + used;
      story = '有 ' + total + ' 颗草莓，橙橙先吃了 ' + used + ' 颗，剩下的平均分给 ' + kids + ' 个小伙伴，每人分几颗？';
      expr = '(' + total + '-' + used + ')÷' + kids;
      value = each;
      wrongExprs = [total + '-' + used + '÷' + kids, '(' + total + '+' + used + ')÷' + kids, total + '÷' + kids + '-' + used];
      hint = '要先算“剩下多少”，所以减法要加小括号！(' + total + '−' + used + ')÷' + kids + ' = ' + (total - used) + '÷' + kids + ' = ' + value + ' 颗！';
    }
    return {
      id: 'market-5',
      tag: '混合运算',
      mode: 'mixed-op',
      tier: tier,
      prompt: story,
      choices: uniqueChoices(rng, expr, wrongExprs, 4),
      answer: { expr: expr, value: value },
      hint: hint
    };
  }

  // 第6关：里程表 / 节余多少钱 / 估算
  function genMarket6(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      var isAdd = randInt(rng, 0, 1) === 0;
      if (isAdd) {
        var a1 = randInt(rng, 180, 640);
        var b1 = randInt(rng, 145, 530);
        var s1 = a1 + b1;
        return {
          id: 'market-6',
          tag: '大数加减',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '本',
          tier: tier,
          prompt: '三年级捐书：一班捐了 ' + a1 + ' 本，二班捐了 ' + b1 + ' 本，两个班一共捐了多少本？',
          answer: String(s1),
          hint: '数位对齐从个位加起，满十进一：' + a1 + ' + ' + b1 + ' = ' + s1 + ' 本！'
        };
      } else {
        var big = randInt(rng, 520, 960);
        var small = randInt(rng, 165, big - 110);
        var diff = big - small;
        return {
          id: 'market-6',
          tag: '大数加减',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '元',
          tier: tier,
          prompt: '小熊攒了 ' + big + ' 元，买童话书花了 ' + small + ' 元，还节余多少元？',
          answer: String(diff),
          hint: '数位对齐从个位减起，不够减向前一位借一当十：' + big + ' − ' + small + ' = ' + diff + ' 元！'
        };
      }
    } else if (tier === 2) {
      if (randInt(rng, 0, 1) === 0) {
        // 里程表
        var morning = randInt(rng, 185, 620);
        var run = randInt(rng, 125, 385);
        var evening = morning + run;
        return {
          id: 'market-6',
          tag: '里程表',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '千米',
          tier: tier,
          prompt: '送货小卡车早上出门时里程表读数是 ' + morning + ' 千米，晚上回家是 ' + evening + ' 千米。这一天一共行驶了多少千米？',
          answer: String(run),
          hint: '当天行驶路程 = 晚上读数 − 早上读数：' + evening + ' − ' + morning + ' = ' + run + ' 千米！'
        };
      } else {
        // 节余多少钱（三数加减）
        var earn = randInt(rng, 320, 580);
        var gift = randInt(rng, 150, 290);
        var cost = randInt(rng, 210, 420);
        var left = earn + gift - cost;
        return {
          id: 'market-6',
          tag: '节余多少钱',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '元',
          tier: tier,
          prompt: '集市小店周六赚了 ' + earn + ' 元，又收到订金 ' + gift + ' 元，交电费花了 ' + cost + ' 元，还节余多少元？',
          answer: String(left),
          hint: '先算总收入：' + earn + ' + ' + gift + ' = ' + (earn + gift) + ' 元，再减电费 ' + cost + ' 元，得 ' + left + ' 元！'
        };
      }
    } else {
      // Tier 3：估算判断够不够（严格拉开差距避免边界歧义）
      var enough = randInt(rng, 0, 1) === 1;
      var pA = randInt(rng, 180, 420);
      var pB = randInt(rng, 160, 390);
      var realSum = pA + pB;
      var budget = enough
        ? Math.ceil((realSum + 60) / 100) * 100
        : Math.floor((realSum - 60) / 100) * 100;
      if (budget < 300) budget = 300;
      var ans = realSum <= budget ? '够' : '不够';
      return {
        id: 'market-6',
        tag: '估算判断',
        mode: 'choice',
        tier: tier,
        prompt: '小熊想买一辆 ' + pA + ' 元的滑板车和一座 ' + pB + ' 元的帐篷，带 ' + budget + ' 元够不够？',
        choices: ['够', '不够'],
        answer: ans,
        hint: '把价格估成整百再加，或者精确算一下：' + pA + ' + ' + pB + ' = ' + realSum + ' 元，' + (realSum <= budget ? '比 ' + budget + ' 元少，所以够！' : '比 ' + budget + ' 元多，所以不够！')
      };
    }
  }

  // 集市 Boss：集市大采购
  var BOSS_GOODS = [
    { id: 'apple', name: '红苹果', emoji: '🍎' },
    { id: 'cake', name: '草莓蛋糕', emoji: '🧁' },
    { id: 'milk', name: '鲜牛奶', emoji: '🥛' },
    { id: 'book', name: '绘本', emoji: '📘' },
    { id: 'pencil', name: '彩铅盒', emoji: '✏️' },
    { id: 'bear', name: '糖果袋', emoji: '🍬' }
  ];

  function genMarketBoss(tier, rng) {
    rng = rng || Math.random;
    var countPick = tier === 1 ? 2 : 3;
    var budget = tier === 1 ? 1000 : (tier === 2 ? 1500 : 2000);
    // 确保肯定存在至少一种满足“预算内挑 countPick 件且含必买品”的组合
    var picks = shuffle(rng, BOSS_GOODS).slice(0, 5);
    var goods = picks.map(function (g, i) {
      var minC = i < countPick ? 15 : 35;
      var maxC = i < countPick ? Math.floor((budget / countPick) / 10) - 5 : Math.floor((budget * 0.7) / 10);
      if (maxC <= minC) maxC = minC + 10;
      var c = randInt(rng, minC, maxC) * 10;
      return { id: g.id, name: g.name, emoji: g.emoji, cents: c };
    });
    // 保底：前 countPick 件总价不超过 budget - 100
    var cheapSum = 0;
    for (var k = 0; k < countPick; k++) cheapSum += goods[k].cents;
    if (cheapSum >= budget) {
      for (var k2 = 0; k2 < countPick; k2++) {
        goods[k2].cents = Math.floor((budget - 200) / countPick / 10) * 10;
      }
    }
    var mustItem = goods[0];
    var orderedGoods = shuffle(rng, goods);
    return {
      id: 'market-boss',
      tag: '集市大采购Boss',
      mode: 'market-boss',
      tier: tier,
      budgetCents: budget,
      pickCount: countPick,
      mustId: mustItem.id,
      mustName: mustItem.emoji + mustItem.name,
      goods: orderedGoods,
      prompt: '小熊老板给了你 ' + formatCents(budget, 0) + ' 元预算！请在货架上挑 ' + countPick + ' 件不同的商品（必须包含 ' + mustItem.emoji + mustItem.name + '），总价不能超过预算，再算出总价和找零！',
      answer: { budgetCents: budget, pickCount: countPick, mustId: mustItem.id },
      hint: '先点选必买的 ' + mustItem.emoji + mustItem.name + '，再挑价格合适的凑满 ' + countPick + ' 件，最后用竖式小数点对齐算总价和找零！'
    };
  }

  // ---------------- 乘除工坊（第二版） ----------------
  // 第1关：整十整百闪电算
  function genWorkshop1(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      if (randInt(rng, 0, 1) === 0) {
        var base = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 200, 300, 400]);
        var mult = randInt(rng, 2, 9);
        var ans = base * mult;
        return {
          id: 'workshop-1',
          tag: '整十整百乘除',
          mode: 'input',
          inputKind: 'int',
          tier: tier,
          prompt: '闪电口算：' + base + ' × ' + mult + ' = ?',
          answer: String(ans),
          hint: '先遮住末尾的 0：' + (base >= 100 ? (base / 100) : (base / 10)) + ' × ' + mult + ' = ' + (base >= 100 ? (ans / 100) : (ans / 10)) + '，再把遮住的 ' + (base >= 100 ? '2' : '1') + ' 个 0 补回去，得 ' + ans + '！'
        };
      } else {
        var d = randInt(rng, 2, 9);
        var q = pick(rng, [10, 20, 30, 40, 50, 60, 70, 80, 90]);
        var dividend = d * q;
        return {
          id: 'workshop-1',
          tag: '整十整百乘除',
          mode: 'input',
          inputKind: 'int',
          tier: tier,
          prompt: '闪电口算：' + dividend + ' ÷ ' + d + ' = ?',
          answer: String(q),
          hint: '先算 ' + (dividend / 10) + ' ÷ ' + d + ' = ' + (q / 10) + '，再在后面补 1 个 0，就是 ' + q + '！'
        };
      }
    } else if (tier === 2) {
      if (randInt(rng, 0, 1) === 0) {
        var isZeroTrick = randInt(rng, 0, 2) === 0;
        var b2 = isZeroTrick ? pick(rng, [50, 250, 500, 40, 60, 80]) : (randInt(rng, 1, 9) * 100);
        var m2 = isZeroTrick ? pick(rng, [2, 4, 6, 8]) : randInt(rng, 2, 9);
        var ans2 = b2 * m2;
        var zCnt = b2 % 100 === 0 ? 2 : 1;
        return {
          id: 'workshop-1',
          tag: '整十整百乘除',
          mode: 'input',
          inputKind: 'int',
          tier: tier,
          prompt: '注意末尾有几个 0：' + b2 + ' × ' + m2 + ' = ?',
          answer: String(ans2),
          hint: '先算 ' + (b2 / Math.pow(10, zCnt)) + ' × ' + m2 + ' = ' + (ans2 / Math.pow(10, zCnt)) + '，再补上 ' + zCnt + ' 个 0，注意结果是 ' + ans2 + ' 哦！'
        };
      } else {
        var d2 = randInt(rng, 2, 9);
        var q2 = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100]);
        var div2 = d2 * q2;
        return {
          id: 'workshop-1',
          tag: '整十整百乘除',
          mode: 'input',
          inputKind: 'int',
          tier: tier,
          prompt: '闪电口算：' + div2 + ' ÷ ' + d2 + ' = ?',
          answer: String(q2),
          hint: '想乘法口诀：' + d2 + ' × ' + (q2 / 10) + ' = ' + (div2 / 10) + '，再补 1 个 0，所以是 ' + q2 + '！'
        };
      }
    } else {
      if (randInt(rng, 0, 1) === 0) {
        var k = randInt(rng, 2, 9);
        var x = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 200, 300]);
        var prod = x * k;
        return {
          id: 'workshop-1',
          tag: '整十整百乘除',
          mode: 'input',
          inputKind: 'int',
          tier: tier,
          prompt: '括号里该填几？(  ) × ' + k + ' = ' + prod,
          answer: String(x),
          hint: '乘法反过来用除法：' + prod + ' ÷ ' + k + ' = ' + x + '！'
        };
      } else {
        var f1 = pick(rng, [20, 30, 40, 50, 60, 70, 80]);
        var f2 = randInt(rng, 2, 7);
        var extra = pick(rng, [40, 60, 80, 100, 120, 150, 200]);
        var total = f1 * f2 + extra;
        return {
          id: 'workshop-1',
          tag: '整十整百乘除',
          mode: 'input',
          inputKind: 'int',
          tier: tier,
          prompt: '乘加闪电算：' + f1 + ' × ' + f2 + ' + ' + extra + ' = ?',
          answer: String(total),
          hint: '先算乘法：' + f1 + ' × ' + f2 + ' = ' + (f1 * f2) + '，再加上 ' + extra + ' = ' + total + '！'
        };
      }
    }
  }

  // 第2关：点子图拆分器（两位数乘一位数）
  function genWorkshop2(tier, rng) {
    rng = rng || Math.random;
    var a, b;
    if (tier === 1) {
      var pairs1 = [];
      for (var t1 = 11; t1 <= 24; t1++) {
        if (t1 % 10 === 0) continue;
        for (var m1 = 2; m1 <= 4; m1++) {
          if ((t1 % 10) * m1 < 10) pairs1.push([t1, m1]);
        }
      }
      var p1 = pick(rng, pairs1);
      a = p1[0]; b = p1[1];
    } else if (tier === 2) {
      var pairs2 = [];
      for (var t2 = 13; t2 <= 39; t2++) {
        if (t2 % 10 === 0) continue;
        for (var m2 = 3; m2 <= 6; m2++) {
          if ((t2 % 10) * m2 >= 10) pairs2.push([t2, m2]);
        }
      }
      var p2 = pick(rng, pairs2);
      a = p2[0]; b = p2[1];
    } else {
      a = randInt(rng, 34, 89);
      if (a % 10 === 0) a += 3;
      b = randInt(rng, 4, 8);
    }
    var tens = Math.floor(a / 10) * 10;
    var ones = a % 10;
    var part1 = tens * b;
    var part2 = ones * b;
    var total = a * b;
    return {
      id: 'workshop-2',
      tag: '两位数乘一位数',
      mode: 'dot-split',
      tier: tier,
      a: a,
      b: b,
      tens: tens,
      ones: ones,
      part1: part1,
      part2: part2,
      visual: (a <= 25 && b <= 5) ? 'dots' : 'area',
      prompt: '把 ' + a + ' 拆成 ' + tens + ' 和 ' + ones + '，分步算出 ' + a + ' × ' + b + '！',
      answer: { part1: part1, part2: part2, total: total },
      hint: '先算整十：' + tens + ' × ' + b + ' = ' + part1 + '；再算个位：' + ones + ' × ' + b + ' = ' + part2 + '；最后相加：' + part1 + ' + ' + part2 + ' = ' + total + '！'
    };
  }

  // 第3关：糖果分装机（两位数除以一位数）
  function genWorkshop3(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      var list1 = [];
      for (var d = 2; d <= 4; d++) {
        for (var qt = 1; qt <= 4; qt++) {
          for (var qo = 1; qo <= 4; qo++) {
            var num = (qt * d) * 10 + (qo * d);
            if (num >= 24 && num <= 99 && (qt * d) < 10 && (qo * d) < 10) {
              list1.push([num, d, qt * 10 + qo]);
            }
          }
        }
      }
      var it1 = pick(rng, list1);
      var tPart = Math.floor(it1[0] / 10) * 10;
      var oPart = it1[0] % 10;
      return {
        id: 'workshop-3',
        tag: '两位数除以一位数',
        mode: 'input',
        inputKind: 'int',
        inputSuffix: '颗',
        tier: tier,
        prompt: '糖果机有 ' + it1[0] + ' 颗糖，平均装进 ' + it1[1] + ' 个罐子，每罐装几颗？',
        answer: String(it1[2]),
        hint: '把 ' + it1[0] + ' 拆成 ' + tPart + ' + ' + oPart + '：' + tPart + '÷' + it1[1] + '=' + (tPart / it1[1]) + '，' + oPart + '÷' + it1[1] + '=' + (oPart / it1[1]) + '，合起来是 ' + it1[2] + ' 颗！'
      };
    } else if (tier === 2) {
      var pairs2 = [
        [72, 3], [56, 4], [96, 4], [84, 6], [65, 5], [75, 3], [52, 4], [78, 6],
        [92, 4], [85, 5], [90, 6], [76, 4], [54, 3], [98, 7], [96, 6], [72, 4]
      ];
      var p2 = pick(rng, pairs2);
      var n2 = p2[0], d2 = p2[1], q2 = n2 / d2;
      var bigTens = Math.floor(q2 / 10) * 10 * d2;
      var rem = n2 - bigTens;
      return {
        id: 'workshop-3',
        tag: '两位数除以一位数',
        mode: 'input',
        inputKind: 'int',
        inputSuffix: '袋',
        tier: tier,
        prompt: '工坊做了 ' + n2 + ' 块奶糖，每 ' + d2 + ' 块装一袋，一共可以装几袋？',
        answer: String(q2),
        hint: '拆成好除的两部分：' + n2 + ' = ' + bigTens + ' + ' + rem + '；' + bigTens + '÷' + d2 + '=' + (bigTens / d2) + '，' + rem + '÷' + d2 + '=' + (rem / d2) + '，合起来 ' + q2 + ' 袋！'
      };
    } else {
      if (randInt(rng, 0, 1) === 0) {
        var cmp = pick(rng, [
          { a: 84, da: 4, b: 96, db: 6 },
          { a: 72, da: 3, b: 68, db: 4 },
          { a: 96, da: 4, b: 85, db: 5 },
          { a: 78, da: 3, b: 84, db: 6 },
          { a: 92, da: 4, b: 75, db: 5 }
        ]);
        var qa = cmp.a / cmp.da;
        var qb = cmp.b / cmp.db;
        var diff = Math.abs(qa - qb);
        return {
          id: 'workshop-3',
          tag: '两位数除以一位数',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '盒',
          tier: tier,
          prompt: '橙橙做了 ' + cmp.a + ' 颗糖，每 ' + cmp.da + ' 颗装一盒；小熊做了 ' + cmp.b + ' 颗糖，每 ' + cmp.db + ' 颗装一盒。谁装的多，多几盒？',
          answer: String(diff),
          hint: '橙橙装 ' + cmp.a + '÷' + cmp.da + '=' + qa + ' 盒，小熊装 ' + cmp.b + '÷' + cmp.db + '=' + qb + ' 盒，相差 ' + diff + ' 盒！'
        };
      } else {
        var d3 = pick(rng, [3, 4, 5, 6]);
        var bags = randInt(rng, 12, 22);
        var eaten = randInt(rng, 6, 18);
        var total3 = d3 * bags + eaten;
        if (total3 > 99) {
          bags = Math.floor((96 - eaten) / d3);
          total3 = d3 * bags + eaten;
        }
        return {
          id: 'workshop-3',
          tag: '两位数除以一位数',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '袋',
          tier: tier,
          prompt: '工坊有 ' + total3 + ' 颗软糖，先分给小伙伴 ' + eaten + ' 颗，剩下的每 ' + d3 + ' 颗装一袋，还能装几袋？',
          answer: String(bags),
          hint: '先算剩下：' + total3 + ' − ' + eaten + ' = ' + (total3 - eaten) + ' 颗；再分装：' + (total3 - eaten) + ' ÷ ' + d3 + ' = ' + bags + ' 袋！'
        };
      }
    }
  }

  // 第4关：长度测量尺（测量二：毫米/厘米/分米/米/千米）
  var LENGTH_ITEMS = [
    { q: '一枚 1 元硬币的厚度大约是 2（  ）', a: '毫米', emoji: '🪙' },
    { q: '一根全新铅笔的长度大约是 18（  ）', a: '厘米', emoji: '✏️' },
    { q: '一张课桌的高度大约是 7（  ）', a: '分米', emoji: '🪑' },
    { q: '一间教室的长度大约是 8（  ）', a: '米', emoji: '🏫' },
    { q: '高铁每小时行驶大约 300（  ）', a: '千米', emoji: '🚄' },
    { q: '一张银行卡的厚度大约是 1（  ）', a: '毫米', emoji: '💳' },
    { q: '橡皮擦的长度大约是 4（  ）', a: '厘米', emoji: '🧽' },
    { q: '一把小学生的直尺长约 2（  ）', a: '分米', emoji: '📏' },
    { q: '一棵大杨树的高度大约是 10（  ）', a: '米', emoji: '🌳' },
    { q: '马拉松比赛全程大约 42（  ）', a: '千米', emoji: '🏃' },
    { q: '一支水彩笔的笔帽大约长 3（  ）', a: '厘米', emoji: '🖍️' },
    { q: '数学书的厚度大约是 8（  ）', a: '毫米', emoji: '📘' },
    { q: '小学生一步的长度大约是 5（  ）', a: '分米', emoji: '👣' },
    { q: '操场一圈标准跑道长 400（  ）', a: '米', emoji: '🏟️' },
    { q: '两个城市之间的公路长约 120（  ）', a: '千米', emoji: '🛣️' }
  ];
  var LENGTH_UNITS = ['毫米', '厘米', '分米', '米', '千米'];

  function genWorkshop4(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      var item = pick(rng, LENGTH_ITEMS);
      return {
        id: 'workshop-4',
        tag: '长度单位与换算',
        mode: 'choice',
        tier: tier,
        prompt: item.emoji + ' 选出最合适的长度单位：' + item.q,
        choices: uniqueChoices(rng, item.a, LENGTH_UNITS, 4),
        answer: item.a,
        hint: '记住长度家族：1千米=1000米，1米=10分米，1分米=10厘米，1厘米=10毫米。比比看哪个最符合生活常识！'
      };
    } else if (tier === 2) {
      var sub = randInt(rng, 0, 4);
      if (sub === 0) {
        var dm = randInt(rng, 2, 9);
        return {
          id: 'workshop-4',
          tag: '长度单位与换算',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '厘米',
          tier: tier,
          prompt: dm + ' 分米 = (  ) 厘米',
          answer: String(dm * 10),
          hint: '1 分米 = 10 厘米，所以 ' + dm + ' 分米 = ' + (dm * 10) + ' 厘米！'
        };
      } else if (sub === 1) {
        var cm = randInt(rng, 2, 9);
        return {
          id: 'workshop-4',
          tag: '长度单位与换算',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '毫米',
          tier: tier,
          prompt: cm + ' 厘米 = (  ) 毫米',
          answer: String(cm * 10),
          hint: '1 厘米 = 10 毫米，所以 ' + cm + ' 厘米 = ' + (cm * 10) + ' 毫米！'
        };
      } else if (sub === 2) {
        var km = randInt(rng, 2, 9);
        return {
          id: 'workshop-4',
          tag: '长度单位与换算',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '米',
          tier: tier,
          prompt: km + ' 千米 = (  ) 米',
          answer: String(km * 1000),
          hint: '1 千米 = 1000 米，所以 ' + km + ' 千米 = ' + (km * 1000) + ' 米！'
        };
      } else if (sub === 3) {
        var m = randInt(rng, 1, 6), d = randInt(rng, 2, 9);
        return {
          id: 'workshop-4',
          tag: '长度单位与换算',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '分米',
          tier: tier,
          prompt: m + ' 米 ' + d + ' 分米 = (  ) 分米',
          answer: String(m * 10 + d),
          hint: m + ' 米 = ' + (m * 10) + ' 分米，加上 ' + d + ' 分米，共 ' + (m * 10 + d) + ' 分米！'
        };
      } else {
        var cm5 = randInt(rng, 2, 8), mm5 = randInt(rng, 2, 9);
        return {
          id: 'workshop-4',
          tag: '长度单位与换算',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '毫米',
          tier: tier,
          prompt: cm5 + ' 厘米 ' + mm5 + ' 毫米 = (  ) 毫米',
          answer: String(cm5 * 10 + mm5),
          hint: cm5 + ' 厘米 = ' + (cm5 * 10) + ' 毫米，加上 ' + mm5 + ' 毫米，共 ' + (cm5 * 10 + mm5) + ' 毫米！'
        };
      }
    } else {
      var mode3 = randInt(rng, 0, 2);
      if (mode3 === 0) {
        var km3 = randInt(rng, 1, 3);
        var subM = randInt(rng, 15, 75) * 10;
        var ansM = km3 * 1000 - subM;
        return {
          id: 'workshop-4',
          tag: '长度单位与换算',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '米',
          tier: tier,
          prompt: km3 + ' 千米 − ' + subM + ' 米 = (  ) 米',
          answer: String(ansM),
          hint: '先统一单位：' + km3 + ' 千米 = ' + (km3 * 1000) + ' 米，再算 ' + (km3 * 1000) + ' − ' + subM + ' = ' + ansM + ' 米！'
        };
      } else if (mode3 === 1) {
        var dm3 = randInt(rng, 2, 7);
        var addCm = randInt(rng, 12, 48);
        var ansCm = dm3 * 10 + addCm;
        return {
          id: 'workshop-4',
          tag: '长度单位与换算',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '厘米',
          tier: tier,
          prompt: dm3 + ' 分米 + ' + addCm + ' 厘米 = (  ) 厘米',
          answer: String(ansCm),
          hint: dm3 + ' 分米 = ' + (dm3 * 10) + ' 厘米，加上 ' + addCm + ' 厘米 = ' + ansCm + ' 厘米！'
        };
      } else {
        var m3 = randInt(rng, 2, 6);
        var subDm = randInt(rng, 4, 15);
        var ansDm = m3 * 10 - subDm;
        return {
          id: 'workshop-4',
          tag: '长度单位与换算',
          mode: 'input',
          inputKind: 'int',
          inputSuffix: '分米',
          tier: tier,
          prompt: m3 + ' 米 − ' + subDm + ' 分米 = (  ) 分米',
          answer: String(ansDm),
          hint: m3 + ' 米 = ' + (m3 * 10) + ' 分米，减去 ' + subDm + ' 分米 = ' + ansDm + ' 分米！'
        };
      }
    }
  }

  // 第5关：乘除应用大挑战
  function genWorkshop5(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      var a1 = randInt(rng, 12, 24);
      var b1 = randInt(rng, 3, 5);
      return {
        id: 'workshop-5',
        tag: '乘除综合应用',
        mode: 'input',
        inputKind: 'int',
        inputSuffix: '个',
        tier: tier,
        prompt: '每个零件盒装 ' + a1 + ' 个齿轮，松鼠工程师买了 ' + b1 + ' 盒，一共有多少个齿轮？',
        answer: String(a1 * b1),
        hint: '用乘法：' + a1 + ' × ' + b1 + ' = ' + (Math.floor(a1 / 10) * 10 * b1) + ' + ' + ((a1 % 10) * b1) + ' = ' + (a1 * b1) + ' 个！'
      };
    } else if (tier === 2) {
      var base = randInt(rng, 12, 28);
      var mult = randInt(rng, 2, 4);
      var isSum = randInt(rng, 0, 1) === 0;
      var big = base * mult;
      var ans = isSum ? base + big : big - base;
      return {
        id: 'workshop-5',
        tag: '乘除综合应用',
        mode: 'input',
        inputKind: 'int',
        inputSuffix: '个',
        tier: tier,
        prompt: '小兔做了 ' + base + ' 个纸风车，小鹿做的数量是小兔的 ' + mult + ' 倍。' + (isSum ? '它俩一共做了多少个？' : '小鹿比小兔多做了多少个？'),
        answer: String(ans),
        hint: '先算小鹿：' + base + ' × ' + mult + ' = ' + big + ' 个，再' + (isSum ? ('加小兔 ' + base + ' 个得 ' + ans) : ('减小兔 ' + base + ' 个得 ' + ans)) + ' 个！'
      };
    } else {
      var n = randInt(rng, 3, 5);
      var unit = randInt(rng, 12, 24);
      var costN = n * unit;
      var target = n + randInt(rng, 2, 4);
      var ansT = unit * target;
      return {
        id: 'workshop-5',
        tag: '乘除综合应用',
        mode: 'input',
        inputKind: 'int',
        inputSuffix: '元',
        tier: tier,
        prompt: '买 ' + n + ' 盒彩笔花了 ' + costN + ' 元，照这样计算，买 ' + target + ' 盒彩笔需要多少元？',
        answer: String(ansT),
        hint: '归一问题先求 1 盒：' + costN + ' ÷ ' + n + ' = ' + unit + ' 元；再求 ' + target + ' 盒：' + unit + ' × ' + target + ' = ' + ansT + ' 元！'
      };
    }
  }

  // 第6关：穿搭搭配大师（搭配中的学问）
  var OUTFIT_HATS = [{ emoji: '🧢', name: '鸭舌帽' }, { emoji: '👒', name: '草帽' }, { emoji: '🎩', name: '小礼帽' }, { emoji: '👑', name: '皇冠' }];
  var OUTFIT_TOPS = [{ emoji: '👕', name: 'T恤' }, { emoji: '👚', name: '衬衫' }, { emoji: '🧥', name: '外套' }, { emoji: '🦺', name: '马甲' }, { emoji: '🥼', name: '实验袍' }];
  var OUTFIT_BOTTOMS = [{ emoji: '👖', name: '长裤' }, { emoji: '🩳', name: '短裤' }, { emoji: '👗', name: '背带裙' }, { emoji: '🩱', name: '运动裤' }, { emoji: '🥾', name: '工装裤' }];

  function genWorkshop6(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      var cTop = randInt(rng, 2, 4);
      var cBot = randInt(rng, 2, 4);
      var ans1 = cTop * cBot;
      return {
        id: 'workshop-6',
        tag: '搭配中的学问',
        mode: 'outfit-match',
        tier: tier,
        reverse: false,
        banned: 0,
        groups: [
          { label: '上衣', items: OUTFIT_TOPS.slice(0, cTop) },
          { label: '下装', items: OUTFIT_BOTTOMS.slice(0, cBot) }
        ],
        prompt: '橙橙有 ' + cTop + ' 件上衣和 ' + cBot + ' 条下装，1 件上衣配 1 条下装，一共有多少种不同的穿法？',
        answer: String(ans1),
        hint: '每件上衣都可以配 ' + cBot + ' 条下装，用乘法：' + cTop + ' × ' + cBot + ' = ' + ans1 + ' 种穿法！'
      };
    } else if (tier === 2) {
      if (randInt(rng, 0, 1) === 0) {
        var cT2 = randInt(rng, 3, 5);
        var cB2 = randInt(rng, 3, 5);
        return {
          id: 'workshop-6',
          tag: '搭配中的学问',
          mode: 'outfit-match',
          tier: tier,
          reverse: false,
          banned: 0,
          groups: [
            { label: '上衣', items: OUTFIT_TOPS.slice(0, cT2) },
            { label: '下装', items: OUTFIT_BOTTOMS.slice(0, cB2) }
          ],
          prompt: '小狐狸衣柜有 ' + cT2 + ' 件上衣和 ' + cB2 + ' 条下装，选 1 件上衣和 1 条下装，共有多少种穿法？',
          answer: String(cT2 * cB2),
          hint: '有序连线不漏不重：' + cT2 + ' × ' + cB2 + ' = ' + (cT2 * cB2) + ' 种！'
        };
      } else {
        var cH = randInt(rng, 2, 3);
        var cTm = randInt(rng, 2, 3);
        var cBm = randInt(rng, 2, 3);
        var ansM = cH * cTm * cBm;
        return {
          id: 'workshop-6',
          tag: '搭配中的学问',
          mode: 'outfit-match',
          tier: tier,
          reverse: false,
          banned: 0,
          groups: [
            { label: '帽子', items: OUTFIT_HATS.slice(0, cH) },
            { label: '上衣', items: OUTFIT_TOPS.slice(0, cTm) },
            { label: '下装', items: OUTFIT_BOTTOMS.slice(0, cBm) }
          ],
          prompt: '有 ' + cH + ' 顶帽子、' + cTm + ' 件上衣和 ' + cBm + ' 条下装，各选 1 件，共有多少种不同穿法？',
          answer: String(ansM),
          hint: '三类搭配用连乘：' + cH + ' × ' + cTm + ' × ' + cBm + ' = ' + ansM + ' 种！'
        };
      }
    } else {
      if (randInt(rng, 0, 1) === 0) {
        var top3 = randInt(rng, 3, 5);
        var bot3 = randInt(rng, 3, 6);
        var tot3 = top3 * bot3;
        return {
          id: 'workshop-6',
          tag: '搭配中的学问',
          mode: 'outfit-match',
          tier: tier,
          reverse: true,
          banned: 0,
          groups: [
            { label: '已知上衣', items: OUTFIT_TOPS.slice(0, top3) }
          ],
          totalWays: tot3,
          prompt: '橙橙有 ' + top3 + ' 件不同的上衣，搭配若干条下装，一共能配出 ' + tot3 + ' 种穿法。她有几条下装？',
          answer: String(bot3),
          hint: '上衣 × 下装 = 总穿法，反过来算除法：' + tot3 + ' ÷ ' + top3 + ' = ' + bot3 + ' 条！'
        };
      } else {
        var ch3 = randInt(rng, 2, 3);
        var ct3 = randInt(rng, 2, 3);
        var cb3 = randInt(rng, 2, 3);
        var raw3 = ch3 * ct3 * cb3;
        var ans3 = raw3 - 1;
        return {
          id: 'workshop-6',
          tag: '搭配中的学问',
          mode: 'outfit-match',
          tier: tier,
          reverse: false,
          banned: 1,
          groups: [
            { label: '帽子', items: OUTFIT_HATS.slice(0, ch3) },
            { label: '上衣', items: OUTFIT_TOPS.slice(0, ct3) },
            { label: '下装', items: OUTFIT_BOTTOMS.slice(0, cb3) }
          ],
          prompt: '有 ' + ch3 + ' 顶帽子、' + ct3 + ' 件上衣、' + cb3 + ' 条下装，但其中 1 种「' + OUTFIT_HATS[0].name + '+' + OUTFIT_TOPS[0].name + '+' + OUTFIT_BOTTOMS[0].name + '」撞色不能穿。一共有多少种合适穿法？',
          answer: String(ans3),
          hint: '先算总搭配：' + ch3 + '×' + ct3 + '×' + cb3 + '=' + raw3 + ' 种，再减去不能穿的 1 种，得 ' + ans3 + ' 种！'
        };
      }
    }
  }

  // 乘除工坊 Boss：工坊总装机
  function genWorkshopBoss(tier, rng) {
    rng = rng || Math.random;
    var p1A = tier === 1 ? randInt(rng, 12, 24) : randInt(rng, 22, 48);
    var p1B = tier === 1 ? randInt(rng, 3, 4) : randInt(rng, 4, 7);
    var p1Ans = p1A * p1B;

    var totalM = randInt(rng, 2, 5);
    var cutDm = randInt(rng, 6, totalM * 10 - 8);
    var p2Ans = totalM * 10 - cutDm;

    var c1 = randInt(rng, 2, 3);
    var c2 = randInt(rng, 3, 4);
    var c3 = tier === 3 ? randInt(rng, 2, 3) : 1;
    var p3Ans = c1 * c2 * c3;
    var p3Desc = tier === 3
      ? (c1 + '种机翼 × ' + c2 + '种颜色 × ' + c3 + '种贴花')
      : (c1 + '种机翼 × ' + c2 + '种涂色');

    return {
      id: 'workshop-boss',
      tag: '工坊总装Boss',
      mode: 'workshop-boss',
      tier: tier,
      p1A: p1A,
      p1B: p1B,
      totalM: totalM,
      cutDm: cutDm,
      c1: c1,
      c2: c2,
      c3: c3,
      p3Desc: p3Desc,
      prompt: '松鼠工程师要总装超级飞行器！请按顺序完成 3 项工坊验收任务：',
      answer: { p1: p1Ans, p2: p2Ans, p3: p3Ans },
      hint: '① ' + p1A + '×' + p1B + '=' + p1Ans + '；② ' + totalM + '米=' + (totalM * 10) + '分米，减 ' + cutDm + ' 得 ' + p2Ans + ' 分米；③ 搭配方案数 = ' + p3Ans + ' 种！'
    };
  }

  // ---------------- 图形城堡（第二版） ----------------
  // 第1关：角的识别站
  function genCastle1(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      if (randInt(rng, 0, 1) === 0) {
        var shapeKind = pick(rng, ['valid', 'curved', 'gap', 'line']);
        var isAngle = shapeKind === 'valid';
        var reasonMap = {
          valid: '它有 1 个尖尖的顶点和 2 条直直的边，所以是角！',
          curved: '它有一条弯弯的曲边，不是直直的边，所以不是角！',
          gap: '两条边没有连到一个顶点上，所以不是角！',
          line: '这只是一条直线，没有角尖转折，所以不是角！'
        };
        return {
          id: 'castle-1',
          tag: '认识角',
          mode: 'angle-judge',
          subType: 'is-angle',
          shapeKind: shapeKind,
          tier: tier,
          prompt: '仔细观察下图，它是一个角吗？',
          choices: ['是角', '不是角'],
          answer: isAngle ? '是角' : '不是角',
          hint: reasonMap[shapeKind]
        };
      } else {
        var kind = pick(rng, ['acute', 'right', 'obtuse']);
        var deg = kind === 'right' ? 90 : (kind === 'acute' ? randInt(rng, 35, 62) : randInt(rng, 118, 148));
        var labelMap = { acute: '锐角', right: '直角', obtuse: '钝角' };
        return {
          id: 'castle-1',
          tag: '认识角',
          mode: 'angle-judge',
          subType: 'angle-type',
          deg: deg,
          rot: 0,
          tier: tier,
          prompt: '这个角是什么角？（可以点“三角板比一比”哦！）',
          choices: ['锐角', '直角', '钝角'],
          answer: labelMap[kind],
          hint: '用三角板直角比一比：比直角小是锐角，正好重合是直角，比直角大是钝角！当前角度是 ' + deg + '°。'
        };
      }
    } else if (tier === 2) {
      var kind2 = pick(rng, ['acute', 'right', 'obtuse']);
      var deg2 = kind2 === 'right' ? 90 : (kind2 === 'acute' ? randInt(rng, 32, 65) : randInt(rng, 115, 150));
      var rot2 = randInt(rng, 0, 35) * 10;
      var labelMap2 = { acute: '锐角', right: '直角', obtuse: '钝角' };
      return {
        id: 'castle-1',
        tag: '认识角',
        mode: 'angle-judge',
        subType: 'angle-type',
        deg: deg2,
        rot: rot2,
        tier: tier,
        prompt: '角转了个身！快来判别它是什么角？',
        choices: ['锐角', '直角', '钝角'],
        answer: labelMap2[kind2],
        hint: '不管角怎么旋转，大小都不变！点“三角板比一比”就能轻松判断它是' + labelMap2[kind2] + '。'
      };
    } else {
      if (randInt(rng, 0, 1) === 0) {
        var hour = pick(rng, [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
        var ansC = (hour === 3 || hour === 9) ? '直角' : ((hour === 1 || hour === 2 || hour === 10 || hour === 11) ? '锐角' : '钝角');
        return {
          id: 'castle-1',
          tag: '认识角',
          mode: 'angle-judge',
          subType: 'clock-angle',
          hour: hour,
          tier: tier,
          prompt: '钟表上正好 ' + hour + ':00 时，时针和分针形成的较小的角是什么角？',
          choices: ['锐角', '直角', '钝角'],
          answer: ansC,
          hint: '3时和9时正好是直角（隔 3 大格）；1、2、10、11时不到 3 大格是锐角；4、5、7、8时超过 3 大格是钝角！'
        };
      } else {
        var fig = pick(rng, [
          { figId: 'rect', name: '长方形', ans: '4' },
          { figId: 'right-trap', name: '直角梯形', ans: '2' },
          { figId: 'right-tri', name: '直角三角形', ans: '1' },
          { figId: 'l-shape', name: 'L形城堡砖块', ans: '5' }
        ]);
        return {
          id: 'castle-1',
          tag: '认识角',
          mode: 'angle-judge',
          subType: 'count-right',
          figId: fig.figId,
          tier: tier,
          prompt: '数一数：下面这个「' + fig.name + '」的图形内部一共有几个直角？',
          choices: uniqueChoices(rng, fig.ans, ['1', '2', '3', '4', '5', '6'], 4),
          answer: fig.ans,
          hint: '用小眼睛找图形里直直的、像小方块一样的拐角：' + fig.name + '内部共有 ' + fig.ans + ' 个直角！'
        };
      }
    }
  }

  // 第2关：图形实验室（长方形与正方形）
  function genCastle2(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      if (randInt(rng, 0, 1) === 0) {
        var isSq = randInt(rng, 0, 1) === 0;
        if (isSq) {
          var side = randInt(rng, 5, 16);
          return {
            id: 'castle-2',
            tag: '长方形与正方形',
            mode: 'shape-lab',
            kind: 'sq-side',
            side: side,
            inputSuffix: '厘米',
            tier: tier,
            prompt: '正方形四条边都相等，已知左边长 ' + side + ' 厘米，顶边长多少厘米？',
            answer: String(side),
            hint: '正方形的四条边一样长，所以顶边也是 ' + side + ' 厘米！'
          };
        } else {
          var L = randInt(rng, 10, 22);
          var W = randInt(rng, 5, L - 3);
          var askLong = randInt(rng, 0, 1) === 0;
          return {
            id: 'castle-2',
            tag: '长方形与正方形',
            mode: 'shape-lab',
            kind: 'rect-side',
            L: L,
            W: W,
            askLong: askLong,
            inputSuffix: '厘米',
            tier: tier,
            prompt: '长方形对边相等，' + (askLong ? ('已知底边长 ' + L + ' 厘米，问号顶边长多少厘米？') : ('已知左边宽 ' + W + ' 厘米，问号右边宽多少厘米？')),
            answer: String(askLong ? L : W),
            hint: '长方形对边一样长，所以问号边长是 ' + (askLong ? L : W) + ' 厘米！'
          };
        }
      } else {
        var L2 = randInt(rng, 8, 16);
        var W2 = randInt(rng, 4, L2 - 2);
        var perim = (L2 + W2) * 2;
        return {
          id: 'castle-2',
          tag: '长方形与正方形',
          mode: 'shape-lab',
          kind: 'rect-perim',
          L: L2,
          W: W2,
          inputSuffix: '厘米',
          tier: tier,
          prompt: '给长 ' + L2 + ' 厘米、宽 ' + W2 + ' 厘米的长方形画框围一圈金边，四条边总长是多少厘米？',
          answer: String(perim),
          hint: '长方形有 2 条长和 2 条宽：(' + L2 + ' + ' + W2 + ') × 2 = ' + perim + ' 厘米！'
        };
      }
    } else if (tier === 2) {
      var Wc = randInt(rng, 5, 12);
      var Lc = Wc + randInt(rng, 2, 10);
      if (Lc === 2 * Wc) Lc += 1;
      var remSide = Lc - Wc;
      var askMode = randInt(rng, 0, 2);
      if (askMode === 0) {
        return {
          id: 'castle-2',
          tag: '长方形与正方形',
          mode: 'shape-lab',
          kind: 'cut-sq',
          L: Lc,
          W: Wc,
          askPart: 'sq',
          inputSuffix: '厘米',
          tier: tier,
          prompt: '从一张长 ' + Lc + ' 厘米、宽 ' + Wc + ' 厘米的长方形彩纸里剪出一个最大的正方形，这个正方形的边长是多少厘米？',
          answer: String(Wc),
          hint: '最大正方形的边长等于长方形的宽（短边），所以是 ' + Wc + ' 厘米！'
        };
      } else {
        var askShort = askMode === 1;
        var sMin = Math.min(Wc, remSide);
        var sMax = Math.max(Wc, remSide);
        return {
          id: 'castle-2',
          tag: '长方形与正方形',
          mode: 'shape-lab',
          kind: 'cut-sq',
          L: Lc,
          W: Wc,
          askPart: askShort ? 'rem-short' : 'rem-long',
          inputSuffix: '厘米',
          tier: tier,
          prompt: '从长 ' + Lc + ' 厘米、宽 ' + Wc + ' 厘米的长方形纸剪出最大正方形后，剩下的小长方形的' + (askShort ? '宽（短边）' : '长（长边）') + '是多少厘米？',
          answer: String(askShort ? sMin : sMax),
          hint: '剪掉宽 ' + Wc + ' 厘米的正方形后，剩下一边是 ' + Wc + ' 厘米，另一边是 ' + Lc + '−' + Wc + '=' + remSide + ' 厘米，较' + (askShort ? '短' : '长') + '的边是 ' + (askShort ? sMin : sMax) + ' 厘米！'
        };
      }
    } else {
      if (randInt(rng, 0, 1) === 0) {
        var s = randInt(rng, 4, 12);
        var newL = s * 2;
        var newPerim = (newL + s) * 2;
        return {
          id: 'castle-2',
          tag: '长方形与正方形',
          mode: 'shape-lab',
          kind: 'join-sq',
          side: s,
          inputSuffix: '厘米',
          tier: tier,
          prompt: '把两个边长都是 ' + s + ' 厘米的正方形并排拼成一个大长方形，大长方形的四条边总长是多少厘米？',
          answer: String(newPerim),
          hint: '拼完后大长方形的长是 ' + s + '+' + s + '=' + newL + ' 厘米，宽还是 ' + s + ' 厘米，总边长 (' + newL + '+' + s + ')×2 = ' + newPerim + ' 厘米！'
        };
      } else {
        var sqS = randInt(rng, 5, 18);
        var wire = sqS * 4;
        return {
          id: 'castle-2',
          tag: '长方形与正方形',
          mode: 'shape-lab',
          kind: 'wire-sq',
          wire: wire,
          side: sqS,
          inputSuffix: '厘米',
          tier: tier,
          prompt: '用一根长 ' + wire + ' 厘米的铁丝正好围成一个正方形（没有剩余），正方形的边长是多少厘米？',
          answer: String(sqS),
          hint: '正方形 4 条边一样长：' + wire + ' ÷ 4 = ' + sqS + ' 厘米！'
        };
      }
    }
  }

  // 第3关：图形侦探数一数（有序计数）
  var COUNT_PUZZLES = {
    1: [
      { kind: 'rects-2', prompt: '仔细数一数，下图一共有多少个长方形？（记得把拼起来的大长方形也算上哦！）', ans: 3, suffix: '个', hint: '有序数：单个小长方形 2 个 + 2 个拼成的 1 个 = 3 个！' },
      { kind: 'rects-3', prompt: '仔细数一数，下图一共有多少个长方形？', ans: 6, suffix: '个', hint: '有序数：单格 3 个 + 两格 2 个 + 三格 1 个 = 3+2+1 = 6 个！' },
      { kind: 'tris-2', prompt: '数一数，下图一共有多少个三角形？', ans: 3, suffix: '个', hint: '有序数：小三角形 2 个 + 拼起来的大三角形 1 个 = 3 个！' },
      { kind: 'tris-3', prompt: '数一数，下图一共有多少个三角形？', ans: 6, suffix: '个', hint: '有序数：单块 3 个 + 两块合 2 个 + 三块合 1 个 = 6 个！' }
    ],
    2: [
      { kind: 'sq-2x2', prompt: '数一数，这个「田」字格里一共有多少个正方形？', ans: 5, suffix: '个', hint: '有序数：小正方形 4 个 + 最外圈大正方形 1 个 = 5 个！' },
      { kind: 'rects-4', prompt: '数一数，这排 4 个小格子一共能组成多少个长方形？', ans: 10, suffix: '个', hint: '公式规律：4+3+2+1 = 10 个！' },
      { kind: 'rays-3', prompt: '从同一个顶点画出 3 条射线，一共能组成多少个角？', ans: 3, suffix: '个', hint: '有序数：小角 2 个 + 大角 1 个 = 2+1 = 3 个！' },
      { kind: 'rays-4', prompt: '从同一个顶点画出 4 条射线，一共能组成多少个角？', ans: 6, suffix: '个', hint: '有序数：单角 3 个 + 组合角 2 个 + 最大角 1 个 = 3+2+1 = 6 个！' }
    ],
    3: [
      { kind: 'sq-3x2', prompt: '大挑战！下图一共有多少个正方形？', ans: 8, suffix: '个', hint: '按大小数：1×1 小正方形有 6 个 + 2×2 大正方形有 2 个 = 8 个！' },
      { kind: 'rects-2x2', prompt: '大挑战！这个「田」字格里一共有多少个长方形（正方形也是特殊的长方形）？', ans: 9, suffix: '个', hint: '有序数：1×1 有 4 个，横向 2 格有 2 个，纵向 2 格有 2 个，2×2 大格有 1 个，共 9 个！' },
      { kind: 'rays-5', prompt: '大挑战！从同一个顶点画出 5 条射线，一共能组成多少个角？', ans: 10, suffix: '个', hint: '规律：4+3+2+1 = 10 个角！' }
    ]
  };

  function genCastle3(tier, rng) {
    rng = rng || Math.random;
    var p = pick(rng, COUNT_PUZZLES[tier] || COUNT_PUZZLES[1]);
    return {
      id: 'castle-3',
      tag: '图形计数与规律',
      mode: 'count-shapes',
      kind: p.kind,
      inputSuffix: p.suffix,
      tier: tier,
      prompt: p.prompt,
      answer: String(p.ans),
      hint: p.hint
    };
  }

  // 第4关：多角度观察台（我们生活的空间一）
  var DIR_NAMES = { front: '前面', back: '后面', left: '左面', right: '右面' };
  var SINGLE_MODELS = [
    { model: 'cup', name: '带把手的茶杯', hintMap: { front: '把手在右边', back: '把手在左边', left: '把手正对眼睛挡住杯身', right: '把手被杯身挡住看不见' } },
    { model: 'car', name: '朝左开的小汽车', hintMap: { front: '看到小汽车的左侧车门和朝左的车头', back: '看到车门和朝右的车头', left: '看到正正的车头大灯', right: '看到车尾红灯' } },
    { model: 'house', name: '右侧有烟囱的小屋', hintMap: { front: '正门在前面，烟囱在屋顶右边', back: '背面没大门，烟囱在屋顶左边', left: '从左面看只有斜屋顶侧墙', right: '从右面看烟囱正好在头顶中间' } },
    { model: 'duck', name: '朝左游的小鸭子', hintMap: { front: '鸭头朝左，尾巴翘在右边', back: '鸭头朝右，尾巴翘在左边', left: '正对鸭嘴巴', right: '正对圆圆的小尾巴' } }
  ];
  var PAIR_MODELS = [
    { model: 'ball-cube', name: '左球右正方体', hintMap: { front: '左边是圆球，右边是正方体', back: '站到背面左右相反：左正方体右圆球', left: '圆球挡在前面，后面露出高一点的正方体角', right: '正方体在前面挡住了后面的圆球' } },
    { model: 'cyl-box', name: '左高圆柱右矮方盒', hintMap: { front: '左高圆柱，右矮方盒', back: '站到背面左右相反：左矮方盒右高圆柱', left: '高圆柱在前面完全挡住矮方盒', right: '矮方盒在前面，后面露出高圆柱顶' } },
    { model: 'kettle-cup', name: '左大茶壶右小茶杯', hintMap: { front: '左大茶壶，右小茶杯', back: '站到背面：左小茶杯右大茶壶', left: '大茶壶在前挡住小茶杯', right: '小茶杯在前，大茶壶露在后面' } }
  ];

  // 预校验 3~4 块立体积木（严格确保每个结构在当前视角矩阵和 3 个干扰矩阵串互不相同）
  // 网格坐标：x=左(0)..右(1), y=后(0)..前(1), 值为高度(0/1/2)
  var BLOCK_SETS = [
    {
      id: 'b1',
      label: 'L型积木组',
      heights: [[1, 1], [2, 0]], // [后行: 后左,后右], [前行: 前左,前右]
      ask: 'front',
      matrix: [[1, 0], [1, 1]], // 从前面看：[上层: 左高2?有, 右高2?无] [底层: 左, 右]
      wrong: [
        [[0, 1], [1, 1]],
        [[1, 1], [1, 1]],
        [[1, 0], [1, 0]]
      ]
    },
    {
      id: 'b2',
      label: '阶梯小塔',
      heights: [[2, 1], [1, 0]],
      ask: 'right',
      matrix: [[1, 0], [1, 1]], // 右面看：左是前(0,1)->1，右是后(1,2)->2
      wrong: [
        [[0, 1], [1, 1]],
        [[1, 1], [1, 1]],
        [[0, 0], [1, 1]]
      ]
    },
    {
      id: 'b3',
      label: '高低双柱',
      heights: [[0, 2], [1, 0]],
      ask: 'front',
      matrix: [[0, 1], [1, 1]],
      wrong: [
        [[1, 0], [1, 1]],
        [[0, 1], [0, 1]],
        [[1, 1], [1, 1]]
      ]
    },
    {
      id: 'b4',
      label: '城堡拐角',
      heights: [[2, 2], [1, 0]],
      ask: 'top',
      matrix: [[1, 1], [1, 0]],
      wrong: [
        [[1, 1], [0, 1]],
        [[1, 0], [1, 1]],
        [[1, 1], [1, 1]]
      ]
    },
    {
      id: 'b5',
      label: '前高后低桥',
      heights: [[1, 0], [2, 1]],
      ask: 'front',
      matrix: [[1, 0], [1, 1]],
      wrong: [
        [[0, 1], [1, 1]],
        [[1, 1], [1, 0]],
        [[1, 1], [1, 1]]
      ]
    },
    {
      id: 'b6',
      label: '对角小墩',
      heights: [[1, 0], [0, 2]],
      ask: 'top',
      matrix: [[1, 0], [0, 1]],
      wrong: [
        [[0, 1], [1, 0]],
        [[1, 1], [0, 1]],
        [[1, 0], [1, 0]]
      ]
    }
  ];

  // 计算立体积木指定视角的真实 2x2 视图矩阵
  function computeBlockView(heights, view) {
    // heights[y][x], y=0(后), y=1(前), x=0(左), x=1(右)
    if (view === 'top') {
      return [
        [heights[0][0] > 0 ? 1 : 0, heights[0][1] > 0 ? 1 : 0],
        [heights[1][0] > 0 ? 1 : 0, heights[1][1] > 0 ? 1 : 0]
      ];
    }
    var colMax;
    if (view === 'front') {
      colMax = [Math.max(heights[0][0], heights[1][0]), Math.max(heights[0][1], heights[1][1])];
    } else if (view === 'back') {
      colMax = [Math.max(heights[0][1], heights[1][1]), Math.max(heights[0][0], heights[1][0])];
    } else if (view === 'left') {
      colMax = [Math.max(heights[0][0], heights[0][1]), Math.max(heights[1][0], heights[1][1])];
    } else {
      colMax = [Math.max(heights[1][0], heights[1][1]), Math.max(heights[0][0], heights[0][1])];
    }
    return [
      [colMax[0] >= 2 ? 1 : 0, colMax[1] >= 2 ? 1 : 0],
      [colMax[0] >= 1 ? 1 : 0, colMax[1] >= 1 ? 1 : 0]
    ];
  }

  function matKey(m) {
    return m[0].join('') + '/' + m[1].join('');
  }

  function genCastle4(tier, rng) {
    rng = rng || Math.random;
    if (tier === 1) {
      var m1 = pick(rng, SINGLE_MODELS);
      var targetDir = pick(rng, ['front', 'back', 'left', 'right']);
      var opts1 = shuffle(rng, ['front', 'back', 'left', 'right']).map(function (v) {
        return { key: v, model: m1.model };
      });
      return {
        id: 'castle-4',
        tag: '观察物体',
        mode: 'observe-3d',
        subType: 'single',
        model: m1.model,
        view: targetDir,
        options: opts1,
        tier: tier,
        prompt: '小狐狸站在「' + DIR_NAMES[targetDir] + '」观察' + m1.name + '，它看到的是哪一幅图？',
        answer: targetDir,
        hint: '想象自己坐到「' + DIR_NAMES[targetDir] + '」去观察：' + m1.hintMap[targetDir] + '！'
      };
    } else if (tier === 2) {
      var m2 = pick(rng, PAIR_MODELS);
      var dir2 = pick(rng, ['front', 'back', 'left', 'right']);
      var opts2 = shuffle(rng, ['front', 'back', 'left', 'right']).map(function (v) {
        return { key: v, model: m2.model };
      });
      return {
        id: 'castle-4',
        tag: '观察物体',
        mode: 'observe-3d',
        subType: 'pair',
        model: m2.model,
        view: dir2,
        options: opts2,
        tier: tier,
        prompt: '桌上放着' + m2.name + '，从「' + DIR_NAMES[dir2] + '」看过去是哪一幅画面？',
        answer: dir2,
        hint: m2.hintMap[dir2] + '！注意左右和前后遮挡关系哦。'
      };
    } else {
      var b = pick(rng, BLOCK_SETS);
      var trueMat = computeBlockView(b.heights, b.ask);
      var trueKey = matKey(trueMat);
      var seen = {};
      seen[trueKey] = true;
      var candidates = [{ key: trueKey, matrix: trueMat }];
      var poolW = b.wrong.concat([
        [[1, 1], [1, 0]],
        [[1, 1], [0, 1]],
        [[0, 1], [1, 0]],
        [[1, 0], [0, 1]],
        [[1, 0], [1, 1]],
        [[0, 1], [1, 1]]
      ]);
      for (var i = 0; i < poolW.length && candidates.length < 4; i++) {
        var wk = matKey(poolW[i]);
        if (!seen[wk]) {
          seen[wk] = true;
          candidates.push({ key: wk, matrix: poolW[i] });
        }
      }
      var dirCN = b.ask === 'top' ? '上面（俯视图）' : (DIR_NAMES[b.ask] + '（平视图）');
      return {
        id: 'castle-4',
        tag: '观察物体',
        mode: 'observe-3d',
        subType: 'blocks',
        heights: b.heights,
        view: b.ask,
        options: shuffle(rng, candidates),
        tier: tier,
        prompt: '仔细观察这组「' + b.label + '」，从「' + dirCN + '」看到的平面形状是哪一个？',
        answer: trueKey,
        hint: '把眼睛贴到' + dirCN + '去看：有积木叠两层的高格涂亮，没有积木的空位留白！'
      };
    }
  }

  // 第5关：调查与正字表（调查与记录）
  var SURVEY_THEMES = [
    { title: '最喜欢的城堡动物', items: [{ name: '小兔', emoji: '🐰' }, { name: '小鹿', emoji: '🦌' }, { name: '小熊', emoji: '🐻' }, { name: '松鼠', emoji: '🐿️' }] },
    { title: '班会最想吃的水果', items: [{ name: '草莓', emoji: '🍓' }, { name: '西瓜', emoji: '🍉' }, { name: '苹果', emoji: '🍎' }, { name: '葡萄', emoji: '🍇' }] },
    { title: '最喜欢的兴趣社团', items: [{ name: '画画', emoji: '🎨' }, { name: '唱歌', emoji: '🎵' }, { name: '积木', emoji: '🧱' }, { name: '跳绳', emoji: '🤸' }] }
  ];

  function genCastle5(tier, rng) {
    rng = rng || Math.random;
    var theme = pick(rng, SURVEY_THEMES);
    // 生成 4 个互不相等的票数，确保冠军唯一
    var cnts = [];
    while (cnts.length < 4) {
      var v = randInt(rng, 4, tier === 1 ? 14 : 18);
      if (cnts.indexOf(v) < 0) cnts.push(v);
    }
    var rows = theme.items.map(function (it, idx) {
      return { name: it.name, emoji: it.emoji, count: cnts[idx] };
    });
    var sorted = rows.slice().sort(function (a, b) { return b.count - a.count; });
    var total = rows.reduce(function (s, r) { return s + r.count; }, 0);

    if (tier === 1) {
      if (randInt(rng, 0, 1) === 0) {
        var tgt = pick(rng, rows);
        return {
          id: 'castle-5',
          tag: '调查与记录',
          mode: 'tally-chart',
          subType: 'input',
          inputSuffix: '票',
          surveyTitle: theme.title,
          rows: rows,
          tier: tier,
          prompt: '看「正」字统计表：一个完整的「正」字代表 5 票。投给「' + tgt.emoji + tgt.name + '」的有多少票？',
          answer: String(tgt.count),
          hint: tgt.name + '有 ' + Math.floor(tgt.count / 5) + ' 个完整的“正”字（' + (Math.floor(tgt.count / 5) * 5) + '票），再加 ' + (tgt.count % 5) + ' 笔，一共 ' + tgt.count + ' 票！'
        };
      } else {
        var askMax = randInt(rng, 0, 1) === 0;
        var win = askMax ? sorted[0] : sorted[3];
        return {
          id: 'castle-5',
          tag: '调查与记录',
          mode: 'tally-chart',
          subType: 'choice',
          surveyTitle: theme.title,
          rows: rows,
          choices: rows.map(function (r) { return r.name; }),
          tier: tier,
          prompt: '看「正」字统计表，得票' + (askMax ? '最多' : '最少') + '的是哪一项？',
          answer: win.name,
          hint: '数一数每行票数：' + rows.map(function (r) { return r.name + r.count + '票'; }).join('，') + '。所以' + (askMax ? '最多' : '最少') + '的是' + win.name + '！'
        };
      }
    } else if (tier === 2) {
      if (randInt(rng, 0, 1) === 0) {
        var diff = sorted[0].count - sorted[3].count;
        return {
          id: 'castle-5',
          tag: '调查与记录',
          mode: 'tally-chart',
          subType: 'input',
          inputSuffix: '票',
          surveyTitle: theme.title,
          rows: rows,
          tier: tier,
          prompt: '看「正」字统计表：第一名比最后一名多多少票？',
          answer: String(diff),
          hint: '第一名是' + sorted[0].name + '（' + sorted[0].count + '票），最后一名是' + sorted[3].name + '（' + sorted[3].count + '票），相差 ' + diff + ' 票！'
        };
      } else {
        return {
          id: 'castle-5',
          tag: '调查与记录',
          mode: 'tally-chart',
          subType: 'input',
          inputSuffix: '人',
          surveyTitle: theme.title,
          rows: rows,
          tier: tier,
          prompt: '每人投 1 票，看「正」字统计表算一算：这次一共调查了多少人？',
          answer: String(total),
          hint: '把四项票数相加：' + rows.map(function (r) { return r.count; }).join(' + ') + ' = ' + total + ' 人！'
        };
      }
    } else {
      if (randInt(rng, 0, 1) === 0) {
        // 补票推理（严格避免平票）
        var lead = sorted[0].count - sorted[1].count;
        var willChange = randInt(rng, 0, 1) === 1;
        var absent = willChange ? (lead + randInt(rng, 1, 3)) : Math.max(1, lead - 1);
        if (sorted[1].count + absent === sorted[0].count) absent += 1;
        var changeAns = (sorted[1].count + absent > sorted[0].count) ? '会改变' : '不会改变';
        return {
          id: 'castle-5',
          tag: '调查与记录',
          mode: 'tally-chart',
          subType: 'choice',
          surveyTitle: theme.title,
          rows: rows,
          choices: ['会改变', '不会改变'],
          tier: tier,
          prompt: '今天还有 ' + absent + ' 位同学请假没投票。如果他们回来全都投给第二名「' + sorted[1].name + '」，冠军结果会不会改变？',
          answer: changeAns,
          hint: '第一名' + sorted[0].name + '有 ' + sorted[0].count + ' 票，第二名' + sorted[1].name + '有 ' + sorted[1].count + ' 票；加上 ' + absent + ' 票变成 ' + (sorted[1].count + absent) + ' 票，所以' + changeAns + '！'
        };
      } else {
        // 已知总人数反推未知项
        var hideIdx = randInt(rng, 0, 3);
        var hideRow = rows[hideIdx];
        var dispRows = rows.map(function (r, idx) {
          return idx === hideIdx ? { name: r.name, emoji: r.emoji, count: r.count, hidden: true } : r;
        });
        return {
          id: 'castle-5',
          tag: '调查与记录',
          mode: 'tally-chart',
          subType: 'input',
          inputSuffix: '票',
          surveyTitle: theme.title,
          rows: dispRows,
          tier: tier,
          prompt: '全班共有 ' + total + ' 人每人投了 1 票，表里「' + hideRow.name + '」被墨水挡住了，它是多少票？',
          answer: String(hideRow.count),
          hint: '先算其他 3 项共 ' + (total - hideRow.count) + ' 票，再用总人数 ' + total + ' − ' + (total - hideRow.count) + ' = ' + hideRow.count + ' 票！'
        };
      }
    }
  }

  // 第6关：城堡图形大混战（概念辨析与综合）
  var CONCEPT_POOL = {
    1: [
      { q: '长方形有几个直角？', a: '4个', wrong: ['2个', '3个', '5个'], hint: '长方形的 4 个角都是方方正正的直角！' },
      { q: '正方形的四条边有什么特点？', a: '四条边都相等', wrong: ['只有对边相等', '三条边相等', '全都不相等'], hint: '正方形四条边一样长，四个角都是直角！' },
      { q: '把一个角画在纸上，两条边画得越长，角的大小会？', a: '不变', wrong: ['变大', '变小', '变成直角'], hint: '角的大小只跟两条边张开的大小有关，和边画多长无关！' },
      { q: '下面哪个角一定比直角小？', a: '锐角', wrong: ['钝角', '平角', '周角'], hint: '锐角比直角小，钝角比直角大！' }
    ],
    2: [
      { q: '用 10 倍放大镜看一个 30° 的锐角，看到的角大小会？', a: '不变', wrong: ['变成300°', '变大一点', '变成钝角'], hint: '放大镜只是放大了边的长度和粗细，两条边张开程度没变，所以角的大小不变！' },
      { q: '拉动长方形活动木框的斜对角，它变成平行四边形后，四条边的长度？', a: '不变', wrong: ['变长', '变短', '无法确定'], hint: '木棍长度没变，只是角的大小变了！' },
      { q: '一个正方形剪去 1 个角，剩下的图形最多可能有几个角？', a: '5个', wrong: ['3个', '4个', '6个'], hint: '沿相邻两边各剪掉一个小三角，原 4 个角少 1 多 2，最多有 5 个角！' },
      { q: '从同一位置观察一个正方体，最多能同时看到它的几个面？', a: '3个', wrong: ['2个', '4个', '6个'], hint: '对着正方体一个顶点看，最多同时看到前面、上面和侧面共 3 个面！' }
    ],
    3: [
      { q: '两个完全一样的直角三角形，可以拼成一个？', a: '长方形', wrong: ['圆形', '五边形', '球体'], hint: '把斜边贴在一起，正好可以拼成一个长方形！' },
      { q: '钟表上 10:00 时，时针和分针形成的较小角是什么角？', a: '锐角', wrong: ['直角', '钝角', '直线'], hint: '10 时到 12 时只差 2 大格，比 3 大格的直角小，是锐角！' },
      { q: '把一张长 16 厘米、宽 6 厘米的长方形纸，最多能剪出几个边长 6 厘米的正方形？', a: '2个', wrong: ['1个', '3个', '4个'], hint: '16 里最多有 2 个 6（2×6=12，还剩 4 厘米不够再剪第 3 个）！' },
      { q: '三角板上最大的角是什么角？', a: '直角', wrong: ['锐角', '钝角', '都不对'], hint: '每把标准三角板都有 1 个直角和 2 个锐角，最大的是直角！' }
    ]
  };

  function genCastle6(tier, rng) {
    rng = rng || Math.random;
    var item = pick(rng, CONCEPT_POOL[tier] || CONCEPT_POOL[1]);
    return {
      id: 'castle-6',
      tag: '图形空间综合',
      mode: 'choice',
      tier: tier,
      prompt: item.q,
      choices: shuffle(rng, [item.a].concat(item.wrong)),
      answer: item.a,
      hint: item.hint
    };
  }

  // 图形城堡 Boss：城堡竣工大典
  function genCastleBoss(tier, rng) {
    rng = rng || Math.random;
    var aKind = pick(rng, ['acute', 'right', 'obtuse']);
    var deg = aKind === 'right' ? 90 : (aKind === 'acute' ? randInt(rng, 35, 62) : randInt(rng, 118, 148));
    var rot = tier === 1 ? 0 : randInt(rng, 0, 35) * 10;
    var aLabel = aKind === 'right' ? '直角' : (aKind === 'acute' ? '锐角' : '钝角');

    var W = randInt(rng, 5, 10);
    var L = W + randInt(rng, 3, 9);
    if (L === 2 * W) L += 1;
    var remShort = Math.min(W, L - W);

    var theme = pick(rng, SURVEY_THEMES);
    var cnts = [];
    while (cnts.length < 4) {
      var v = randInt(rng, 4, 15);
      if (cnts.indexOf(v) < 0) cnts.push(v);
    }
    var rows = theme.items.map(function (it, i) { return { name: it.name, emoji: it.emoji, count: cnts[i] }; });
    var totalVotes = rows.reduce(function (s, r) { return s + r.count; }, 0);

    return {
      id: 'castle-boss',
      tag: '城堡竣工Boss',
      mode: 'castle-boss',
      tier: tier,
      deg: deg,
      rot: rot,
      L: L,
      W: W,
      rows: rows,
      prompt: '小龙建筑师正在主持城堡竣工大典！完成 3 项图形验收就能拿徽章：',
      answer: { angle: aLabel, remShort: remShort, totalVotes: totalVotes },
      hint: '① 角度是 ' + aLabel + '（' + deg + '°）；② 剪掉 ' + W + 'cm 正方形后，剩 ' + W + 'cm 与 ' + (L - W) + 'cm，较短边 ' + remShort + 'cm；③ 总票数 = ' + totalVotes + ' 票！'
    };
  }

  // ---------------- 统一路由入口 ----------------
  var GENERATORS = {
    'clock-1': genClock1,
    'clock-2': genClock2,
    'clock-3': genClock3,
    'clock-4': genClock4,
    'clock-5': genClock5,
    'clock-6': genClock6,
    'clock-boss': genClockBoss,
    'market-1': genMarket1,
    'market-2': genMarket2,
    'market-3': genMarket3,
    'market-4': genMarket4,
    'market-5': genMarket5,
    'market-6': genMarket6,
    'market-boss': genMarketBoss,
    'workshop-1': genWorkshop1,
    'workshop-2': genWorkshop2,
    'workshop-3': genWorkshop3,
    'workshop-4': genWorkshop4,
    'workshop-5': genWorkshop5,
    'workshop-6': genWorkshop6,
    'workshop-boss': genWorkshopBoss,
    'castle-1': genCastle1,
    'castle-2': genCastle2,
    'castle-3': genCastle3,
    'castle-4': genCastle4,
    'castle-5': genCastle5,
    'castle-6': genCastle6,
    'castle-boss': genCastleBoss
  };

  function generate(levelId, tier, rng) {
    var fn = GENERATORS[levelId];
    if (!fn) throw new Error('未知关卡: ' + levelId);
    return fn(tier || 1, rng || Math.random);
  }

  var LEVEL_LIST = [
    { id: 'clock-1', zone: 'clock', num: 1, title: '大月小月分拣', icon: '📅', tag: '大月与小月', audio: 'clock_1.mp3' },
    { id: 'clock-2', zone: 'clock', num: 2, title: '闰年小侦探', icon: '🔍', tag: '闰年与平年', audio: 'clock_2.mp3' },
    { id: 'clock-3', zone: 'clock', num: 3, title: '24时大变身', icon: '🔄', tag: '24时计时法', audio: 'clock_3.mp3' },
    { id: 'clock-4', zone: 'clock', num: 4, title: '拨钟塔', icon: '🕰️', tag: '拨钟与昼夜', audio: 'clock_4.mp3' },
    { id: 'clock-5', zone: 'clock', num: 5, title: '经过时间', icon: '⏱️', tag: '经过时间', audio: 'clock_5.mp3' },
    { id: 'clock-6', zone: 'clock', num: 6, title: '日期天数', icon: '📆', tag: '日期天数', audio: 'clock_6.mp3' },
    { id: 'clock-boss', zone: 'clock', num: 7, title: '钟楼大修', icon: '🦉', tag: '钟楼大修Boss', audio: 'clock_boss.mp3', boss: true },
    { id: 'market-1', zone: 'market', num: 1, title: '水果店价签', icon: '🏷️', tag: '认识小数价签', audio: 'market_1.mp3' },
    { id: 'market-2', zone: 'market', num: 2, title: '货比三家', icon: '⚖️', tag: '小数比大小', audio: 'market_2.mp3' },
    { id: 'market-3', zone: 'market', num: 3, title: '存零用钱', icon: '🐷', tag: '小数加减法', audio: 'market_3.mp3' },
    { id: 'market-4', zone: 'market', num: 4, title: '找零大师', icon: '💰', tag: '找零大师', audio: 'market_4.mp3' },
    { id: 'market-5', zone: 'market', num: 5, title: '小熊购物', icon: '🧮', tag: '混合运算', audio: 'market_5.mp3' },
    { id: 'market-6', zone: 'market', num: 6, title: '里程与节余', icon: '🚚', tag: '大数加减', audio: 'market_6.mp3' },
    { id: 'market-boss', zone: 'market', num: 7, title: '集市大采购', icon: '🐻', tag: '集市大采购Boss', audio: 'market_boss.mp3', boss: true },
    { id: 'workshop-1', zone: 'workshop', num: 1, title: '整十整百闪电算', icon: '⚡', tag: '整十整百乘除', audio: 'workshop_1.mp3' },
    { id: 'workshop-2', zone: 'workshop', num: 2, title: '点子图拆分器', icon: '🧩', tag: '两位数乘一位数', audio: 'workshop_2.mp3' },
    { id: 'workshop-3', zone: 'workshop', num: 3, title: '糖果分装机', icon: '🍬', tag: '两位数除以一位数', audio: 'workshop_3.mp3' },
    { id: 'workshop-4', zone: 'workshop', num: 4, title: '长度测量尺', icon: '📏', tag: '长度单位与换算', audio: 'workshop_4.mp3' },
    { id: 'workshop-5', zone: 'workshop', num: 5, title: '乘除应用大挑战', icon: '🚀', tag: '乘除综合应用', audio: 'workshop_5.mp3' },
    { id: 'workshop-6', zone: 'workshop', num: 6, title: '穿搭搭配大师', icon: '🎀', tag: '搭配中的学问', audio: 'workshop_6.mp3' },
    { id: 'workshop-boss', zone: 'workshop', num: 7, title: '工坊总装机', icon: '🐿️', tag: '工坊总装Boss', audio: 'workshop_boss.mp3', boss: true },
    { id: 'castle-1', zone: 'castle', num: 1, title: '角的识别站', icon: '📐', tag: '认识角', audio: 'castle_1.mp3' },
    { id: 'castle-2', zone: 'castle', num: 2, title: '图形实验室', icon: '🧱', tag: '长方形与正方形', audio: 'castle_2.mp3' },
    { id: 'castle-3', zone: 'castle', num: 3, title: '图形侦探数一数', icon: '🔎', tag: '图形计数与规律', audio: 'castle_3.mp3' },
    { id: 'castle-4', zone: 'castle', num: 4, title: '多角度观察台', icon: '👀', tag: '观察物体', audio: 'castle_4.mp3' },
    { id: 'castle-5', zone: 'castle', num: 5, title: '调查与正字表', icon: '📊', tag: '调查与记录', audio: 'castle_5.mp3' },
    { id: 'castle-6', zone: 'castle', num: 6, title: '城堡图形大混战', icon: '🛡️', tag: '图形空间综合', audio: 'castle_6.mp3' },
    { id: 'castle-boss', zone: 'castle', num: 7, title: '城堡竣工大典', icon: '🐲', tag: '城堡竣工Boss', audio: 'castle_boss.mp3', boss: true }
  ];

  // 最小面额凑零辅助校验（给测试和提示用）
  function decomposeChange(cents) {
    var rem = cents;
    var used = [];
    DENOMS.forEach(function (d) {
      var cnt = Math.floor(rem / d.value);
      for (var i = 0; i < cnt; i++) used.push(d.value);
      rem -= cnt * d.value;
    });
    return { used: used, remainder: rem };
  }

  var G = {
    generate: generate,
    GENERATORS: GENERATORS,
    LEVEL_LIST: LEVEL_LIST,
    DENOMS: DENOMS,
    WEEKDAYS: WEEKDAYS,
    formatCents: formatCents,
    centsToYJF: centsToYJF,
    isLeapYear: isLeapYear,
    daysInMonth: daysInMonth,
    daysBetweenInclusive: daysBetweenInclusive,
    addDays: addDays,
    weekdayOf: weekdayOf,
    monthBucket: monthBucket,
    format12Hour: format12Hour,
    format24Hour: format24Hour,
    decomposeChange: decomposeChange,
    computeBlockView: computeBlockView
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = G;
  } else {
    root.MQ_GEN = G;
  }
})(typeof window !== 'undefined' ? window : globalThis);
