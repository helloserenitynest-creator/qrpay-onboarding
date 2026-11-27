/* MP1 Onboarding merchant (mobile) — clickable prototype.
   Runs entirely in the browser. No network calls, no file contents are read or stored. */
(function () {
  'use strict';

  var KEY = 'qrpay-mp1-draft-v1';
  var MAX_FILE = 5 * 1024 * 1024;
  var EXT_OK = ['png', 'jpg', 'jpeg', 'pdf'];
  var VN = 'Việt Nam';
  var NATIONS = [VN, 'Hàn Quốc', 'Nhật Bản', 'Trung Quốc', 'Singapore', 'Hoa Kỳ', 'Khác'];
  var BANKS = ['Vietcombank', 'VietinBank', 'BIDV', 'Agribank', 'Techcombank', 'MB Bank', 'ACB', 'VPBank', 'Sacombank', 'TPBank', 'Ngân hàng khác'];
  var ACC_TYPES = ['Tiền gửi thanh toán không kỳ hạn', 'Tiền gửi có kỳ hạn', 'Tiền gửi tiết kiệm'];

  /* Clearly fake sample data returned by the mock OCR. */
  var SAMPLE = {
    hkdName: 'Cà phê Góc Phố', mst: '0123456789', addr: '12 Lê Lợi', ward: 'Bến Nghé', prov: 'TP.HCM',
    dkkdNo: '41A8012345', issueDate: '12/03/2021', issuePlace: 'UBND Quận 1', industry: 'Dịch vụ ăn uống',
    repName: 'Nguyễn Văn An', repDob: '05/07/1985', cccd: '012345678901',
    permAddr: '34 Đường Mẫu', permWard: 'Bến Nghé', permProv: 'TP.HCM'
  };
  var REV_KEYS = Object.keys(SAMPLE);

  /* ---------- icons (inline SVG) ---------- */
  var P = {
    back: '<path d="M15 6l-6 6 6 6"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/>',
    upload: '<path d="M12 15V3m0 0L8 7m4-4l4 4M4 21h16"/>',
    file: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10.5 10.5 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.7 9.7 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/>',
    err: '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
    okc: '<circle cx="12" cy="12" r="10"/><path d="M8 12.5l2.7 2.7L16 10"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>'
  };
  function ic(n) {
    return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + P[n] + '</svg>';
  }
  var DONE_IC = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="7" fill="#389e0d"/><path d="M4.6 8.2l2.3 2.3 4.6-4.7" fill="none" stroke="#fff" stroke-width="1.7"/></svg>';
  var FAIL_IC = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="7" fill="#cf1322"/><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#fff" stroke-width="1.7"/></svg>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- state ---------- */
  function fresh() {
    var rev = {};
    REV_KEYS.forEach(function (k) { rev[k] = ''; });
    return {
      screen: 0,
      s1: { type: 'new', oldCode: '', consent: false },
      files: {},
      ocr: { status: 'idle', step: 0, data: null, manual: false },
      ocrFail: false,
      rev: rev, revConfirm: false,
      s5: { foreignName: '', abbr: '', licNo: '', licDate: '', licPlace: '', phone: '', fax: '', nationality: VN, job: '',
        sameAddr: true, curAddr: '', curWard: '', curProv: '', mobile: '', landline: '',
        passport: '', ppDate: '', ppPlace: '', visa: '', visaDate: '', visaPlace: '', signer: 'owner', authNo: '' },
      stores: [], sf: { name: '', addr: '', ward: '', prov: '', phone: '', contact: '' }, editIdx: -1,
      s7: { rel: 'owner', name: '', dob: '', nat: VN, job: '', perm: '', cur: '', idNo: '', idDate: '', idPlace: '', mobile: '', visa: '', prefilled: false },
      s8: { cycle: 'day', sess: [true, true, false], acc: '', bank: '', holder: '', accType: '', openDate: '', status: 'normal', reason: '' },
      s9: { rel: '', detail: '' },
      s10: { x: { reorg: false, rep: false, ubo: false, other: false }, c1: false, c2: false, email: '' },
      submitted: false, refCode: ''
    };
  }
  function merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    var keys = Object.keys(base);
    if (!keys.length && !Array.isArray(base)) {
      Object.keys(src).forEach(function (k) { if (src[k] && typeof src[k].name === 'string') base[k] = { name: src[k].name, size: +src[k].size || 0 }; });
      return base;
    }
    keys.forEach(function (k) {
      if (!(k in src)) return;
      var b = base[k], s = src[k];
      if (b && typeof b === 'object' && !Array.isArray(b) && s && typeof s === 'object' && !Array.isArray(s)) base[k] = merge(b, s);
      else if (b === null || s === null || typeof b === typeof s) base[k] = s;
    });
    return base;
  }

  var S = fresh();
  var touched = {}, tried = {}, fileErr = {}, ocrTimer = null, restored = false;

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) { S = merge(fresh(), JSON.parse(raw)); restored = S.screen > 0; }
    } catch (e) { S = fresh(); }
    if (typeof S.screen !== 'number' || S.screen < 0 || S.screen > 10) S.screen = 0;
    if (S.ocr.status === 'run') S.ocr.status = 'idle';
  }
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable: keep running */ }
  }
  function clearDraft() { try { window.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

  function get(path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, S);
  }
  function set(path, v) {
    var ks = path.split('.'), o = S;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = v;
  }
  function idOf(path) { return 'f-' + path.replace(/\./g, '-'); }
  function str(path) { return String(get(path) == null ? '' : get(path)).trim(); }

  /* ---------- field helpers ---------- */
  function lbl(o) { return esc(o.l) + (o.req ? '<em class="rq" aria-hidden="true">*</em>' : '') + (o.after || ''); }
  function errSpan(b) { return '<span class="h e" id="' + idOf(b) + '-e" data-err="' + b + '" hidden></span>'; }
  function desc(o) {
    var id = idOf(o.b), ids = [];
    if (o.hint) ids.push(id + '-h');
    ids.push(id + '-e');
    return 'aria-describedby="' + ids.join(' ') + '"';
  }
  function F(o) {
    var id = idOf(o.b);
    var input = '<input class="in" id="' + id + '" data-bind="' + o.b + '" type="' + (o.type || 'text') + '" value="' + esc(get(o.b)) + '"' +
      (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.im ? ' inputmode="' + o.im + '"' : '') + (o.ml ? ' maxlength="' + o.ml + '"' : '') +
      ' autocomplete="' + (o.ac || 'off') + '"' + (o.req ? ' aria-required="true"' : '') + (o.dis ? ' data-dis="' + o.dis + '"' : '') + ' ' + desc(o) + '>';
    if (o.edit) input = '<span class="iw edit">' + input + ic('edit') + '</span>';
    return '<div class="f"' + (o.cond ? ' data-if="' + o.cond + '"' : '') + '><label for="' + id + '">' + lbl(o) + '</label>' + input +
      (o.hint ? '<span class="h" id="' + id + '-h">' + esc(o.hint) + '</span>' : '') + errSpan(o.b) + '</div>';
  }
  function TA(o) {
    var id = idOf(o.b);
    return '<div class="f"' + (o.cond ? ' data-if="' + o.cond + '"' : '') + '><label for="' + id + '">' + lbl(o) + '</label>' +
      '<textarea class="in" rows="3" id="' + id + '" data-bind="' + o.b + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') +
      (o.req ? ' aria-required="true"' : '') + ' ' + desc(o) + '>' + esc(get(o.b)) + '</textarea>' + errSpan(o.b) + '</div>';
  }
  function SEL(o) {
    var id = idOf(o.b), v = get(o.b);
    var opts = (o.ph ? '<option value="">' + esc(o.ph) + '</option>' : '') + o.opts.map(function (x) {
      return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>';
    }).join('');
    return '<div class="f"' + (o.cond ? ' data-if="' + o.cond + '"' : '') + '><label for="' + id + '">' + lbl(o) + '</label><span class="iw"><select class="in" id="' + id + '" data-bind="' + o.b + '"' +
      (o.req ? ' aria-required="true"' : '') + ' ' + desc(o) + '>' + opts + '</select>' + ic('chev') + '</span>' + errSpan(o.b) + '</div>';
  }
  function RG(o) {
    var gid = idOf(o.b), v = get(o.b);
    var items = o.opts.map(function (x, i) {
      return '<label class="rad"><input type="radio" name="' + gid + '" value="' + esc(x.v) + '" data-bind="' + o.b + '"' + (x.v === v ? ' checked' : '') +
        (i === 0 ? ' aria-describedby="' + gid + '-e"' : '') + '><span>' + esc(x.l) + '</span></label>';
    }).join('');
    return '<div class="rg" role="radiogroup" aria-labelledby="' + o.lid + '"' + (o.req ? ' aria-required="true"' : '') + '>' + items + '</div>' + errSpan(o.b);
  }
  function CB(b, text, opts) {
    opts = opts || {};
    return '<div><label class="chk"><input type="checkbox" id="' + idOf(b) + '" data-bind="' + b + '"' + (get(b) ? ' checked' : '') +
      (opts.noErr && !opts.ext ? '' : ' aria-describedby="' + idOf(b) + '-e"') + '><span>' + text + '</span></label>' + (opts.noErr ? '' : errSpan(b)) + '</div>';
  }
  function card(title, body, o) {
    o = o || {};
    return '<section class="card"' + (o.cond ? ' data-if="' + o.cond + '"' : '') + '>' +
      (title ? '<div class="card-h"><h2 class="card-t"' + (o.id ? ' id="' + o.id + '"' : '') + '>' + title + '</h2></div>' : '') +
      '<div class="card-b">' + body + '</div></section>';
  }
  function row2(a, b) { return '<div class="row2">' + a + b + '</div>'; }
  function benefits(items, small) {
    return '<ul class="ben' + (small ? ' sm' : '') + '">' + items.map(function (t) {
      return '<li><span class="okdot">' + ic('check') + '</span><span>' + t + '</span></li>';
    }).join('') + '</ul>';
  }
  function btn(label, act, cls, extra) {
    return '<button type="button" class="btn ' + (cls || '') + '" data-act="' + act + '"' + (extra || '') + '>' + label + '</button>';
  }

  /* ---------- validation ---------- */
  var RE = {
    cccd: /^\d{12}$/, mst: /^(\d{10}|\d{13})$/, mobile: /^0\d{9}$/, phone: /^0\d{9,10}$/, digits: /^\d+$/,
    acc: /^\d{6,19}$/, email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, passport: /^[A-Za-z0-9]{6,12}$/
  };
  var MSG = {
    req: 'Vui lòng nhập thông tin này', sel: 'Vui lòng chọn một lựa chọn', cccd: 'Số CCCD gồm 12 chữ số',
    mst: 'Mã số thuế gồm 10 hoặc 13 chữ số', mobile: 'Số di động gồm 10 chữ số, bắt đầu bằng 0',
    phone: 'Số điện thoại gồm 10 hoặc 11 chữ số, bắt đầu bằng 0', date: 'Nhập ngày theo dạng dd/mm/yyyy',
    acc: 'Số tài khoản gồm 6 đến 19 chữ số', email: 'Email chưa đúng định dạng, ví dụ ten@email.com',
    digits: 'Chỉ nhập chữ số', passport: 'Số hộ chiếu gồm 6 đến 12 ký tự chữ hoặc số'
  };
  function isDate(v) {
    var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
    if (!m) return false;
    var d = +m[1], mo = +m[2], y = +m[3], dt = new Date(y, mo - 1, d);
    return y > 1900 && y < 2100 && dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
  }
  function need(E, k, msg) { if (!str(k)) { E[k] = msg || MSG.req; return false; } return true; }
  function fmt(E, k, re, msg) { var v = str(k); if (v && !re.test(v) && !E[k]) E[k] = msg; }
  function dt(E, k) { var v = str(k); if (v && !isDate(v) && !E[k]) E[k] = MSG.date; }

  var COND = {
    upd1: function () { return S.s1.type === 'update'; },
    foreign5: function () { return S.s5.nationality !== VN; },
    auth5: function () { return S.s5.signer === 'auth'; },
    same5: function () { return !!S.s5.sameAddr; },
    foreign7: function () { return S.s7.nat !== VN; },
    day8: function () { return S.s8.cycle === 'day'; },
    abn8: function () { return S.s8.status === 'abnormal'; },
    yes9: function () { return S.s9.rel === 'yes'; }
  };

  var V = {
    1: function () {
      var E = {};
      if (COND.upd1()) need(E, 's1.oldCode', 'Vui lòng nhập mã hồ sơ đã nộp');
      if (!S.s1.consent) E['s1.consent'] = 'Vui lòng đồng ý để tiếp tục đăng ký';
      return E;
    },
    4: function () {
      var E = {};
      REV_KEYS.forEach(function (k) { need(E, 'rev.' + k); });
      fmt(E, 'rev.mst', RE.mst, MSG.mst);
      fmt(E, 'rev.cccd', RE.cccd, MSG.cccd);
      dt(E, 'rev.issueDate'); dt(E, 'rev.repDob');
      return E;
    },
    5: function () {
      var E = {};
      dt(E, 's5.licDate');
      need(E, 's5.phone'); fmt(E, 's5.phone', RE.phone, MSG.phone);
      fmt(E, 's5.fax', RE.digits, MSG.digits);
      need(E, 's5.nationality', MSG.sel);
      need(E, 's5.job');
      if (!S.s5.sameAddr) { need(E, 's5.curAddr'); need(E, 's5.curWard'); need(E, 's5.curProv'); }
      need(E, 's5.mobile'); fmt(E, 's5.mobile', RE.mobile, MSG.mobile);
      fmt(E, 's5.landline', RE.phone, MSG.phone);
      if (COND.foreign5()) {
        need(E, 's5.passport'); fmt(E, 's5.passport', RE.passport, MSG.passport);
        need(E, 's5.visa'); dt(E, 's5.ppDate'); dt(E, 's5.visaDate');
      }
      if (COND.auth5()) need(E, 's5.authNo', 'Vui lòng nhập số giấy ủy quyền');
      return E;
    },
    6: function () {
      var E = {};
      need(E, 'sf.name'); need(E, 'sf.addr'); need(E, 'sf.ward'); need(E, 'sf.prov');
      need(E, 'sf.phone'); fmt(E, 'sf.phone', RE.mobile, 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0');
      return E;
    },
    7: function () {
      var E = {};
      need(E, 's7.name'); need(E, 's7.dob'); dt(E, 's7.dob');
      need(E, 's7.perm'); need(E, 's7.idNo');
      if (S.s7.nat === VN) fmt(E, 's7.idNo', RE.cccd, MSG.cccd);
      need(E, 's7.idDate'); dt(E, 's7.idDate'); need(E, 's7.idPlace');
      need(E, 's7.mobile'); fmt(E, 's7.mobile', RE.mobile, MSG.mobile);
      if (COND.foreign7()) need(E, 's7.visa', 'Bắt buộc với người nước ngoài');
      return E;
    },
    8: function () {
      var E = {};
      if (COND.day8() && !S.s8.sess.some(Boolean)) E['s8.sess'] = 'Chọn ít nhất 1 phiên quyết toán';
      need(E, 's8.acc'); fmt(E, 's8.acc', RE.acc, MSG.acc);
      need(E, 's8.holder');
      need(E, 's8.accType', 'Vui lòng chọn loại tài khoản');
      dt(E, 's8.openDate');
      if (COND.abn8()) need(E, 's8.reason', 'Vui lòng nêu rõ lý do');
      return E;
    },
    9: function () {
      var E = {};
      if (!S.s9.rel) E['s9.rel'] = MSG.sel;
      if (COND.yes9()) need(E, 's9.detail', 'Vui lòng nêu chi tiết');
      return E;
    },
    10: function () {
      var E = {};
      if (S.s5.signer === 'auth' && !S.files.auth) E['files.auth'] = 'Vui lòng tải giấy tờ của người được ủy quyền';
      EXTRAS.forEach(function (x) {
        if (S.s10.x[x.k] && !S.files['x_' + x.k]) E['s10.x.' + x.k] = 'Đã chọn tài liệu này, vui lòng tải tệp lên';
      });
      if (!S.s10.c1) E['s10.c1'] = 'Vui lòng tick cam kết này';
      if (!S.s10.c2) E['s10.c2'] = 'Vui lòng tick cam kết này';
      need(E, 's10.email'); fmt(E, 's10.email', RE.email, MSG.email);
      return E;
    }
  };

  /* ---------- screens ---------- */
  var META = {
    1: { t: 'Đăng ký', step: 1, pct: 11, right: 'Bắt đầu', back: false },
    2: { t: 'Tải giấy tờ', step: 2, pct: 22, right: 'Tải giấy tờ' },
    3: { t: 'Đang xử lý', step: 2, pct: 22, right: 'Đọc thông tin' },
    4: { t: 'Rà soát', step: 3, pct: 33, right: 'Đối chiếu giấy tờ gốc' },
    5: { t: 'ĐVCNTT và chủ hộ', step: 4, pct: 44, right: 'ĐVCNTT và người đại diện' },
    6: { t: 'Cửa hàng', step: 4, pct: 44, right: 'Cửa hàng' },
    7: { t: 'Chủ sở hữu hưởng lợi', step: 5, pct: 55, right: 'Chủ sở hữu hưởng lợi' },
    8: { t: 'Quyết toán', step: 6, pct: 66, right: 'Quyết toán, tài khoản' },
    9: { t: 'Thông tin khác', step: 8, pct: 88, right: 'Thông tin khác' },
    10: { t: 'Hoàn tất', step: 9, pct: 100, right: 'Hoàn tất nộp hồ sơ' }
  };

  var NEXT_STEPS = '<ol class="ol"><li>Kiểm tra email để tải Hợp đồng và Biểu mẫu 01B</li><li>In mỗi tài liệu <b>04 bản</b>, ký tay, ghi rõ họ tên</li>' +
    '<li>Scan tài liệu đã ký, đóng dấu, gửi contact@nivc.ai với tiêu đề: <b>Đăng ký Dịch vụ thanh toán mã QR_[Tên HKD]</b></li>' +
    '<li>Xử lý trong 1-2 ngày làm việc, kết quả gửi qua email</li></ol>';

  function progress(m) {
    return '<div class="prog"><div class="row sm mut"><span>Bước ' + m.step + '/9</span><span class="sp"></span><span>' + esc(m.right) + '</span></div>' +
      '<div class="bar" role="progressbar" aria-label="Tiến độ hồ sơ" aria-valuemin="0" aria-valuemax="9" aria-valuenow="' + m.step +
      '" aria-valuetext="Bước ' + m.step + ' trên 9"><i style="width:' + m.pct + '%"></i></div></div>';
  }

  /* 0 · Đăng nhập */
  function login() {
    return '<div class="pbody">' +
      '<div class="brand"><span class="logo">NIVC<b>.ai</b></span><div class="mut" style="margin-top:4px">Cổng thông tin Merchant</div></div>' +
      '<section class="card"><div class="card-b" style="gap:14px"><h1 class="h3" id="scr-title" tabindex="-1">Đăng nhập</h1>' +
      '<div class="f"><label for="login-email">Email<em class="rq" aria-hidden="true">*</em></label><input class="in" id="login-email" type="email" autocomplete="username" placeholder="ten@email.com" aria-required="true"></div>' +
      '<div class="f"><label for="login-pw">Mật khẩu<em class="rq" aria-hidden="true">*</em></label><span class="iw"><input class="in" id="login-pw" type="password" autocomplete="current-password" aria-required="true" style="padding-right:44px">' +
      '<button type="button" class="ib eye" data-act="pw" aria-label="Hiện mật khẩu" aria-pressed="false">' + ic('eye') + '</button></span></div>' +
      '<div class="row"><span class="sp"></span>' + btn('Quên mật khẩu?', 'forgot', 'txt pri s b5') + '</div>' +
      btn('Đăng nhập', 'login', 'solid blk') +
      '<div id="login-msg" role="status"></div></div></section>' +
      '<section class="card"><div class="card-h"><h2 class="card-t">Đăng ký dịch vụ</h2></div><div class="card-b">' +
      '<p class="sm mut">Dịch vụ hỗ trợ thu hộ, chi hộ qua mã VietQR</p>' +
      benefits(['1 mã QR chấp nhận thanh toán bằng tài khoản ngân hàng và thẻ tín dụng', 'Quyết toán giao dịch trong ngày (3 phiên)', 'Tối ưu hoá phí giao dịch'], true).replace('<ul class="ben sm"', '<ul class="ben sm lb"') +
      '<button type="button" class="btn blk" data-act="go" data-to="1">' + ic('file') + 'Đăng ký Dịch vụ thanh toán QR</button></div></section>' +
      '<p class="sm mut center">Cần hỗ trợ? Liên hệ contact@nivc.ai</p></div>';
  }

  var BODY = {}, FOOT = {};

  /* 1 · Bắt đầu */
  BODY[1] = function () {
    return '<h2 class="sec">Đăng ký Dịch vụ thanh toán QR</h2><p class="sm mut">Hoàn tất hồ sơ Biểu mẫu 01B, khoảng 10 phút.</p>' +
      card('', benefits(['<b>01 mã QR chấp nhận nhiều hình thức thanh toán.</b> Khách trả bằng tài khoản ngân hàng hay thẻ tín dụng',
        '<b>Tiền về trong ngày.</b> 3 phiên quyết toán mỗi ngày, vốn xoay vòng nhanh hơn.',
        '<b>Phí giao dịch tối ưu</b> áp dụng tất cả hình thức thanh toán'])) +
      card('Hồ sơ cần chuẩn bị', '<ol class="ol"><li>Giấy đăng ký kinh doanh (ĐKKD)</li><li>CCCD chủ hộ, hai mặt</li><li>Giấy tờ của người đại diện, chủ sở hữu hưởng lợi nếu khác chủ hộ (nếu có)</li></ol>') +
      card('Vui lòng chọn 1 trong 2', RG({ b: 's1.type', lid: 'lg-type', opts: [
        { v: 'new', l: 'Đăng ký dịch vụ thu chi hộ qua mã QR lần đầu' },
        { v: 'update', l: 'Cập nhật thông tin còn thiếu (đã nộp hồ sơ lần đầu)' }] }) +
        F({ b: 's1.oldCode', l: 'Mã hồ sơ đã nộp', req: true, ph: 'Ví dụ: HS-000123', cond: 'upd1' }), { id: 'lg-type' }) +
      CB('s1.consent', 'Tôi đồng ý cho NIVC thu thập, xử lý dữ liệu cá nhân để đăng ký dịch vụ hỗ trợ thu hộ, chi hộ qua mã VietQR');
  };
  FOOT[1] = function () { return btn('Bắt đầu', 'next', 'solid blk') + btn('Lưu và quay lại sau', 'later', 'blk'); };

  /* 2 · Tải giấy tờ */
  function slotView(slot, title, h) {
    var f = S.files[slot], e = fileErr[slot];
    return '<div class="slot"><div class="thumb' + (f ? ' has' : '') + (e ? ' bad' : '') + '" style="height:' + h + 'px">' +
      (f ? ic('okc') + '<span>' + esc(title) + '</span><span class="nm">' + esc(f.name) + '</span>' +
        '<button type="button" class="x" data-act="rmfile" data-slot="' + slot + '" aria-label="Xoá tệp ' + esc(title.toLowerCase()) + '">' + ic('close') + '</button>'
        : ic('file') + '<span>' + esc(title) + '</span><span>Chưa có tệp</span>') + '</div>' +
      '<div class="row">' +
      '<button type="button" class="btn s" data-act="pick" data-slot="' + slot + '" data-cap="1" aria-label="Chụp ảnh ' + esc(title.toLowerCase()) + '">' + ic('camera') + 'Chụp ảnh</button>' +
      '<button type="button" class="btn s" data-act="pick" data-slot="' + slot + '" aria-label="Chọn tệp ' + esc(title.toLowerCase()) + '">' + ic('upload') + 'Chọn tệp</button></div>' +
      (e ? '<span class="h e" role="alert">' + esc(e) + '</span>' : '') + '</div>';
  }
  function filesReady() { return !!(S.files.dkkd && S.files.front && S.files.back); }
  BODY[2] = function () {
    return '<h2 class="sec">Giấy đăng ký kinh doanh</h2>' + slotView('dkkd', 'Giấy ĐKKD', 120) +
      '<p class="sm mut">.png, .jpeg, .pdf, tối đa 5 MB</p>' +
      '<h2 class="sec">CCCD chủ hộ kinh doanh</h2>' +
      '<div class="row2">' + slotView('front', 'Mặt trước', 96) + slotView('back', 'Mặt sau', 96) + '</div>' +
      '<p class="sm mut">Chất lượng ảnh được kiểm tra cùng lúc với đọc OCR ở bước sau.</p>' +
      '<p class="sm mut" id="need-files"' + (filesReady() ? ' hidden' : '') + '>Cần đủ Giấy ĐKKD và hai mặt CCCD để tiếp tục.</p>';
  };
  FOOT[2] = function () {
    return btn('Tiếp tục: đọc thông tin', 'next', 'solid blk', (filesReady() ? '' : ' disabled') + ' aria-describedby="need-files"') + btn('Quay lại', 'prev', 'blk');
  };

  /* 3 · OCR */
  var OCR_STEPS = ['Kiểm tra chất lượng ảnh, tệp', 'Đọc ĐKKD', 'Đọc CCCD mặt trước', 'Đọc CCCD mặt sau'];
  function ocrLive() {
    var o = S.ocr, st = o.status, head;
    if (st === 'ok') head = '<span class="big-ic ok">' + ic('okc') + '</span><div class="sec">Đã đọc xong ĐKKD và CCCD</div><div class="mut sm">Kiểm tra lại thông tin ở bước tiếp theo.</div>';
    else if (st === 'err') head = '<span class="big-ic er">' + ic('err') + '</span><div class="sec">Không đọc được CCCD mặt sau</div><div class="mut sm">Ảnh bị mờ hoặc thiếu góc.</div>';
    else head = '<div class="spin" aria-hidden="true"></div><div class="sec">Đang đọc ĐKKD và CCCD</div><div class="mut sm">Thông tin sẽ điền sẵn vào Biểu mẫu 01B và Hợp đồng</div>';
    var items = OCR_STEPS.map(function (t, i) {
      var cls, mark, state;
      if (i < o.step || st === 'ok') { cls = ''; mark = DONE_IC; state = 'Xong'; }
      else if (i === o.step && st === 'err') { cls = 'cur'; mark = FAIL_IC; state = 'Lỗi'; }
      else if (i === o.step && st === 'run') { cls = 'cur'; mark = '<span class="dot"></span>'; state = 'Đang xử lý'; }
      else { cls = 'pend'; mark = '<span class="ring"></span>'; state = 'Chờ'; }
      return '<li class="' + cls + '"><span class="ti">' + mark + '</span><span>' + t + '</span><span class="st">' + state + '</span></li>';
    }).join('');
    var alert = st === 'err'
      ? '<div class="alert error" role="alert">' + ic('err') + '<div><b>Không đọc được ảnh</b>Tải lại ảnh CCCD mặt sau hoặc nhập tay toàn bộ.</div></div>'
      : '<div class="alert info">' + ic('info') + '<div><b>Không đọc được?</b>Tải lại ảnh hoặc nhập tay toàn bộ.</div></div>';
    return '<div class="ocr-head" role="status">' + head + '</div>' + card('Tiến độ', '<ol class="tl">' + items + '</ol>') + alert;
  }
  BODY[3] = function () {
    return '<div id="ocr-live" class="col">' + ocrLive() + '</div>' +
      '<div class="demo"><div class="sm b6">Chế độ thử của prototype</div>' +
      CB('ocrFail', 'Giả lập lỗi đọc ảnh (ảnh mờ, thiếu góc)', { noErr: true }) +
      '<div>' + btn('Chạy lại OCR', 'ocr-run', 's') + '</div>' +
      '<p class="sm mut">OCR là giả lập, trả về dữ liệu mẫu sau khoảng 2-3 giây.</p></div>';
  };
  FOOT[3] = function () {
    return '<div id="ocr-foot" class="col" style="gap:8px">' + ocrFoot() + '</div>';
  };
  function ocrFoot() {
    var ok = S.ocr.status === 'ok';
    return (ok ? btn('Tiếp tục: rà soát', 'next', 'solid blk') : '') + btn('Tải lại ảnh', 'go', 'blk', ' data-to="2"') + btn('Nhập tay', 'manual', 'blk');
  }
  function runOcr() {
    clearTimeout(ocrTimer);
    S.ocr.status = 'run'; S.ocr.step = 0;
    paintOcr();
    var failAt = S.ocrFail ? 3 : -1;
    (function tick() {
      ocrTimer = setTimeout(function () {
        if (S.screen !== 3) return;
        if (S.ocr.step === failAt) { S.ocr.status = 'err'; paintOcr(); save(); return; }
        S.ocr.step++;
        if (S.ocr.step >= OCR_STEPS.length) {
          S.ocr.status = 'ok'; S.ocr.manual = false; S.ocr.data = JSON.parse(JSON.stringify(SAMPLE));
          S.rev = JSON.parse(JSON.stringify(SAMPLE)); S.revConfirm = false; S.s7.prefilled = false;
          paintOcr(); save(); return;
        }
        paintOcr(); tick();
      }, 650);
    })();
  }
  function paintOcr() {
    var a = document.getElementById('ocr-live'), b = document.getElementById('ocr-foot');
    if (a) a.innerHTML = ocrLive();
    if (b) b.innerHTML = ocrFoot();
  }

  /* 4 · Rà soát */
  function R(k, l, o) {
    o = o || {};
    o.b = 'rev.' + k; o.l = l; o.req = true; o.edit = true;
    o.after = ' <span class="tag processing" data-edited="' + k + '" hidden>đã sửa</span>';
    return F(o);
  }
  BODY[4] = function () {
    var note = S.ocr.manual || !S.ocr.data
      ? '<div class="alert info">' + ic('info') + '<div>Nhập tay toàn bộ thông tin theo giấy tờ gốc.</div></div>'
      : '<div class="alert info">' + ic('info') + '<div>Dữ liệu dưới đây là <b style="display:inline">dữ liệu mẫu giả lập</b>, không phải thông tin thật.</div></div>';
    return note + '<p class="sm mut">Chạm vào ô để sửa trực tiếp nếu OCR sai.</p>' +
      card('Hộ kinh doanh',
        R('hkdName', 'Tên đầy đủ của HKD') +
        R('mst', 'Mã số thuế', { hint: '10 hoặc 13 số', im: 'numeric', ml: 13 }) +
        R('addr', 'Địa chỉ (địa chỉ mới)') +
        row2(R('ward', 'Phường/Xã'), R('prov', 'Tỉnh/TP')) +
        R('dkkdNo', 'Giấy ĐKKD số') +
        row2(R('issueDate', 'Ngày cấp', { ph: 'dd/mm/yyyy', ml: 10 }), R('issuePlace', 'Nơi cấp')) +
        R('industry', 'Ngành nghề kinh doanh chính')) +
      card('Người đại diện pháp luật',
        R('repName', 'Họ và tên') +
        R('repDob', 'Ngày, tháng, năm sinh', { ph: 'dd/mm/yyyy', ml: 10 }) +
        R('cccd', 'Số CCCD', { hint: '12 chữ số', im: 'numeric', ml: 12 }) +
        R('permAddr', 'Nơi đăng ký thường trú') +
        row2(R('permWard', 'Phường/Xã'), R('permProv', 'Tỉnh/TP'))) +
      CB('revConfirm', 'Tôi xác nhận thông tin đã khớp giấy tờ gốc', { noErr: true }) +
      '<p class="sm mut" id="rev-hint">Sửa hết các ô báo lỗi và tick xác nhận để tiếp tục.</p>';
  };
  function revReady() { return Object.keys(V[4]()).length === 0 && S.revConfirm; }
  FOOT[4] = function () {
    return btn('Xác nhận thông tin, tiếp tục', 'next', 'solid blk', (revReady() ? '' : ' disabled') + ' aria-describedby="rev-hint"') + btn('Chụp lại giấy tờ', 'go', 'blk', ' data-to="2"');
  };

  /* 5 · Bổ sung HKD và chủ hộ */
  BODY[5] = function () {
    var s = 's5.';
    return '<h2 class="sec">Thông tin Đơn vị chấp nhận thanh toán (ĐVCNTT)</h2><p class="sm mut">Trường có dấu * là bắt buộc.</p>' +
      F({ b: s + 'foreignName', l: 'Tên tiếng nước ngoài (nếu có)' }) +
      F({ b: s + 'abbr', l: 'Tên viết tắt' }) +
      card('Giấy phép, quyết định thành lập (nếu có)',
        F({ b: s + 'licNo', l: 'Số' }) + row2(F({ b: s + 'licDate', l: 'Ngày cấp', ph: 'dd/mm/yyyy', ml: 10 }), F({ b: s + 'licPlace', l: 'Nơi cấp' }))) +
      row2(F({ b: s + 'phone', l: 'Điện thoại HKD', req: true, type: 'tel', im: 'tel', ml: 11, ac: 'tel' }), F({ b: s + 'fax', l: 'Fax', type: 'tel', im: 'tel', ml: 11 })) +
      '<h2 class="sec">Người đại diện pháp luật</h2>' +
      SEL({ b: s + 'nationality', l: 'Quốc tịch', req: true, opts: NATIONS }) +
      F({ b: s + 'job', l: 'Nghề nghiệp', req: true }) +
      card('Nơi ở hiện tại <em class="rq" aria-hidden="true">*</em>',
        CB(s + 'sameAddr', 'Giống nơi đăng ký thường trú', { noErr: true }) +
        F({ b: s + 'curAddr', l: 'Số nhà, đường', dis: 'same5' }) +
        row2(F({ b: s + 'curWard', l: 'Phường/Xã', dis: 'same5' }), F({ b: s + 'curProv', l: 'Tỉnh/TP', dis: 'same5' }))) +
      row2(F({ b: s + 'mobile', l: 'Di động', req: true, type: 'tel', im: 'tel', ml: 10, ac: 'tel' }), F({ b: s + 'landline', l: 'Điện thoại cố định', type: 'tel', im: 'tel', ml: 11 })) +
      card('Người đại diện có quốc tịch nước ngoài',
        F({ b: s + 'passport', l: 'Số hộ chiếu (passport)', req: true, ml: 12 }) +
        row2(F({ b: s + 'ppDate', l: 'Ngày cấp', ph: 'dd/mm/yyyy', ml: 10 }), F({ b: s + 'ppPlace', l: 'Nơi cấp' })) +
        F({ b: s + 'visa', l: 'Số thị thực (visa)', req: true }) +
        row2(F({ b: s + 'visaDate', l: 'Ngày cấp', ph: 'dd/mm/yyyy', ml: 10 }), F({ b: s + 'visaPlace', l: 'Nơi cấp' })), { cond: 'foreign5' }) +
      card('Người đại diện ký hồ sơ',
        RG({ b: s + 'signer', lid: 'lg-signer', opts: [
          { v: 'owner', l: 'Chủ hộ kinh doanh (cũng là người đại diện theo pháp luật)' },
          { v: 'rep', l: 'Người đại diện theo pháp luật khác chủ hộ' },
          { v: 'auth', l: 'Người được ủy quyền hợp pháp' }] }) +
        F({ b: s + 'authNo', l: 'Số giấy ủy quyền', req: true, cond: 'auth5' }) +
        '<p class="sm mut" data-if="auth5">* Tải CCCD và Giấy uỷ quyền của người được uỷ quyền ở bước cuối trước khi nộp hồ sơ</p>', { id: 'lg-signer' });
  };
  FOOT[5] = function () { return btn('Tiếp tục', 'next', 'solid blk') + btn('Quay lại', 'prev', 'blk'); };
  function syncSameAddr() {
    if (!S.s5.sameAddr) return;
    var map = { curAddr: S.rev.permAddr, curWard: S.rev.permWard, curProv: S.rev.permProv };
    Object.keys(map).forEach(function (k) {
      S.s5[k] = map[k] || '';
      var el = document.getElementById(idOf('s5.' + k));
      if (el) el.value = S.s5[k];
    });
  }

  /* 6 · Cửa hàng */
  function formOpen() { return S.editIdx >= 0 || S.stores.length < 3; }
  function sfFilled() { return Object.keys(S.sf).some(function (k) { return String(S.sf[k]).trim(); }); }
  BODY[6] = function () {
    var n = S.stores.length, s = 'sf.', html =
      '<h2 class="sec">Thông tin cửa hàng của ĐVCNTT</h2><p class="sm mut">Khai báo tối thiểu 1, tối đa 3 cửa hàng. Trường có dấu * là bắt buộc.</p>';
    if (formOpen()) {
      var idx = S.editIdx >= 0 ? S.editIdx + 1 : n + 1;
      html += '<h2 class="sec" id="store-form-t">Cửa hàng ' + idx + '/3' + (S.editIdx >= 0 ? ' (đang sửa)' : '') + '</h2>' +
        F({ b: s + 'name', l: 'Tên cửa hàng', req: true, ph: 'Tên hiển thị trên mã QR' }) +
        card('Địa chỉ cửa hàng <em class="rq" aria-hidden="true">*</em>',
          F({ b: s + 'addr', l: 'Số nhà, đường', req: true }) + row2(F({ b: s + 'ward', l: 'Phường/Xã', req: true }), F({ b: s + 'prov', l: 'Tỉnh/TP', req: true }))) +
        card('Thông tin liên lạc',
          row2(F({ b: s + 'phone', l: 'Số điện thoại', req: true, type: 'tel', im: 'tel', ml: 10 }), F({ b: s + 'contact', l: 'Tên người liên hệ' })));
    }
    if (n) {
      html += card('Cửa hàng đã khai báo (' + n + '/3)', '<div>' + S.stores.map(function (st, i) {
        return '<div class="store"><span class="nm">' + (i + 1) + '. ' + esc(st.name) + '</span>' +
          '<button type="button" class="btn txt pri s" data-act="st-edit" data-i="' + i + '" aria-label="Sửa cửa hàng ' + (i + 1) + '">Sửa</button>' +
          '<button type="button" class="btn txt dan s" data-act="st-del" data-i="' + i + '" aria-label="Xoá cửa hàng ' + (i + 1) + '">Xoá</button></div>';
      }).join('') + '</div>');
    }
    if (S.editIdx >= 0) {
      html += '<div class="row2">' + btn('Huỷ sửa', 'st-cancel', '') + btn('Lưu cửa hàng', 'st-save', 'pri') + '</div>';
    } else {
      var full = n >= 3;
      html += '<button type="button" class="btn blk" data-act="st-add"' + (full ? ' disabled aria-describedby="st-max"' : '') + '>' + ic('plus') + 'Thêm cửa hàng</button>' +
        (full ? '<p class="h" id="st-max" role="status">Tối đa 3 cửa hàng</p>' : '');
    }
    html += '<span class="h e" data-err="stores" id="f-stores-e" hidden></span>' +
      '<p class="sm mut">* Nếu ĐVCNTT có hơn 3 cửa hàng, bổ sung với NIVC sau khi nhận Hợp đồng qua email.</p>';
    return html;
  };
  FOOT[6] = FOOT[5];
  function saveStore() {
    tried[6] = true;
    var E = V[6]();
    if (Object.keys(E).length) { refresh(); focusFirstError(); return false; }
    var rec = JSON.parse(JSON.stringify(S.sf));
    if (S.editIdx >= 0) S.stores[S.editIdx] = rec; else S.stores.push(rec);
    S.sf = fresh().sf; S.editIdx = -1; tried[6] = false;
    clearTouched('sf.');
    return true;
  }

  /* 7 · Chủ sở hữu hưởng lợi */
  BODY[7] = function () {
    var s = 's7.';
    return '<h2 class="sec">Chủ sở hữu hưởng lợi</h2>' +
      card('Mối quan hệ với khách hàng', RG({ b: s + 'rel', lid: 'lg-rel', opts: [
        { v: 'owner', l: 'Chủ hộ kinh doanh' },
        { v: 'rep', l: 'Người đại diện theo pháp luật của chủ hộ' },
        { v: 'control', l: 'Người có quyền chi phối HKD thực hiện giao dịch liên quan đến tài sản' }] }), { id: 'lg-rel' }) +
      card('Thông tin chủ sở hữu hưởng lợi',
        F({ b: s + 'name', l: 'Họ và tên', req: true }) +
        row2(F({ b: s + 'dob', l: 'Ngày tháng năm sinh', req: true, ph: 'dd/mm/yyyy', ml: 10 }), SEL({ b: s + 'nat', l: 'Quốc tịch', opts: NATIONS })) +
        F({ b: s + 'job', l: 'Nghề nghiệp' }) +
        F({ b: s + 'perm', l: 'Nơi đăng ký thường trú', req: true }) +
        F({ b: s + 'cur', l: 'Nơi ở hiện tại' }) +
        F({ b: s + 'idNo', l: 'Số CCCD / Hộ chiếu', req: true, ml: 12 }) +
        row2(F({ b: s + 'idDate', l: 'Ngày cấp', req: true, ph: 'dd/mm/yyyy', ml: 10 }), F({ b: s + 'idPlace', l: 'Nơi cấp', req: true })) +
        F({ b: s + 'mobile', l: 'Di động', req: true, type: 'tel', im: 'tel', ml: 10 }) +
        F({ b: s + 'visa', l: 'Thị thực nhập cảnh (còn hiệu lực), đối với người nước ngoài' }));
  };
  FOOT[7] = FOOT[5];
  function prefill7() {
    if (S.s7.prefilled) return;
    var r = S.rev, s7 = S.s7;
    if (S.s7.rel === 'owner') {
      if (!s7.name) s7.name = r.repName;
      if (!s7.dob) s7.dob = r.repDob;
      if (!s7.idNo) s7.idNo = r.cccd;
      if (!s7.perm) s7.perm = [r.permAddr, r.permWard, r.permProv].filter(Boolean).join(', ');
      if (!s7.job) s7.job = S.s5.job;
      if (!s7.mobile) s7.mobile = S.s5.mobile;
      if (!s7.cur) s7.cur = [S.s5.curAddr, S.s5.curWard, S.s5.curProv].filter(Boolean).join(', ');
      if (S.s5.nationality !== VN) s7.nat = S.s5.nationality;
    }
    s7.prefilled = true;
  }

  /* 8 · Quyết toán */
  BODY[8] = function () {
    var s = 's8.';
    var sess = ['Phiên 1 (11:00)', 'Phiên 2 (16:00)', 'Phiên 3 (23:00)'].map(function (t, i) {
      return '<label class="chk"><input type="checkbox" data-bind="s8.sess.' + i + '"' + (S.s8.sess[i] ? ' checked' : '') + ' aria-describedby="f-s8-sess-e"><span>' + t + '</span></label>';
    }).join('');
    return card('Chọn hình thức quyết toán',
      '<div class="f"><span class="lbl" id="lg-cycle">1. Chu kỳ quyết toán<em class="rq" aria-hidden="true">*</em></span>' +
        RG({ b: s + 'cycle', lid: 'lg-cycle', opts: [{ v: 'day', l: 'Theo ngày' }, { v: 'month', l: 'Theo tháng' }] }) + '</div>' +
      '<div class="f" data-if="day8"><span class="lbl" id="lg-sess">2. Phiên quyết toán<em class="rq" aria-hidden="true">*</em></span>' +
        '<div class="rg" role="group" aria-labelledby="lg-sess">' + sess + '</div>' + errSpan('s8.sess') + '</div>') +
      card('Tài khoản nhận tiền thanh toán <em class="rq" aria-hidden="true">*</em>',
        F({ b: s + 'acc', l: 'Số tài khoản', req: true, im: 'numeric', ml: 19 }) +
        SEL({ b: s + 'bank', l: 'Ngân hàng mở tài khoản', ph: 'Chọn ngân hàng', opts: BANKS }) +
        F({ b: s + 'holder', l: 'Tên chủ tài khoản', req: true, hint: 'Trùng tên chủ hộ hoặc tên HKD' }) +
        SEL({ b: s + 'accType', l: 'Loại tài khoản', req: true, ph: 'Chọn loại tài khoản', opts: ACC_TYPES }) +
        F({ b: s + 'openDate', l: 'Ngày mở tài khoản', ph: 'dd/mm/yyyy', ml: 10 }) +
        '<div class="f"><span class="lbl" id="lg-status">Tình trạng tài khoản</span>' +
        RG({ b: s + 'status', lid: 'lg-status', opts: [{ v: 'normal', l: 'Hoạt động bình thường' }, { v: 'abnormal', l: 'Bất thường (nêu rõ lý do)' }] }) + '</div>' +
        TA({ b: s + 'reason', l: 'Lý do', req: true, cond: 'abn8' }));
  };
  FOOT[8] = FOOT[5];

  /* 9 · Thông tin khác */
  BODY[9] = function () {
    return '<h2 class="sec">Thông tin bổ sung</h2>' +
      card('ĐVCNTT liên quan danh sách cấm vận, cảnh báo, người nước ngoài có ảnh hưởng chính trị <em class="rq" aria-hidden="true">*</em>',
        RG({ b: 's9.rel', lid: 'lg-ban', req: true, opts: [{ v: 'no', l: 'Không liên quan' }, { v: 'yes', l: 'Có liên quan (nêu chi tiết)' }] }) +
        TA({ b: 's9.detail', l: 'Chi tiết', req: true, cond: 'yes9' }), { id: 'lg-ban' }) +
      '<div class="alert info">' + ic('info') + '<div>Danh sách theo quy định của NHNN, cơ quan có thẩm quyền, khuyến cáo của NAPAS. Nếu không chắc, chọn Có và nêu lý do để NIVC rà soát.</div></div>';
  };
  FOOT[9] = FOOT[5];

  /* 10 · Hoàn tất */
  var EXTRAS = [
    { k: 'reorg', l: 'Quyết định tổ chức lại, giải thể, phá sản, chấm dứt hoạt động của HKD (nếu có)' },
    { k: 'rep', l: 'CMND/CCCD/Hộ chiếu của Người đại diện theo pháp luật' },
    { k: 'ubo', l: 'CMND/CCCD/Hộ chiếu của chủ sở hữu hưởng lợi' },
    { k: 'other', l: 'Giấy tờ khác' }
  ];
  function fileLine(slot, title) {
    var f = S.files[slot], e = fileErr[slot];
    return (f ? '<div class="fname">' + ic('file') + '<span>' + esc(f.name) + '</span>' +
      '<button type="button" class="ib" style="width:32px;height:32px" data-act="rmfile" data-slot="' + slot + '" aria-label="Xoá tệp ' + esc(title) + '">' + ic('close') + '</button></div>' : '') +
      (e ? '<span class="h e" role="alert">' + esc(e) + '</span>' : '');
  }
  function upBtn(slot, title) {
    return '<button type="button" class="btn s" data-act="pick" data-slot="' + slot + '" aria-label="Tải lên: ' + esc(title) + '">' + ic('upload') + 'Tải lên</button>';
  }
  function reqDoc(label, ok) {
    return '<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span class="okdot"' + (ok ? '' : ' style="background:var(--error-bg);color:var(--error-text)"') + '>' + ic(ok ? 'check' : 'close') + '</span>' +
      '<span class="lb" style="flex:1;min-width:0">' + label + '</span>' + (ok ? '<span class="tag success">Đã tải</span>' : '<span class="tag error">Chưa tải</span>') + '</div>';
  }
  BODY[10] = function () {
    if (S.submitted) return doneView();
    var auth = S.s5.signer === 'auth';
    var authTitle = 'CCCD và Giấy uỷ quyền của người được uỷ quyền';
    return '<h2 class="sec">Tài liệu xác minh</h2><p class="sm mut">Hệ thống tự tick theo tệp đã tải.</p>' +
      card('Bắt buộc',
        reqDoc('Giấy chứng nhận đăng ký Hộ kinh doanh', !!S.files.dkkd) +
        reqDoc('CMND/CCCD/Hộ chiếu của Chủ hộ kinh doanh', !!(S.files.front && S.files.back)) +
        (auth ? '<div class="col" style="gap:6px">' + reqDoc(authTitle, !!S.files.auth) +
          '<div style="margin-left:26px" class="col" ><div>' + upBtn('auth', authTitle) + '</div>' + fileLine('auth', authTitle) + errSpan('files.auth') + '</div></div>' : '')) +
      card('Tài liệu bổ sung (nếu có)', EXTRAS.map(function (x) {
        var slot = 'x_' + x.k;
        return '<div>' + CB('s10.x.' + x.k, esc(x.l), { noErr: true, ext: true }) +
          '<div style="margin:6px 0 0 28px" class="col" ><div>' + upBtn(slot, x.l) + '</div>' + fileLine(slot, x.l) + errSpan('s10.x.' + x.k) + '</div></div>';
      }).join('')) +
      card('Cam kết của khách hàng <em class="rq" aria-hidden="true">*</em>',
        CB('s10.c1', 'Dữ liệu cá nhân cung cấp cho NIVC và NAPAS đã có sự đồng ý của chủ thể dữ liệu theo Điều 11 Nghị định 13/2023/NĐ-CP') +
        CB('s10.c2', 'Cam kết thông tin chính xác, cập nhật, đầy đủ; đồng ý để NAPAS xác thực từ mọi nguồn thông tin')) +
      F({ b: 's10.email', l: 'Email nhận Hợp đồng và Biểu mẫu', req: true, type: 'email', im: 'email', ph: 'ten@email.com', ac: 'email' }) +
      card('Các bước tiếp theo', NEXT_STEPS);
  };
  FOOT[10] = function () {
    if (S.submitted) return btn('Làm lại từ đầu', 'reset', 'solid blk');
    return btn('Hoàn tất nộp hồ sơ', 'submit', 'solid blk') + btn('Quay lại', 'prev', 'blk');
  };
  function doneView() {
    var cyc = S.s8.cycle === 'day'
      ? 'Theo ngày · ' + ['11:00', '16:00', '23:00'].filter(function (_, i) { return S.s8.sess[i]; }).join(', ')
      : 'Theo tháng';
    return '<div class="done"><span class="big-ic ok">' + ic('okc') + '</span><h2 id="done-t" tabindex="-1">Đã nộp hồ sơ (giả lập)</h2>' +
      '<p class="mut">Mã hồ sơ mẫu: <b>' + esc(S.refCode) + '</b></p></div>' +
      '<div class="alert info">' + ic('info') + '<div>Đây là kết quả giả lập. Prototype không gửi email và không gọi API. Ở hệ thống thật, Hợp đồng và Biểu mẫu 01B sẽ gửi tới <b style="display:inline">' + esc(S.s10.email) + '</b>.</div></div>' +
      card('Tóm tắt hồ sơ', '<dl class="kv">' +
        kv('Tên HKD', S.rev.hkdName) + kv('Mã số thuế', S.rev.mst) + kv('Số cửa hàng', S.stores.length + '/3') +
        kv('Quyết toán', cyc) + kv('Email', S.s10.email) + '</dl>') +
      card('Các bước tiếp theo', NEXT_STEPS);
  }
  function kv(k, v) { return '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>'; }

  /* ---------- render ---------- */
  var app = document.getElementById('app');

  function render(opts) {
    opts = opts || {};
    var n = S.screen, keep = null;
    var pb = document.getElementById('pbody');
    if (opts.keepScroll && pb) keep = pb.scrollTop;
    clearTimeout(ocrTimer);
    app.classList.toggle('auth', n === 0);
    if (n === 0) {
      app.innerHTML = login();
      app.firstChild.id = 'pbody';
    } else {
      var m = META[n];
      if (n === 7) prefill7();
      if (n === 5) syncSameAddr();
      app.innerHTML = '<div class="pbar">' +
        (m.back === false ? '' : '<button type="button" class="ib" data-act="prev" aria-label="Quay lại">' + ic('back') + '</button>') +
        '<h1 class="t" id="scr-title" tabindex="-1">' + esc(m.t) + '</h1>' +
        '<button type="button" class="ib" data-act="help" aria-label="Trợ giúp">' + ic('help') + '</button></div>' +
        '<div class="pbody" id="pbody">' + progress(m) + BODY[n]() + '</div>' +
        '<div class="pfoot">' + FOOT[n]() + '</div>';
      if (n === 5) syncSameAddr();
    }
    if (n === 4) REV_KEYS.forEach(function (k) { if (S.ocr.data) touched['rev.' + k] = true; });
    refresh();
    var pb2 = document.getElementById('pbody');
    if (keep != null && pb2) pb2.scrollTop = keep;
    if (opts.focus) {
      var h = document.getElementById(n === 10 && S.submitted ? 'done-t' : 'scr-title');
      if (h) h.focus({ preventScroll: true });
    }
    if (n === 3 && S.ocr.status !== 'ok' && S.ocr.status !== 'err' && !opts.noRun) runOcr();
  }

  function go(n) {
    S.screen = n;
    render({ focus: true });
    save();
  }

  function errorsNow() { return V[S.screen] ? V[S.screen]() : {}; }

  function refresh() {
    var n = S.screen;
    Object.keys(COND).forEach(function (k) {
      var on = COND[k]();
      app.querySelectorAll('[data-if="' + k + '"]').forEach(function (el) { el.hidden = !on; });
      app.querySelectorAll('[data-dis="' + k + '"]').forEach(function (el) { el.disabled = on; });
    });
    if (n === 5) syncSameAddr();
    var E = errorsNow();
    if (n === 6 && !formOpen()) E = {};
    if (n === 6 && tried['6s'] && !S.stores.length && !(tried[6] && Object.keys(E).length)) E.stores = 'Khai báo ít nhất 1 cửa hàng';
    app.querySelectorAll('[data-err]').forEach(function (el) {
      var k = el.getAttribute('data-err'), msg = E[k];
      var show = !!msg && (tried[n] || touched[k] || (k === 'stores'));
      el.textContent = show ? msg : '';
      el.hidden = !show;
      var input = document.getElementById(idOf(k));
      if (input && input.tagName !== 'DIV') input.setAttribute('aria-invalid', show ? 'true' : 'false');
      if (k === 's8.sess' || k.indexOf('s10.x.') === 0) {
        app.querySelectorAll('[data-bind^="' + k + '"]').forEach(function (i) { i.setAttribute('aria-invalid', show ? 'true' : 'false'); });
      }
    });
    if (n === 4) {
      app.querySelectorAll('[data-edited]').forEach(function (el) {
        var k = el.getAttribute('data-edited');
        el.hidden = !(S.ocr.data && String(S.rev[k]).trim() !== String(S.ocr.data[k]));
      });
      var b = app.querySelector('.pfoot [data-act="next"]'), ok = revReady();
      if (b) b.disabled = !ok;
      var hint = document.getElementById('rev-hint');
      if (hint) hint.hidden = ok;
    }
    if (n === 2) {
      var b2 = app.querySelector('.pfoot [data-act="next"]');
      if (b2) b2.disabled = !filesReady();
      var nf = document.getElementById('need-files');
      if (nf) nf.hidden = filesReady();
    }
  }

  function focusFirstError() {
    var el = app.querySelector('[data-err]:not([hidden])');
    if (!el) return;
    var k = el.getAttribute('data-err');
    var target = document.getElementById(idOf(k)) || app.querySelector('[data-bind^="' + k + '"]') || el;
    if (target.disabled) target = el;
    if (target === el) el.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    (target.closest('.f') || target).scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function clearTouched(prefix) { Object.keys(touched).forEach(function (k) { if (k.indexOf(prefix) === 0) delete touched[k]; }); }

  /* ---------- toast + dialog ---------- */
  var toastT = null;
  function toast(msg) {
    var t = app.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); app.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { if (t) t.hidden = true; }, 2600);
  }
  var dlg = document.getElementById('dlg');
  function dialog(title, body, buttons) {
    document.getElementById('dlg-t').textContent = title;
    document.getElementById('dlg-b').textContent = body;
    var f = document.getElementById('dlg-f');
    f.innerHTML = '';
    buttons.forEach(function (b, i) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'btn ' + (b.cls || ''); el.textContent = b.l;
      el.addEventListener('click', function () { closeDlg(); if (b.fn) b.fn(); });
      f.appendChild(el);
      if (i === buttons.length - 1) setTimeout(function () { el.focus(); }, 0);
    });
    if (dlg.showModal) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } } else dlg.setAttribute('open', '');
  }
  function closeDlg() { if (dlg.close) { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } } else dlg.removeAttribute('open'); }

  /* ---------- files ---------- */
  function checkFile(f) {
    var ext = (f.name.split('.').pop() || '').toLowerCase();
    if (EXT_OK.indexOf(ext) < 0) return 'Định dạng không hỗ trợ. Chỉ nhận .png, .jpeg, .pdf.';
    if (f.size > MAX_FILE) return 'Tệp vượt quá 5 MB. Vui lòng chọn tệp nhỏ hơn.';
    return '';
  }
  function pick(slot, capture) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = capture ? 'image/*' : '.png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf';
    if (capture) inp.setAttribute('capture', 'environment');
    inp.hidden = true;
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      if (f) {
        var e = checkFile(f);
        fileErr[slot] = e;
        if (!e) {
          /* Only the name and size are kept. File contents are never read. */
          S.files[slot] = { name: f.name, size: f.size };
          if (slot.indexOf('x_') === 0) S.s10.x[slot.slice(2)] = true;
          if (S.screen === 2) { S.ocr.status = 'idle'; }
        }
      }
      inp.value = '';
      if (inp.parentNode) inp.parentNode.removeChild(inp);
      render({ keepScroll: true, noRun: true });
      save();
    });
    document.body.appendChild(inp);
    inp.click();
  }

  /* ---------- actions ---------- */
  function next() {
    var n = S.screen;
    if (n === 6) return next6();
    if (n === 2 && !filesReady()) return;
    if (n === 4 && !revReady()) return;
    var E = errorsNow();
    if (Object.keys(E).length) { tried[n] = true; refresh(); focusFirstError(); return; }
    if (n === 2) S.ocr.status = 'idle';
    go(n + 1);
  }
  function next6() {
    if (formOpen() && (sfFilled() || !S.stores.length)) {
      if (!saveStore()) return;
    }
    if (!S.stores.length) { tried['6s'] = true; refresh(); return; }
    go(7);
  }
  function prev() {
    var n = S.screen;
    if (n <= 1) return go(0);
    if (n === 4) { S.screen = 3; render({ focus: true, noRun: S.ocr.status === 'ok' }); save(); return; }
    go(n - 1);
  }
  function submit() {
    var E = V[10]();
    if (Object.keys(E).length) { tried[10] = true; refresh(); focusFirstError(); return; }
    S.submitted = true;
    S.refCode = 'DEMO-' + String(Math.floor(100000 + Math.random() * 900000));
    render({ focus: true });
    save();
  }
  function reset() {
    dialog('Làm lại từ đầu?', 'Toàn bộ bản nháp trên trình duyệt này sẽ bị xoá.', [
      { l: 'Huỷ' },
      { l: 'Xoá nháp và làm lại', cls: 'solid', fn: function () {
        clearTimeout(ocrTimer); clearDraft();
        S = fresh(); touched = {}; tried = {}; fileErr = {};
        go(0); toast('Đã xoá bản nháp');
      } }
    ]);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var a = el.getAttribute('data-act');
    switch (a) {
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'go': go(+el.getAttribute('data-to')); break;
      case 'help': dialog('Hỗ trợ', 'Cần hỗ trợ? Liên hệ contact@nivc.ai. Hồ sơ được tự lưu nháp trên trình duyệt này.', [{ l: 'Đóng', cls: 'solid' }]); break;
      case 'reset': reset(); break;
      case 'later': save(); go(0); toast('Đã lưu nháp. Bạn có thể quay lại sau.'); break;
      case 'login':
      case 'forgot':
        var m = document.getElementById('login-msg');
        if (m) m.innerHTML = '<div class="alert info">' + ic('info') + '<div>Bản prototype chỉ minh hoạ luồng đăng ký. Chọn “Đăng ký Dịch vụ thanh toán QR” để bắt đầu.</div></div>';
        break;
      case 'pw':
        var pw = document.getElementById('login-pw'), show = pw.type === 'password';
        pw.type = show ? 'text' : 'password';
        el.setAttribute('aria-pressed', String(show));
        el.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
        el.innerHTML = ic(show ? 'eyeoff' : 'eye');
        break;
      case 'pick': pick(el.getAttribute('data-slot'), el.hasAttribute('data-cap')); break;
      case 'rmfile':
        var slot = el.getAttribute('data-slot');
        delete S.files[slot]; delete fileErr[slot];
        if (S.screen === 2) S.ocr.status = 'idle';
        render({ keepScroll: true, noRun: true }); save();
        break;
      case 'ocr-run': runOcr(); break;
      case 'manual':
        clearTimeout(ocrTimer);
        S.ocr.manual = true; S.ocr.data = null; S.ocr.status = 'idle';
        REV_KEYS.forEach(function (k) { S.rev[k] = ''; });
        S.revConfirm = false; S.s7.prefilled = false; clearTouched('rev.');
        go(4);
        break;
      case 'st-add': if (saveStore()) { render({ keepScroll: true }); toast('Đã lưu cửa hàng'); var t = document.getElementById(idOf('sf.name')); if (t) t.focus(); } save(); break;
      case 'st-save': if (saveStore()) { render({ keepScroll: true }); toast('Đã lưu thay đổi'); } save(); break;
      case 'st-cancel': S.sf = fresh().sf; S.editIdx = -1; tried[6] = false; clearTouched('sf.'); render({ keepScroll: true }); save(); break;
      case 'st-edit':
        var i = +el.getAttribute('data-i');
        S.sf = JSON.parse(JSON.stringify(S.stores[i])); S.editIdx = i; tried[6] = false; clearTouched('sf.');
        render({ keepScroll: true });
        var nm = document.getElementById(idOf('sf.name')); if (nm) { nm.focus(); nm.scrollIntoView({ block: 'center' }); }
        save();
        break;
      case 'st-del':
        var j = +el.getAttribute('data-i');
        S.stores.splice(j, 1);
        if (S.editIdx === j) { S.editIdx = -1; S.sf = fresh().sf; } else if (S.editIdx > j) S.editIdx--;
        render({ keepScroll: true }); toast('Đã xoá cửa hàng'); save();
        break;
      case 'submit': submit(); break;
    }
  });

  function onBind(e) {
    var el = e.target, b = el && el.getAttribute && el.getAttribute('data-bind');
    if (!b) return;
    if (el.type === 'radio' && !el.checked) return;
    var v = el.type === 'checkbox' ? el.checked : el.value;
    set(b, v);
    if (e.type === 'change') touched[b.replace(/\.\d+$/, '')] = true;
    if (b === 'ocrFail') { save(); return; }
    refresh();
    save();
  }
  document.addEventListener('input', onBind);
  document.addEventListener('change', onBind);
  document.addEventListener('focusout', function (e) {
    var b = e.target && e.target.getAttribute && e.target.getAttribute('data-bind');
    if (!b || e.target.type === 'checkbox' || e.target.type === 'radio') return;
    touched[b] = true;
    refresh();
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); });

  load();
  render({ focus: false });
  if (restored) toast('Đã khôi phục bản nháp');
})();
