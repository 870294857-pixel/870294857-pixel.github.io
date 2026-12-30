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
    'market-boss': genMarketBoss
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
    { id: 'market-boss', zone: 'market', num: 7, title: '集市大采购', icon: '🐻', tag: '集市大采购Boss', audio: 'market_boss.mp3', boss: true }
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
    decomposeChange: decomposeChange
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = G;
  } else {
    root.MQ_GEN = G;
  }
})(typeof window !== 'undefined' ? window : globalThis);
