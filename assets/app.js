/* ============================================================
   JavaScript ทั้งหมดของ app.html (ย้ายออกมาจากแท็ก <script> เดิมแบบคำต่อคำ 2026-09-24)
   โหลดแบบ script ธรรมดาต่อจาก supabase-js ที่ท้าย app.html — ลำดับการทำงานเหมือนตอนอยู่ในหน้าเดิมทุกอย่าง
   ที่อยู่ไฟล์ใน import() อ้างจากโฟลเดอร์ assets/ นี้ (เช่น ./custom-boss-api.js)
   ส่วนที่อยู่รูป/ลิงก์ในโค้ด (เช่น assets/Poring.gif ใน innerHTML) ยังอ้างจากหน้าเว็บตามเดิม ไม่ต้องแก้
   แก้ไฟล์นี้แล้วต้องเปลี่ยนเลข ?v= ที่แท็ก <script src> ใน app.html ทุกครั้ง ไม่งั้นผู้ใช้บางคนจะได้ไฟล์เก่าค้างในเครื่อง
   ============================================================ */
(async function(){
  "use strict";

  // ลิงก์ในอีเมล (ยืนยันอีเมล / ตั้งรหัสผ่านใหม่) ที่หมดอายุหรือเคยกดไปแล้ว: Supabase พากลับมาที่ app.html พร้อม
  // #error=access_denied&error_code=otp_expired&error_description=... — อ่านเก็บไว้ก่อนสร้าง client
  // แล้วตอนบูตเสร็จ (ท้ายไฟล์) ค่อยล้างออกจาก URL + แจ้งผู้ใช้ว่าต้องขอลิงก์ใหม่
  var emailLinkError = (function(){
    try{
      var hp = new URLSearchParams(location.hash.replace(/^#/, '')), qp = new URLSearchParams(location.search);
      var code = hp.get('error_code') || qp.get('error_code') || '';
      var desc = hp.get('error_description') || qp.get('error_description') || '';
      var err = hp.get('error') || qp.get('error') || '';
      return (code || desc || err) ? { code:code, desc:desc, error:err } : null;
    }catch(e){ return null; }
  })();

  // ที่อยู่หน้าตอนเปิดเข้ามา (ก่อน supabase-js ล้างรหัสในลิงก์อีเมลออกจาก URL) — ใช้ดูแหล่งที่มาของการเข้าเว็บรอบนี้ (Track ด้านล่าง)
  var ENTRY_SEARCH = location.search, ENTRY_HASH = location.hash;

  var supa = window.supabase.createClient(
    'https://jnwckkcjurchnppekhpc.supabase.co',
    'sb_publishable_Z_xnoeSTMY2t-VqaDfPmKg_FfOCjTOf'
  );
  var CustomAPI = (await import('./custom-boss-api.js?v=20260929-audit1')).createCustomBossAPI(supa);

  // ---------- บันทึกการใช้งานเว็บ (ส่งเข้า log_events → แดชบอร์ดแอดมิน admin.html) ----------
  // เก็บแค่: เข้าเว็บ, เปิดหน้าไหน/อยู่นานเท่าไหร่, ขั้นตอนการซื้อแพ็กเกจ, สมัครสมาชิก
  // แต่ละเครื่องมีรหัสสุ่ม (ไม่ใช่ข้อมูลส่วนตัว) · ส่งเป็นชุดทุก 10 วินาที/ตอนสลับแท็บ · ส่งไม่ผ่านก็ทิ้ง ไม่กระทบการใช้งาน
  // ชื่อเหตุการณ์/หน้าต้องอยู่ในรายการที่ log_events อนุญาต (supabase/migrations/20260924000400_app_events.sql)
  var Track = (function(){
    var vid, queue = [], timer = null, curPage = null, acc = 0;
    var visibleSince = document.hidden ? 0 : Date.now();
    try{
      vid = localStorage.getItem('gum100_vid');
      if(!vid || !/^[A-Za-z0-9-]{8,40}$/.test(vid)){
        vid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12));
        localStorage.setItem('gum100_vid', vid);
      }
    }catch(e){ vid = 'tmp-'+Math.random().toString(36).slice(2,12); }
    function flush(){
      if(!queue.length) return;
      var batch = queue.splice(0, 30);
      supa.rpc('log_events', { p_visitor: vid, p_events: batch }).then(function(){}, function(){});
      if(queue.length) flush();
    }
    function push(e, page, value, meta, source){
      var ev = { e:e, p:page||null, v:value==null ? null : Math.max(0, Math.round(value)), m:meta||null };
      if(source) ev.s = source;
      queue.push(ev);
      if(queue.length >= 25){ flush(); return; }
      if(!timer) timer = setTimeout(function(){ timer = null; flush(); }, 10000);
    }
    // เวลาที่อยู่ในหน้าเดิม: นับเฉพาะตอนแท็บเปิดดูอยู่ ส่งทีละช่วง (ตอนเปลี่ยนหน้า/ซ่อนแท็บ) ช่วงละไม่เกิน 30 นาที
    function sendPageTime(){
      if(visibleSince){ acc += Date.now() - visibleSince; visibleSince = document.hidden ? 0 : Date.now(); }
      var s = Math.min(1800, Math.round(acc/1000));
      acc = 0;
      if(curPage && s >= 2) push('page_time', curPage, s);
    }
    function page(p){
      if(!p || p === curPage) return;
      sendPageTime();
      curPage = p;
      push('page_view', p);
    }
    document.addEventListener('visibilitychange', function(){
      if(document.hidden){ sendPageTime(); visibleSince = 0; flush(); }
      else visibleSince = Date.now();
    });
    // ประเภทอุปกรณ์ (แนบไปกับ 'visit'): จอสัมผัส + ด้านสั้นของจอ < 600px = มือถือ, จอสัมผัสที่ใหญ่กว่านั้น = แท็บเล็ต
    function deviceType(){
      var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
      var shortSide = Math.min(screen.width || 0, screen.height || 0) || Math.min(window.innerWidth, window.innerHeight);
      if(coarse && shortSide < 600) return 'mobile';
      return coarse ? 'tablet' : 'desktop';
    }
    // แหล่งที่มาของการเข้าเว็บรอบนี้ (แนบไปกับ 'visit' → แดชบอร์ดแอดมิน "รายงานรายวัน") — ต้องตรงกับสคริปต์ส่วนหัวของ index.html
    // เข้าผ่านหน้าแรก = หน้าแรกจำไว้ให้แล้วใน sessionStorage gum100_src · เข้า app.html ตรง (บุ๊กมาร์ก/ลิงก์โฆษณาที่ชี้มาแอป) = หาเองที่นี่
    // tag:<ป้าย> = ?src= หรือ utm_ ในลิงก์ · facebook / line / google ฯลฯ = เว็บ/แอปต้นทาง, fbclid ฯลฯ หรือเบราว์เซอร์ในแอป
    // email = ลิงก์ในอีเมล · ref:<เว็บ> = เว็บอื่น · direct = เข้าตรง/ไม่ทราบ
    var TRACK_PARAM = /^(src|fbclid|gclid|gbraid|wbraid|gad_source|ttclid|msclkid|igshid|igsh|utm_[a-z]+)$/i;
    // search / hash = ที่อยู่หน้าตอนเปิดเข้ามา (แอปส่งค่าที่เก็บไว้ก่อน supabase-js ล้างรหัสลิงก์อีเมลออก) · ไม่ส่ง = ที่อยู่ปัจจุบัน
    function trafficSource(search, hash){
      if(search == null) search = location.search;
      if(hash == null) hash = location.hash;
      var q = {};
      try{ new URLSearchParams(search).forEach(function(v, k){ q[k.toLowerCase()] = v; }); }catch(e){}
      var clean = function(s){ return String(s || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40); };
      var tag = clean(q.src), camp = '';
      if(!tag){ tag = clean(q.utm_source); camp = clean(q.utm_campaign); }
      if(tag) return 'tag:' + tag + (camp ? '/' + camp : '');
      // เปิดจากลิงก์ในอีเมล (ยืนยันอีเมล / ตั้งรหัสผ่านใหม่ รวมลิงก์ที่หมดอายุแล้ว) — ไม่นับเป็น Google/Gmail
      if(q.code || q.token_hash || q.error_code || /^(signup|recovery|magiclink|invite|email_change|email)$/.test(q.type || '') ||
         /(^|[#&])(access_token|token_hash|error_code)=|type=(signup|recovery|magiclink|invite|email_change)/.test(hash)) return 'email';
      if(q.fbclid) return 'facebook';
      if(q.gclid || q.gbraid || q.wbraid || q.gad_source) return 'google';
      if(q.ttclid) return 'tiktok';
      if(q.msclkid) return 'bing';
      if(q.igshid || q.igsh) return 'instagram';
      var host = '';
      try{ host = document.referrer ? new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, '') : ''; }catch(e){}
      if(host && !/(^|\.)gum100\.com$/.test(host) && host !== location.hostname.replace(/^www\./, '')){
        // เว็บ/แอปต้นทาง (แอปบน Android ส่งมาเป็นชื่อแพ็กเกจ เช่น com.facebook.katana)
        var known = [
          ['messenger', /(^|\.)(messenger\.com|m\.me)$|^com\.facebook\.(orca|mlite)$/],
          ['facebook', /(^|\.)(facebook\.com|fb\.com|fb\.me)$|^com\.facebook\./],
          ['instagram', /(^|\.)instagram\.com$|^com\.instagram\./],
          ['line', /(^|\.)(line\.me|line-apps\.com|naver\.jp)$|^jp\.naver\.line\./],
          ['email', /^(mail\.google\.com|outlook\.(live|office|office365)\.com|mail\.yahoo\.com)$|^com\.google\.android\.gm(\.lite)?$|^com\.microsoft\.office\.outlook$/],
          ['youtube', /(^|\.)(youtube\.com|youtu\.be)$|^com\.google\.android\.youtube$/],
          // เว็บ Google (google.com / google.co.th ฯลฯ) — ไม่จับแอปอื่นของ Google บน Android (com.google.android.*)
          ['google', /(^|\.)google\.(com|co\.[a-z]{2}|[a-z]{2})(\.[a-z]{2})?$|^com\.google\.android\.googlequicksearchbox$/],
          ['tiktok', /(^|\.)tiktok\.com$|^com\.(zhiliaoapp\.musically|ss\.android\.ugc\.trill)$/],
          ['discord', /(^|\.)(discord\.com|discordapp\.com|discord\.gg)$|^com\.discord$/],
          ['x', /(^|\.)(twitter\.com|x\.com|t\.co)$|^com\.twitter\.android$/],
          ['bing', /(^|\.)bing\.com$/],
          ['pantip', /(^|\.)pantip\.com$/]
        ];
        for(var i = 0; i < known.length; i++) if(known[i][1].test(host)) return known[i][0];
        return 'ref:' + host.replace(/[^a-z0-9.-]/g, '').slice(0, 50);
      }
      // ไม่มีเว็บต้นทาง: เบราว์เซอร์ในแอป (LINE / Facebook / Messenger / IG / TikTok) มักไม่ส่ง referrer — ดูชื่อแอปใน user agent
      var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
      if(/FB_IAB\/MESSENGER|MessengerForiOS|MessengerLite/i.test(ua)) return 'messenger';
      if(/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return 'facebook';
      if(/Instagram/i.test(ua)) return 'instagram';
      if(/\bLine\//i.test(ua)) return 'line';
      if(/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return 'tiktok';
      return 'direct';
    }
    var source = null;
    try{
      var explicitSource = /[?&](src|utm_source|fbclid|gclid|gbraid|wbraid|gad_source|ttclid|msclkid|igshid|igsh)=/i.test(ENTRY_SEARCH);
      source = sessionStorage.getItem('gum100_src');
      if(!source || explicitSource){ source = trafficSource(ENTRY_SEARCH, ENTRY_HASH); sessionStorage.setItem('gum100_src', source); }
    }catch(e){ source = trafficSource(ENTRY_SEARCH, ENTRY_HASH); }
    // ลบพารามิเตอร์ติดตามออกจาก URL (คัดลอกลิงก์แชร์ต่อแล้วไม่พาป้ายโฆษณาไปด้วย) — พารามิเตอร์อื่น (auth / ล็อกอินจากอีเมล) คงไว้
    try{
      var entry = new URL(location.href), dropped = false;
      Array.from(entry.searchParams.keys()).forEach(function(k){ if(TRACK_PARAM.test(k)){ entry.searchParams.delete(k); dropped = true; } });
      if(dropped) history.replaceState(history.state, '', entry.pathname + entry.search + entry.hash);
    }catch(e){}
    try{
      if(!sessionStorage.getItem('gum100_visit')){ sessionStorage.setItem('gum100_visit', '1'); push('visit', null, null, deviceType(), source); }
    }catch(e){ push('visit', null, null, deviceType(), source); }
    // error ที่ผู้ใช้เจอ: error เดิมส่งครั้งเดียวต่อการเปิดเว็บ และไม่เกิน 10 เรื่อง (ฐานข้อมูลกันซ้ำอีกชั้น)
    // kind: 'js' โค้ดพัง · 'promise' งานเบื้องหลังล้มเหลว · 'sync' ซิงก์ขึ้นคลาวด์ไม่ได้ · 'load' โหลดจากคลาวด์ไม่ได้
    var errSent = {}, errCount = 0;
    function error(kind, msg){
      msg = String(msg == null ? '' : msg).replace(/\s+/g, ' ').trim().slice(0, 200);
      var key = kind + '|' + msg;
      if(!msg || errSent[key] || errCount >= 10) return;
      errSent[key] = true; errCount++;
      queue.push({ e:'client_error', p:curPage, v:null, m:kind, d:msg });
      if(!timer) timer = setTimeout(function(){ timer = null; flush(); }, 10000);
    }
    function errText(x){
      if(!x) return '';
      if(typeof x === 'string') return x;
      return x.message || x.error_description || x.msg || (x.code ? 'code ' + x.code : '') || String(x);
    }
    window.addEventListener('error', function(ev){
      if(!ev || !ev.message) return; // ไม่ใช่ error ของโค้ด (เช่นรูปโหลดไม่ขึ้น) ไม่นับ
      var at = ev.filename ? ' @' + String(ev.filename).split('/').pop().split('?')[0] + ':' + (ev.lineno || 0) : '';
      error('js', ev.message + at);
    });
    window.addEventListener('unhandledrejection', function(ev){ error('promise', errText(ev && ev.reason)); });
    return { push:push, page:page, flush:flush, error:function(kind, x){ error(kind, errText(x)); },
             current:function(){ return curPage; }, device:deviceType };
  })();

  // ---------- สัญญาณ "ยังอยู่" (แดชบอร์ดแอดมิน: ออนไลน์ตอนนี้ / ใช้งานวันนี้ / ช่วงเวลาใช้งาน / เวลาใช้งาน) ----------
  // เฉพาะตอนล็อกอิน · ทุก ~1 นาที ทั้งแท็บที่เปิดดูและแท็บพื้นหลัง (ผู้ใช้ให้นับคนที่เปิดจับเวลาบอสทิ้งไว้ด้วย)
  // + ส่งทันทีตอนสลับแท็บ ให้สถานะ "เปิดดูอยู่/พื้นหลัง" ตรง · ฐานข้อมูลนับนาทีใช้งานไม่เกิน 1 ครั้ง/นาที (หลายแท็บไม่นับซ้ำ)
  // ยังไม่ได้รัน SQL (ไม่มี touch_presence) → หยุดส่งจนกว่าจะรีเฟรชหน้า
  var presenceLastAt = 0, presenceOff = false;
  function presencePing(force){
    if(presenceOff || !App.session || !App.session.id || App.isGuest) return;
    var now = Date.now();
    if(now - presenceLastAt < (force ? 15000 : 50000)) return;
    presenceLastAt = now;
    supa.rpc('touch_presence', { p_page: Track.current(), p_visible: !document.hidden, p_device: Track.device() }).then(function(res){
      if(res && res.error && /touch_presence|PGRST202/.test((res.error.message||'')+' '+(res.error.code||''))) presenceOff = true;
    }, function(){});
  }
  setInterval(function(){ presencePing(false); }, 60000);
  document.addEventListener('visibilitychange', function(){ presencePing(true); });

  var pad2 = function(n){ return String(n).padStart(2,'0'); };
  var todayKey = function(ts){ return new Date(ts).toDateString(); };
  var dayShift = function(ts, days){ return new Date(new Date(ts).setDate(new Date(ts).getDate()+days)); };
  var fmtDate = function(ts){ return new Date(ts).toLocaleDateString('th-TH', {day:'numeric',month:'short',year:'numeric'}); };
  var fmtDateTime = function(ts){ return new Date(ts).toLocaleString('th-TH', {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}); };
  var fmtClock = function(ts){ return new Date(ts).toLocaleTimeString('th-TH', {hour12:false}); };

  // Parses "the clock time the boss died" from the นาที field, accepting either
  // "14.35" (hour.minute — minute taken literally, so ".5" means :05) or a bare "1435"/
  // "935" (HHMM/HMM, last 2 digits are minutes). Returns a timestamp for today at that
  // time, rolled back one day only if it lands more than 5 min ahead of the device clock
  // (a boss can't die later than "now" — up to 5 min ahead counts as clock skew between
  // this device and the game/party clock, so it stays today; typed 00.00 at 23.59 = the
  // minute just starting) — or null if the text doesn't parse into a valid time at all.
  // เวลาที่พิมพ์ใช้ตามจริง ไม่ตัดให้เท่า "ตอนนี้" — สมาชิกที่พิมพ์นาทีเดียวกันได้เวลาเดียวกัน
  function parseDeathTimeInput(raw){
    raw = String(raw||'').trim();
    if(!raw) return null;
    var hh, mm;
    if(raw.indexOf('.')!==-1 || raw.indexOf(':')!==-1){
      var parts = raw.split(/[.:]/);
      if(parts.length!==2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) return null;
      hh = parseInt(parts[0], 10); mm = parseInt(parts[1], 10);
    } else if(/^\d{3,4}$/.test(raw)){
      hh = parseInt(raw.slice(0, raw.length-2), 10);
      mm = parseInt(raw.slice(-2), 10);
    } else {
      return null;
    }
    if(!(hh>=0 && hh<=23) || !(mm>=0 && mm<=59)) return null;
    var now = Date.now(), SKEW = 5*60000;
    var d = new Date(now);
    d.setHours(hh, mm, 0, 0);
    if(d.getTime() > now + SKEW) d.setDate(d.getDate()-1);                 // เช่น พิมพ์ 23.50 ตอน 00.10 → เมื่อวาน
    else if(now - d.getTime() > 86400000 - SKEW) d.setDate(d.getDate()+1);  // เช่น พิมพ์ 00.00 ตอน 23.59.40 → นาทีที่กำลังจะถึง
    return d.getTime();
  }

  function fmtDuration(ms){
    var neg = ms < 0;
    ms = Math.abs(ms);
    var h = Math.floor(ms/3600000);
    var m = Math.floor((ms%3600000)/60000);
    var s = Math.floor((ms%60000)/1000);
    return (neg?'+':'') + h+':'+pad2(m)+':'+pad2(s);
  }

  function store(key, fallback){
    try{ var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch(e){ return fallback; }
  }
  // เขียนไม่ลงเมื่อไหร่ (พื้นที่เบราว์เซอร์เต็ม) จำไว้ — ตัวซิงก์คลาวด์จะเลิกเชื่อแคชในเครื่องแล้วดึงใหม่ทั้งหมด
  var cachePersistFailed = false;
  function persist(key, val){
    try{ localStorage.setItem(key, JSON.stringify(val)); }catch(e){ cachePersistFailed = true; }
  }

  // Simulates the backend boss catalog — the full list an admin maintains,
  // which the user searches to build their own roster.
  // แคตตาล็อกบอสกลาง — โหลดจากตาราง `bosses` ใน Supabase แทนของคงที่ในโค้ด
  // เพื่อให้แอดมินเพิ่ม/แก้บอสได้ผ่าน Table Editor โดยไม่ต้องแก้ไฟล์นี้อีก
  var CATALOG = [];
  function loadCatalog(){
    return supa.from('bosses').select('*').then(function(res){
      if(res.error){ console.error('loadCatalog', res.error); return; }
      CATALOG = (res.data||[]).map(function(b){
        return { id:b.id, name:b.name, glyph:b.glyph, imageUrl:b.image_url, map:b.map, mapImageUrl:b.map_image_url, loc:b.map_location, minutes:b.respawn_minutes, items:b.items||[] };
      });
      if(App.isGuest) renderRoster(); // ผู้เยี่ยมชม: แคตตาล็อกมาถึงแล้วค่อยวางการ์ดตัวอย่าง
    });
  }
  // รูปไอเทมจากตาราง items (ชื่อ → ลิงก์รูป) แอดมินใส่ผ่าน Table Editor เหมือนรูปบอส/แมพ
  var ITEM_IMAGES = {};
  function itemImageUrl(name){ var key=(name||'').trim().toLowerCase(); return Object.prototype.hasOwnProperty.call(ITEM_IMAGES,key) ? ITEM_IMAGES[key] : null; }
  function itemIconHtml(name, cls){
    var url = itemImageUrl(name);
    return url ? '<img class="'+cls+'" src="'+url.replace(/"/g,'&quot;')+'" alt="">' : '';
  }
  function loadItemImages(){
    return supa.from('items').select('name, image_url').then(function(res){
      if(res.error){ console.error('loadItemImages', res.error); return; }
      ITEM_IMAGES = {};
      (res.data||[]).forEach(function(r){ if(r.image_url) ITEM_IMAGES[(r.name||'').trim().toLowerCase()] = r.image_url; });
      if(App.session){ renderRoster(); renderStats(); } else if(App.isGuest) renderRoster();
    });
  }
  function bossAvatarHtml(boss){
    return boss.imageUrl ? '<img src="'+boss.imageUrl+'" alt="">' : (boss.glyph||'');
  }
  function bossMapHtml(boss){
    return boss.mapImageUrl ? '<img src="'+boss.mapImageUrl+'" alt="">' : mapSVG(boss.map);
  }

  // รายชื่อ + เรทตั้งต้นของแต่ละเซิร์ฟเวอร์ — โหลดจากตาราง `servers` ใน Supabase
  // แทนของคงที่ในโค้ด แอดมินเพิ่ม/ลบ/แก้ได้ผ่าน Table Editor ผู้ใช้เลือกได้เท่าที่มีจริง
  var SERVER_RATES = [];
  function loadServers(){
    return supa.from('servers').select('*').order('sort_order').then(function(res){
      if(res.error){ console.error('loadServers', res.error); return; }
      SERVER_RATES = (res.data||[]).map(function(s){
        // defaultBuy = ราคาตั้งต้นของแอดมิน (buy ถูกเขียนทับด้วยราคาประกาศล่าสุด) — ใช้เป็นราคาอ้างอิงตอนไม่มีประกาศของคนอื่น
        return { id:s.id, name:s.name, buy:s.buy, defaultBuy:s.buy, sell:s.sell, active:s.active!==false, sortOrder:s.sort_order||0 };
      });
    });
  }
  // ---------- "เซิร์ฟเวอร์ที่เล่น" (profiles.servers) เป็นตัวกรองกลางของทุก dropdown เลือกเซิร์ฟ ----------
  // ยกเว้นที่เกี่ยวกับประวัติ ซึ่งต้องโชว์เซิร์ฟที่เคยมีข้อมูลบันทึกไว้ต่อไป แม้จะพักอยู่
  // (ดู historyServerIds สำหรับประวัติซื้อ-ขาย, farmServerIds สำหรับหน้าฟาร์ม, populateItemsServerSelect สำหรับคลังไอเทม)
  function myServerIds(){
    var picked = (App.profile && App.profile.servers) || [];
    var live = SERVER_RATES.filter(function(s){ return picked.indexOf(s.id)!==-1; }).map(function(s){ return s.id; });
    // ผู้เยี่ยมชม / โปรไฟล์ยังโหลดไม่เสร็จ / เซิร์ฟที่เลือกไว้ถูกลบออกจากระบบหมด → ใช้ทุกเซิร์ฟไปก่อน
    // ไม่งั้น dropdown จะว่างเปล่าและกดอะไรไม่ได้เลย
    return live.length ? live : SERVER_RATES.map(function(s){ return s.id; });
  }
  function isRetiredServer(id){ return id!=null && myServerIds().indexOf(id)===-1; }
  // เซิร์ฟพัก (ไม่ได้เล่นแล้ว) ที่เคยมีประวัติ ค่าเริ่มต้น "ซ่อน" ทั้งหมด — ผู้ใช้ต้องมาติ๊กเปิดเองที่
  // หน้าตั้งค่า (การ์ด "เซิร์ฟเวอร์เก่า (พัก) ที่มีประวัติ") ถึงจะโผล่กลับมาใน dropdown ประวัติ/กราฟ
  // เก็บในเครื่อง (localStorage) ไม่ผูกกับบัญชี ไม่ต้องรัน SQL — เปลี่ยนเครื่อง/ล้างเบราว์เซอร์แล้วรีเซ็ตกลับเป็นซ่อนหมด
  function visibleRetiredServerIds(){
    if(!App.keys) return [];
    var v = store(App.keys.retiredServerVisible, []);
    return Array.isArray(v) ? v : [];
  }
  function isRetiredServerVisible(id){ return visibleRetiredServerIds().indexOf(id)!==-1; }
  function setRetiredServerVisible(id, show){
    var v = visibleRetiredServerIds();
    var idx = v.indexOf(id);
    if(show && idx===-1) v.push(id);
    else if(!show && idx!==-1) v.splice(idx, 1);
    persist(App.keys.retiredServerVisible, v);
  }
  // เซิร์ฟที่ "จะโชว์" ใน dropdown ประวัติ/กราฟ = ไม่พัก หรือ พักแต่ติ๊กเปิดไว้
  function isHistoryServerShown(id){ return !isRetiredServer(id) || isRetiredServerVisible(id); }
  // โควต้าจำนวนเซิร์ฟเวอร์ต่อบัญชี — ฟรี 1 เซิร์ฟ ซื้อเพิ่มครั้งละ 50 แต้ม (สล็อตถาวร · เดิม 30 — เปลี่ยน 27 ก.ย. 2569, migration 20260927001000)
  // ตัวจริงบังคับที่ฝั่งฐานข้อมูล (set_my_servers/buy_server_slot) ตรงนี้แค่ใช้วาดหน้าจอ
  var SERVER_SLOT_COST = 50; // ต้องตรงกับ cost ใน buy_server_slot() ของฐานข้อมูล
  function serverQuota(){
    var q = App.profile && App.profile.server_quota;
    return (typeof q === 'number' && q > 0) ? q : 1;
  }
  // ซื้อ "ช่องเซิร์ฟเวอร์" เพิ่ม 1 ช่อง — ซื้อแล้วได้แค่โควต้า ยังไม่ผูกกับเซิร์ฟไหน
  // การ์ดใหม่จะซ้ำกับเซิร์ฟแรกไปก่อน จนกว่าผู้ใช้จะไปเลือกเซิร์ฟที่ 2 เองที่หน้าตั้งค่า
  // (แต้มหักที่ฝั่งเซิร์ฟเวอร์เท่านั้น ตรงนี้เช็คก่อนแค่เพื่อไม่ต้องยิง RPC ทิ้ง)
  function buyServerSlotFlow(){
    // แต้มไม่พอก็เปิดกล่องยืนยันเหมือนกัน (เหมือนกล่องซื้อแพ็กเกจ/ที่นั่งปาร์ตี้): บอกว่าขาดกี่แต้ม + ปุ่มขวาเป็น "เติมแต้ม"
    var have = (App.profile && App.profile.points) || 0;
    var enough = have >= SERVER_SLOT_COST;
    // ถ้าโควต้าที่มีอยู่ครอบคลุมทุกเซิร์ฟในระบบแล้ว ช่องใหม่จะยังไม่มีเซิร์ฟให้ใส่
    // ไม่ห้ามซื้อ (เผื่อมีเซิร์ฟใหม่เข้าระบบ) แต่ต้องบอกให้รู้ตัวก่อนเสียแต้ม
    var quota = serverQuota();
    // นับเฉพาะเซิร์ฟที่เลือกได้จริง (เปิดให้บริการ หรือเลือกไว้อยู่แล้ว) — กฎเดียวกับชิปในหน้าตั้งค่า (renderServerChips)
    // ไม่งั้นเซิร์ฟที่ปิดให้บริการถูกนับด้วย แล้วไม่เตือน ทั้งที่ช่องที่ซื้อเพิ่มไม่มีเซิร์ฟให้ใส่
    var mySel = (App.profile && App.profile.servers) || [];
    var usable = SERVER_RATES.filter(function(s){ return s.active || mySel.indexOf(s.id)!==-1; }).length;
    var wasteWarn = quota >= usable
      ? '<span class="buy-confirm-warn"><b>หมายเหตุ:</b> ตอนนี้ระบบมี '+usable+' เซิร์ฟเวอร์ที่เลือกได้ และคุณมีโควต้า '+quota+' ช่องแล้ว ช่องที่ซื้อเพิ่มจะยังใช้ไม่ได้จนกว่าจะมีเซิร์ฟเวอร์ใหม่เข้าระบบ</span>'
      : '';
    // หน้าตาเดียวกับกล่องยืนยันซื้อแพ็กเกจ (คลาส buy-confirm-*): หัว + ตาราง จำนวนช่อง/ราคา/แต้มคงเหลือ + หมายเหตุเป็นข้อ
    showConfirm('<span class="buy-confirm-title">ยืนยันเพิ่มช่องเซิร์ฟเวอร์</span>'+
      '<span class="buy-confirm-plan">+1 ช่อง (ถาวร)</span>'+
      '<span class="buy-confirm-rows">'+
        '<span class="buy-confirm-row"><span>จำนวนช่อง</span><span>'+quota+' → '+(quota+1)+' ช่อง</span></span>'+
        '<span class="buy-confirm-row"><span>ราคา</span><span><b>'+SERVER_SLOT_COST+' แต้ม</b></span></span>'+
        (enough
          ? '<span class="buy-confirm-row"><span>แต้มคงเหลือหลังซื้อ</span><span>'+fmtNum(have-SERVER_SLOT_COST)+' แต้ม</span></span>'
          : '<span class="buy-confirm-row"><span>แต้มไม่พอ</span><span><span class="buy-confirm-short">ขาดอีก '+fmtNum(SERVER_SLOT_COST-have)+' แต้ม</span></span></span>')+
      '</span>'+
      '<span class="buy-confirm-notes">'+
        '<span>ช่องใหม่จะใช้เซิร์ฟเดียวกับช่องแรกไปก่อน เลือกเซิร์ฟที่ต้องการได้ที่หน้า "ตั้งค่า"</span>'+
        '<span>ช่องที่ซื้อเป็นของถาวร ลบการ์ดแล้วเพิ่มใหม่ได้ฟรี</span>'+
      '</span>'+wasteWarn, function(){
      if(!enough){ openTopup(); return; }
      if(serverSlotBusy){ toast('กำลังทำรายการก่อนหน้าอยู่ รอสักครู่'); return; } // ยืนยันซ้ำระหว่างรอผล — ไม่หักแต้มซ้ำ
      serverSlotBusy = true;
      supa.rpc('buy_server_slot').then(function(res){
        serverSlotBusy = false;
        if(res.error){ toast(res.error.message || 'ซื้อโควต้าไม่สำเร็จ'); return; }
        return refreshProfile().then(function(){
          addRateSlot();
          renderAll();
          // เผื่อกดจากปุ่มในหน้าตั้งค่าเอง (การ์ด "เซิร์ฟเวอร์ที่เล่น") ให้ "เล่นอยู่ X/Y" และชิปที่ล็อกไว้
          // อัปเดตตามโควต้าใหม่ทันที ไม่ต้องออกจากหน้าแล้วกลับเข้ามาใหม่
          if(document.getElementById('view-settings') && !document.getElementById('view-settings').hidden) renderSettingsPage();
          toast('ได้ช่องเซิร์ฟเวอร์เพิ่มแล้ว — เลือกเซิร์ฟที่หน้า "ตั้งค่า"');
        });
      }, function(err){ serverSlotBusy = false; console.warn('buy_server_slot', err); toast('ซื้อโควต้าไม่สำเร็จ ลองใหม่อีกครั้ง'); });
    }, null, { ok: enough ? CONFIRM_OK_TEXT : 'เติมแต้ม' });
  }
  var serverSlotBusy = false; // กำลังรอ buy_server_slot
  // เพิ่มการ์ดราคา 1 ใบ: ถ้ายังมีเซิร์ฟที่เลือกไว้แต่ยังไม่มีการ์ด ใช้ตัวนั้นก่อน
  // ถ้าไม่มี (เช่นเพิ่งซื้อช่องแต่ยังไม่ได้เลือกเซิร์ฟที่ 2) ก็ซ้ำกับการ์ดแรกไปก่อน
  function addRateSlot(){
    var mine = myServerIds();
    if(!mine.length) return;
    var unused = mine.filter(function(id){ return App.rateSlots.indexOf(id)===-1; });
    App.rateSlots.push(unused.length ? unused[0] : (App.rateSlots[0] || mine[0]));
    saveRateSlots();
    syncMerchantServersWithRateSlots();
    syncTickerServersWithRateSlots();
  }
  // เรียกหลังล็อกอิน และหลังกด "บันทึกเซิร์ฟเวอร์" ในหน้าตั้งค่า —
  // ตัดเซิร์ฟที่ไม่ได้เล่นแล้วออกจากการ์ดราคา/ชิปประกาศ/กล่องซื้อ-ขาย ให้ตรงกับที่เลือกไว้
  // (ประวัติ คลังไอเทม และหน้าฟาร์ม ไม่โดนตัด — จัดการแยกด้วย *ServerIds() ของตัวเอง)
  // addNew = true เฉพาะตอนกดบันทึกในหน้าตั้งค่า: เซิร์ฟที่เพิ่งเพิ่มเข้ามาจะได้การ์ดราคา
  // และชิปกรองประกาศให้เลยโดยไม่ต้องไปกดเพิ่มเองอีกรอบ ส่วนตอนล็อกอินจะแค่ "ตัดออก"
  // ไม่ใช่ "เติมกลับ" ไม่งั้นการ์ดที่ผู้ใช้ตั้งใจลบทิ้งจะโผล่กลับมาทุกครั้งที่เข้าเว็บ
  function pruneServerSelections(addNew){
    var mine = myServerIds();
    App.rateSlots = App.rateSlots.filter(function(id){ return mine.indexOf(id)!==-1; });
    if(addNew){
      mine.forEach(function(id){
        if(App.rateSlots.indexOf(id)!==-1) return;
        // เซิร์ฟที่เพิ่งเลือกเพิ่ม ให้ไปแทนที่ "ช่องที่ซ้ำ" (ช่องที่เพิ่งซื้อมาแล้วยังไม่ได้กำหนดเซิร์ฟ) ก่อน
        // ถ้าไม่มีช่องซ้ำเหลือ ค่อยเพิ่มการ์ดใหม่ — ไม่งั้นการ์ดจะงอกเกินจำนวนช่องที่ซื้อไว้
        var dupIdx = -1;
        for(var i=App.rateSlots.length-1; i>=0; i--){
          if(App.rateSlots.indexOf(App.rateSlots[i]) !== i){ dupIdx = i; break; }
        }
        if(dupIdx !== -1) App.rateSlots[dupIdx] = id;
        else if(App.rateSlots.length < serverQuota()) App.rateSlots.push(id);
      });
    }
    // จำนวนการ์ดห้ามเกินจำนวนช่องที่ซื้อไว้ — กันกรณีโควต้าลดลง หรือมีคนไปแก้ค่าใน
    // localStorage เพื่อให้ตัวเองมีการ์ดเกินที่จ่ายมา (ตัดท้ายทิ้งให้พอดีโควต้า)
    var cap = serverQuota();
    if(App.rateSlots.length > cap) App.rateSlots = App.rateSlots.slice(0, cap);
    if(!App.rateSlots.length) App.rateSlots = defaultRateSlots().slice(0, cap);
    saveRateSlots();
    syncMerchantServersWithRateSlots();
    syncTickerServersWithRateSlots();
  }
  function serverLabel(id){
    var sv = serverRateById(id);
    return (sv ? sv.name : id) + (isRetiredServer(id) ? ' (พัก)' : '');
  }
  function defaultRateSlots(){ return myServerIds().slice(0,3); }
  function defaultRateChipSlots(){ return myServerIds().slice(0,1); }
  // ราคารับ M: รับแพงขึ้นไม่จำกัด · รับถูกลงได้ไม่เกิน 50% ของราคาอ้างอิง (ผู้ใช้กำหนด 29 ก.ย. 2569)
  // ต้องตรงกับ announcements_guard (migration 20260929000600) — ข้อความแจ้งเตือนก็ต้องตรงกัน
  var RATE_MAX_DROP = 0.50;
  // รับแพงขึ้นได้ไม่เกิน 2 เท่าของราคาอ้างอิง (ผู้ใช้กำหนด 9 ต.ค. 2569 — เดิมไม่จำกัด ลงราคามั่วสูงๆ แล้วคนอื่นลงราคาปกติไม่ได้)
  // ต้องตรงกับ announcements_guard (migration 20261009000100) — ข้อความแจ้งเตือนก็ต้องตรงกัน
  var RATE_MAX_RISE = 2;
  // ลงประกาศใหม่เสียแต้มตามระยะเวลา (แก้ไขประกาศเดิมยังฟรีเหมือนเดิม — ดู postAnnounceSubmitBtn)
  // ค่า cost ต้องตรงกับที่ฟังก์ชัน post_announcement() ฝั่ง DB คำนวณเป๊ะๆ (เทียบจาก value เป็น ms)
  // ราคาชุด 27 ก.ย. 2569 (migration 20260927000800_announcement_prices_hours.sql) — 5/15/30 นาทีเลิกใช้แล้ว
  // 8 ต.ค. 2569: 12 ชม. ฟรี (migration 20261008000200_announcement_12h_free.sql) cost:0 → ปุ่มขึ้น "(ฟรี)"
  //   ลงฟรีได้ 1 ประกาศต่อเซิร์ฟเวอร์ — ฐานข้อมูลตรวจเอง ลงซ้ำ/ย้ายเซิร์ฟมาซ้อนจะถูกปฏิเสธพร้อมเหตุผลภาษาไทย
  // 9 ต.ค. 2569: ลงฟรีเฉพาะคนที่มีแพ็กเกจ (migration 20261009000100) — ไม่มีแพ็ก = ปุ่ม "(ฟรี 🔒)" กดแล้วขึ้น "คุณไม่มีแพ็กเกจ"
  var ANNOUNCE_DURATION_OPTIONS = [
    { value:3600000,  label:'1 ชม.',  cost:3 },
    { value:10800000, label:'3 ชม.',  cost:5 },
    { value:21600000, label:'6 ชม.',  cost:8 },
    { value:43200000, label:'12 ชม.', cost:0 }
  ];
  var ANNOUNCE_DEFAULT_DURATION = 3600000; // ค่าเริ่มต้นตอนลงประกาศใหม่ = 1 ชม.
  function serverRateById(id){
    for(var i=0;i<SERVER_RATES.length;i++){ if(SERVER_RATES[i].id===id) return SERVER_RATES[i]; }
    return null;
  }

  var DataKeys = function(email){
    return {
      db:'mvpwatch_db_'+email, active:'mvpwatch_active_'+email,
      lastPage:'mvpwatch_lastpage_'+email,
      expiryWarn:'mvpwatch_expirywarn_'+email, pkgWarn:'mvpwatch_pkgwarn_'+email, pkgExpiredSeen:'mvpwatch_pkgexpired_'+email, hostPlanWarn:'mvpwatch_hostplanwarn_'+email,
      rateSlots:'mvpwatch_rateslots_'+email, rateSlotsVer:'mvpwatch_rateslotsver_'+email, merchantLog:'mvpwatch_merchantlog_'+email,
      merchantServers:'mvpwatch_merchantservers_'+email, merchantItems:'mvpwatch_merchantitems_'+email,
      merchantExRate:'mvpwatch_merchantexrate_'+email,
      merchantZenyPrice:'mvpwatch_merchantzenyprice_'+email,
      historyServerPick:'mvpwatch_historyserverpick_'+email, tfPick:'mvpwatch_tfpick_'+email,
      itemWarehouseStock:'mvpwatch_itemwarehousestock_'+email, itemsServer:'mvpwatch_itemsserver_'+email,
      itemLineClaimedQty:'mvpwatch_itemlineclaimedqty_'+email,
      currentServer:'mvpwatch_currentserver_'+email,
      farmCostItems:'mvpwatch_farmcost_'+email, farmLog:'mvpwatch_farmlog_'+email, farmServer:'mvpwatch_farmserver_'+email,
      farmOcHint:'mvpwatch_farmochint_'+email, farmExRate:'mvpwatch_farmexrate_'+email, farmMapNames:'mvpwatch_farmmapnames_'+email,
      farmRareItems:'mvpwatch_farmrare_'+email,
      tickerServers:'mvpwatch_tickerservers_'+email, tickerSelectedServers:'mvpwatch_tickerselectedservers_'+email,
      lastRateUpdateTs:'mvpwatch_lastrateupdatets_'+email,
      retiredServerVisible:'mvpwatch_retiredserversvisible_'+email,
      recentNewTx:'mvpwatch_recentnewtx_'+email, recentNewGroup:'mvpwatch_recentnewgroup_'+email,
      soldNewSeen:'mvpwatch_soldnewseen_'+email
    };
  };

  // M only ever means "Zeny counted in units of 1,000,000" — the name is fixed and the
  // field that shows it is locked (readonly), so it can never end up mismatched, typo'd,
  // or accidentally entered in some other unit.
  var ZENY_LABEL = 'Zeny (หน่วย:M)';
  var App = { session:null, profile:null, isGuest:false, viewingHostId:null, viewingHostName:null, partySeat:null, partyStatus:null, hostHasTimers:null, db:[], active:{}, markers:{}, kills:[], myLifetimeShare:{zeny:0,baht:0,count:0}, partyRoster:[], departedSharerNames:{}, keys:null, historyTab:'kills', pendingItems:{}, rateSlots:[], merchantLog:[], merchantServers:[], merchantItems:{zeny:[],item:[],other:[]}, merchantExchangeRates:{}, itemWarehouseStock:{}, itemLineClaimedQty:{}, itemsServerId:null, itemsSelectedTier:null, currentServerId:null, itemRows:[], zenyRows:[], otherRows:[], merchantType:'buy', merchantCategory:'zeny', farmCostItems:{}, farmRareItems:{}, farmExchangeRates:{}, farmMapNames:{}, farmLog:[], farmServerId:null, tickerServers:[], tickerSelectedServers:[], rateAnnouncements:[], lastRateUpdateTs:null };
  var fired = { warn:{}, threeMin:{}, target:{} }; // target = targetTime ที่เตือนไปแล้ว — รอบใหม่ (เวลาเปลี่ยน) เริ่มเตือนใหม่
  var uid = function(){ return 'id'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); };

  var RATE_SLOTS_VERSION = 2; // bump to force a one-time reset to the new 1-card default
  // cloudValues (ไม่บังคับ) = ค่าที่รวมกับคลาวด์แล้ว ชื่อตาม DataKeys — มีค่าไหนใช้ค่านั้นแทน localStorage
  function loadUserData(email, cloudValues){
    var keys = DataKeys(email);
    App.keys = keys;
    // ป้าย "New" ต้องอยู่ข้ามการรีเฟรชหน้า จนกว่าจะถูกกดเปิดดูจริง — เก็บใน localStorage แยกต่อบัญชี
    recentNewTxIds = store(keys.recentNewTx, {});
    recentNewGroupIds = store(keys.recentNewGroup, {});
    soldNewSeen = store(keys.soldNewSeen, {});
    function read(name, fallback){
      if(cloudValues && Object.prototype.hasOwnProperty.call(cloudValues, name)){
        var v = cloudValues[name];
        return v==null ? fallback : JSON.parse(JSON.stringify(v));
      }
      return store(keys[name], fallback);
    }
    // App.db/App.active (รายการบอส+เวลาที่จับ) โหลดแยกจาก Supabase ใน loadUserBosses()
    App.pendingItems = {};
    if(read('rateSlotsVer', 0) !== RATE_SLOTS_VERSION){
      App.rateSlots = defaultRateChipSlots();
      persist(keys.rateSlots, App.rateSlots);
      persist(keys.rateSlotsVer, RATE_SLOTS_VERSION);
    } else {
      App.rateSlots = read('rateSlots', null) || defaultRateChipSlots();
    }
    App.merchantLog = read('merchantLog', []);
    var merchantLogNeedsIdFix = false;
    App.merchantLog.forEach(function(entry){
      if(!entry.id){ entry.id = uid(); merchantLogNeedsIdFix = true; }
      // legacy single-timestamp edit marker — carry it over as the first (detail-less) history entry
      if(entry.editedAt && !entry.editHistory){
        entry.editHistory = [{ ts: entry.editedAt, diff: null }];
        merchantLogNeedsIdFix = true;
      }
      // every line needs a stable id so the คลังไอเทม warehouse can track which lines
      // have already been dragged into a warehouse across edits/reloads
      (entry.lines||[]).forEach(function(l){
        if(!l.id){ l.id = uid(); merchantLogNeedsIdFix = true; }
      });
    });
    if(merchantLogNeedsIdFix) persist(keys.merchantLog, App.merchantLog);
    App.merchantServers = read('merchantServers', null) || myServerIds().slice();
    var storedMerchantItems = read('merchantItems', null);
    if(Array.isArray(storedMerchantItems)){
      // legacy flat list (pre category-split) — carry it over as "item" suggestions
      App.merchantItems = { zeny:[], item:storedMerchantItems, other:[] };
      persist(keys.merchantItems, App.merchantItems);
    } else {
      App.merchantItems = storedMerchantItems || { zeny:[], item:[], other:[] };
      if(!App.merchantItems.other) App.merchantItems.other = [];
    }
    App.merchantExchangeRates = read('merchantExRate', null) || {};
    // ราคา M ที่จำไว้ต่อเซิร์ฟ แยกซื้อ/ขาย: { serverId: { buy:'450', sell:'480' } }
    App.merchantZenyPrices = read('merchantZenyPrice', null) || {};
    restoreServerPick(keys);
    restoreTfPick(keys);
    App.itemWarehouseStock = read('itemWarehouseStock', null) || {};
    // Tracks, per server+purchase-line, how much has EVER been dropped into a
    // warehouse tier (increases on drop, decreases only on explicit "undo → back to
    // pending"). This is deliberately separate from live stock qty so that a later
    // SALE deduction — which reduces a record's qty in place — never makes the
    // pending list think the purchase was never warehoused. `null` (key never saved)
    // means a pre-upgrade install: bootstrap it once from whatever is currently
    // sitting in the warehouse so existing users' pending lists don't jump.
    var claimedQtyLoaded = read('itemLineClaimedQty', null);
    if(claimedQtyLoaded == null){
      claimedQtyLoaded = {};
      Object.keys(App.itemWarehouseStock).forEach(function(serverId){
        var w = App.itemWarehouseStock[serverId] || {};
        ITEM_WAREHOUSE_TIERS.forEach(function(tier){
          (w[tier]||[]).forEach(function(it){
            if(!it.lineId) return;
            if(!claimedQtyLoaded[serverId]) claimedQtyLoaded[serverId] = {};
            claimedQtyLoaded[serverId][it.lineId] = (claimedQtyLoaded[serverId][it.lineId]||0) + (parseFloat(it.qty)||0);
          });
        });
      });
      persist(keys.itemLineClaimedQty, claimedQtyLoaded);
    }
    App.itemLineClaimedQty = claimedQtyLoaded;
    App.itemsServerId = read('itemsServer', null);
    App.currentServerId = read('currentServer', null);
    if(App.merchantServers.indexOf(App.currentServerId)===-1) App.currentServerId = App.merchantServers[0] || null;
    App.farmCostItems = read('farmCostItems', {});
    // ไอเทมหายากที่จำไว้ต่อเซิร์ฟ { serverId: [แถว] } — ค่าแปลก/เสีย = เริ่มว่าง (ฟอร์มสร้างแถวว่างให้เอง)
    var rareLoaded = read('farmRareItems', null);
    App.farmRareItems = rareLoaded && typeof rareLoaded === 'object' && !Array.isArray(rareLoaded) ? rareLoaded : {};
    App.farmExchangeRates = read('farmExRate', null) || {};
    App.farmMapNames = read('farmMapNames', null) || {};
    App.farmLog = read('farmLog', []);
    var farmLogNeedsIdFix = false;
    App.farmLog.forEach(function(entry){ if(entry && !entry.id){ entry.id = uid(); farmLogNeedsIdFix = true; } });
    if(farmLogNeedsIdFix) persist(keys.farmLog, App.farmLog);
    App.farmServerId = read('farmServer', null) || (SERVER_RATES[0] && SERVER_RATES[0].id) || null;
    App.tickerServers = read('tickerServers', null) || defaultRateSlots();
    App.tickerSelectedServers = read('tickerSelectedServers', null) || App.tickerServers.slice();
    App.tickerSelectedServers = App.tickerSelectedServers.filter(function(id){ return App.tickerServers.indexOf(id)!==-1; });
    App.lastRateUpdateTs = read('lastRateUpdateTs', null);
    // ประกาศ "รับ M" ไม่ได้อยู่ใน localStorage แล้ว — ย้ายไปเก็บใน Supabase ตาราง announcements
    // (กระดานร่วม ทุกคนเห็นประกาศของกันและกัน) เริ่มจากว่างไว้ก่อน แล้ว loadAnnouncements() เติมให้
    App.rateAnnouncements = [];
  }
  // ---------- ซิงก์ข้อมูลขึ้นคลาวด์ (Supabase) ----------
  // เดิม ประวัติซื้อ-ขาย / ยอดนักฟาร์ม / คลังไอเทม / การตั้งค่า อยู่ใน localStorage อย่างเดียว → เปิดคนละเครื่อง
  // ไม่เห็น ล้างเบราว์เซอร์แล้วหายถาวร ตอนนี้คลาวด์เป็นตัวจริง ส่วน localStorage เหลือเป็นแคชในเครื่อง
  //   ประวัติ (ยาวขึ้นเรื่อยๆ) → ตาราง merchant_entries / farm_entries แถวละรายการ ส่งเฉพาะที่เปลี่ยน
  //   คลัง + การตั้งค่า (ก้อนเล็ก) → ตาราง user_app_data แถวละหัวข้อ
  // ทุกการเปลี่ยนแปลงลงคิวรอส่ง (outbox ใน localStorage เก็บแค่ id/ชื่อหัวข้อ) ก่อนยิงขึ้นคลาวด์ —
  // เน็ตหลุด/ปิดแท็บกลางคัน ของยังอยู่ในเครื่อง รอบหน้าส่งต่อเอง
  // ข้อควรรู้: คลัง/การตั้งค่าเป็นแบบ "บันทึกทีหลังชนะ" ถ้าสองเครื่องแก้หัวข้อเดียวกันในเวลาใกล้กันมาก
  // เลยคอยเช็คของใหม่บนคลาวด์ทุกนาที + ทุกครั้งที่กลับมาที่แท็บ ให้ช่วงที่ข้อมูลค้างสั้นที่สุด
  var CLOUD_ENTRY_SETS = {
    merchant: { table:'merchant_entries', name:'merchantLog', stateKey:'m', get:function(){ return App.merchantLog; }, plan:function(){ return hasTradePlan(); } },
    farm:     { table:'farm_entries',     name:'farmLog',     stateKey:'f', get:function(){ return App.farmLog; },     plan:function(){ return hasFarmPlan(); } }
  };
  // ชื่อหัวข้อ = ชื่อใน DataKeys (ใช้เป็นทั้ง key บนคลาวด์และ key แคชใน localStorage)
  var CLOUD_KV = {
    rateSlots:             function(){ return App.rateSlots; },
    rateSlotsVer:          function(){ return RATE_SLOTS_VERSION; },
    merchantServers:       function(){ return App.merchantServers; },
    merchantItems:         function(){ return App.merchantItems; },
    merchantExRate:        function(){ return App.merchantExchangeRates; },
    merchantZenyPrice:     function(){ return App.merchantZenyPrices; },
    itemWarehouseStock:    function(){ return App.itemWarehouseStock; },
    itemLineClaimedQty:    function(){ return App.itemLineClaimedQty; },
    itemsServer:           function(){ return App.itemsServerId; },
    currentServer:         function(){ return App.currentServerId; },
    // สามตัวนี้: ระหว่างแก้รายการฟาร์ม ใช้ชุดปัจจุบัน (ตัวสำรอง) แทนค่าในฟอร์ม — ดู farmEditSavedMap
    farmCostItems:         function(){ return farmEditSavedMap(App.farmCostItems, 'rows'); },
    // ระหว่างแก้รายการเก่า ฟอร์มไอเทมหายากเป็นของรายการนั้น แต่ไม่ได้เขียนลง App.farmRareItems (saveFarmRareItems ข้ามไป) — ส่งค่าตรงได้เลย
    farmRareItems:         function(){ return App.farmRareItems; },
    farmServer:            function(){ return App.farmServerId; },
    farmExRate:            function(){ return farmEditSavedMap(App.farmExchangeRates, 'exchangeRate'); },
    farmMapNames:          function(){ return farmEditSavedMap(App.farmMapNames, 'mapName'); },
    tickerServers:         function(){ return App.tickerServers; },
    tickerSelectedServers: function(){ return App.tickerSelectedServers; }
  };
  // ย้ายข้อมูลครั้งแรกของเครื่องนี้ แต่คลาวด์มีของอยู่แล้ว (เคยย้ายจากอีกเครื่อง): หัวข้อเหล่านี้รวมของสองฝั่ง
  // ไม่ให้ของในคลัง/ชื่อไอเทมที่จำไว้ของเครื่องนี้หาย — หัวข้ออื่น (เรท เซิร์ฟที่เลือก ฯลฯ) ใช้ของบนคลาวด์
  var CLOUD_KV_MERGE_FIRST_SYNC = {
    merchantItems: function(cloud, local){
      var out = { zeny:[], item:[], other:[] };
      ['zeny','item','other'].forEach(function(cat){
        ((cloud && cloud[cat]) || []).concat((local && local[cat]) || []).forEach(function(n){
          if(out[cat].indexOf(n)===-1) out[cat].push(n);
        });
      });
      return out;
    },
    itemWarehouseStock: function(cloud, local){
      var out = cloudClone(cloud || {});
      Object.keys(local || {}).forEach(function(serverId){
        if(!out[serverId]) out[serverId] = {};
        Object.keys(local[serverId] || {}).forEach(function(tier){
          var arr = out[serverId][tier] = out[serverId][tier] || [];
          var have = {};
          arr.forEach(function(it){ if(it && it.id) have[it.id] = true; });
          (local[serverId][tier] || []).forEach(function(it){ if(it && !have[it.id]) arr.push(it); });
        });
      });
      return out;
    },
    itemLineClaimedQty: function(cloud, local){
      var out = cloudClone(cloud || {});
      Object.keys(local || {}).forEach(function(serverId){
        if(!out[serverId]) out[serverId] = {};
        Object.keys(local[serverId] || {}).forEach(function(lineId){
          out[serverId][lineId] = Math.max(out[serverId][lineId] || 0, local[serverId][lineId] || 0);
        });
      });
      return out;
    }
  };
  var cloudSync = {
    userId:null, email:null,
    ready:false,       // โหลด+รวมข้อมูลจากคลาวด์สำเร็จแล้วในรอบล็อกอินนี้ (ก่อนหน้านั้นเก็บคิวไว้เฉยๆ ยังไม่ส่ง)
    outbox:null,       // { merchant:{up:{id:1},del:{id:1}}, farm:{...}, kv:{name:1} }
    snap:{}, kvSnap:{},// JSON ตอนบันทึกครั้งล่าสุด — ไว้หาว่าอะไรเปลี่ยน
    knownState:null,   // ผลของ my_app_data_state() ล่าสุดที่รู้ ไว้เช็คว่ามีเครื่องอื่นแก้อะไรไหม
    chain:Promise.resolve(), flushTimer:null, retryDelay:0, failNotified:false, lastCheck:0
  };

  function cloudClone(v){ return v===undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function cloudOutboxKey(){ return 'mvpwatch_cloudoutbox_'+cloudSync.email; }
  function cloudSyncedKey(){ return 'mvpwatch_cloudsynced_'+cloudSync.email; }
  function cloudReadOutbox(){
    var saved = store(cloudOutboxKey(), null) || {};
    var out = { kv: saved.kv || {} };
    Object.keys(CLOUD_ENTRY_SETS).forEach(function(set){
      // rej = รายการที่ฐานข้อมูลปฏิเสธถาวร (เช่นเกินลิมิตบัญชีฟรีของวันนั้น) — เก็บไว้ในเครื่อง ไม่ส่งซ้ำ
      // { id: { m: ข้อความจากฐานข้อมูล, n: แจ้งผู้ใช้แล้วหรือยัง } } · ส่งใหม่เองเมื่อมีแพ็กที่ปลดลิมิต
      out[set] = { up: (saved[set] && saved[set].up) || {}, del: (saved[set] && saved[set].del) || {}, rej: (saved[set] && saved[set].rej) || {} };
    });
    return out;
  }
  function cloudSaveOutbox(){ if(cloudSync.userId && cloudSync.outbox) persist(cloudOutboxKey(), cloudSync.outbox); }
  function cloudHasFlushableWork(){
    var ob = cloudSync.outbox;
    if(!ob) return false;
    if(Object.keys(ob.kv).length) return true;
    if(isExpiredAccount()) return false; // บัญชีหมดอายุเขียนประวัติไม่ได้ — คิวค้างไว้จนต่ออายุ
    return Object.keys(CLOUD_ENTRY_SETS).some(function(set){
      return Object.keys(ob[set].up).length || Object.keys(ob[set].del).length ||
        // เพิ่งมีแพ็กที่ปลดลิมิต → รายการที่เคยถูกปฏิเสธส่งขึ้นได้แล้ว
        (Object.keys(ob[set].rej).length && CLOUD_ENTRY_SETS[set].plan());
    });
  }
  function cloudJsonIndex(arr){
    var idx = {};
    (arr || []).forEach(function(e){ if(e && e.id) idx[e.id] = JSON.stringify(e); });
    return idx;
  }
  function cloudResetSnapshots(){
    cloudSync.snap = {};
    Object.keys(CLOUD_ENTRY_SETS).forEach(function(set){ cloudSync.snap[set] = cloudJsonIndex(CLOUD_ENTRY_SETS[set].get()); });
    cloudSync.kvSnap = {};
    Object.keys(CLOUD_KV).forEach(function(name){ cloudSync.kvSnap[name] = JSON.stringify(CLOUD_KV[name]()); });
  }
  function cloudFingerprint(){
    var parts = [];
    Object.keys(CLOUD_ENTRY_SETS).forEach(function(set){ parts.push(JSON.stringify(CLOUD_ENTRY_SETS[set].get())); });
    Object.keys(CLOUD_KV).forEach(function(name){ parts.push(JSON.stringify(CLOUD_KV[name]())); });
    return parts.join('|#|');
  }

  // เรียกจาก saveMerchantLog / saveFarmLog: หาว่ารายการไหนเพิ่ม/แก้/ถูกลบ แล้วลงคิว
  function cloudQueueEntries(set){
    if(!cloudSync.userId || !cloudSync.outbox) return;
    var snap = cloudSync.snap[set] || {}, next = {}, ob = cloudSync.outbox[set];
    (CLOUD_ENTRY_SETS[set].get() || []).forEach(function(e){
      if(!e || !e.id) return;
      var json = JSON.stringify(e);
      next[e.id] = json;
      if(snap[e.id] !== json && !ob.rej[e.id]){ ob.up[e.id] = true; delete ob.del[e.id]; }
    });
    Object.keys(snap).forEach(function(id){
      if(!Object.prototype.hasOwnProperty.call(next, id)){ ob.del[id] = true; delete ob.up[id]; delete ob.rej[id]; }
    });
    cloudSync.snap[set] = next;
    cloudSaveOutbox();
    cloudScheduleFlush();
  }
  // เรียกจาก save* ของคลัง/การตั้งค่า
  function cloudQueueKV(name){
    if(!cloudSync.userId || !cloudSync.outbox || !CLOUD_KV[name]) return;
    var json = JSON.stringify(CLOUD_KV[name]());
    if(cloudSync.kvSnap[name] === json) return;
    cloudSync.kvSnap[name] = json;
    cloudSync.outbox.kv[name] = true;
    cloudSaveOutbox();
    cloudScheduleFlush();
  }

  // งานซิงก์ทำทีละอย่างตามคิว (ส่ง/ดึง ไม่ทับกัน) และทิ้งงานของบัญชีที่ล็อกเอาต์ไปแล้ว
  function cloudRun(fn){
    var userAtStart = cloudSync.userId;
    var run = cloudSync.chain.then(function(){
      if(!cloudSync.userId || cloudSync.userId !== userAtStart) return;
      return fn();
    });
    cloudSync.chain = run.catch(function(){});
    return run;
  }
  function cloudScheduleFlush(delay){
    if(!cloudSync.userId) return;
    clearTimeout(cloudSync.flushTimer);
    cloudSync.flushTimer = setTimeout(function(){
      cloudRun(cloudFlush).catch(function(err){ console.warn('cloudFlush', err); });
    }, delay==null ? 700 : delay);
  }
  function cloudChunks(arr, size){
    var out = [];
    for(var i=0;i<arr.length;i+=size) out.push(arr.slice(i, i+size));
    return out;
  }
  function cloudIndexById(arr){
    var idx = {};
    (arr || []).forEach(function(e){ if(e && e.id) idx[e.id] = e; });
    return idx;
  }

  // ฐานข้อมูลปฏิเสธ "ตัวรายการ" (ไม่ใช่เน็ต/เซิร์ฟเวอร์ล่ม): trigger raise (P0001 เช่นเกินลิมิตรายวัน /
  // เวลาไม่ถูกต้อง), check constraint (23514 เช่นใหญ่เกิน 100KB), ข้อมูลผิดรูปแบบ (22xxx) — ส่งซ้ำก็ไม่ผ่าน
  function cloudIsRowRejection(err){
    var c = err && err.code;
    return c === 'P0001' || c === '23514' || (typeof c === 'string' && c.indexOf('22') === 0);
  }
  // ส่งทีละชุด (สูงสุด 200) ถ้าชุดไหนโดนปฏิเสธ ทั้งชุดจะไม่ถูกบันทึก → แยกส่งทีละรายการ
  // รายการปกติขึ้นคลาวด์ตามปกติ ตัวที่ถูกปฏิเสธจริงย้ายไปกอง rej (ไม่ส่งซ้ำ) แล้วแจ้งผู้ใช้
  function cloudUpsertChunk(set, part, sent){
    var cfg = CLOUD_ENTRY_SETS[set], ob = cloudSync.outbox;
    function settle(done){
      var now = cloudIndexById(cfg.get());
      done.forEach(function(r){
        // ระหว่างรอส่งถูกแก้ซ้ำ (JSON ไม่ตรงกับที่ส่งไป) → คงไว้ในคิว รอบหน้าส่งตัวล่าสุด
        if(!now[r.id] || JSON.stringify(now[r.id]) === sent[r.id]) delete ob[set].up[r.id];
      });
    }
    return supa.from(cfg.table).upsert(part, { onConflict:'user_id,id' }).then(function(res){
      if(!res.error){ settle(part); return; }
      if(!cloudIsRowRejection(res.error)) throw res.error;
      return part.reduce(function(chain, r){
        return chain.then(function(){
          return supa.from(cfg.table).upsert([r], { onConflict:'user_id,id' }).then(function(one){
            if(!one.error){ settle([r]); return; }
            if(!cloudIsRowRejection(one.error)) throw one.error;
            delete ob[set].up[r.id];
            ob[set].rej[r.id] = { m: String(one.error.message || '').slice(0, 200), n: false };
          });
        });
      }, Promise.resolve());
    });
  }
  // แจ้งรายการที่เพิ่งถูกปฏิเสธ (ครั้งเดียวต่อรายการ) — รายการยังอยู่ในเครื่องนี้ ไม่หาย
  function cloudNotifyRejected(){
    var ob = cloudSync.outbox, items = [];
    if(!ob || !App.session) return;
    Object.keys(CLOUD_ENTRY_SETS).forEach(function(set){
      var current = cloudIndexById(CLOUD_ENTRY_SETS[set].get());
      Object.keys(ob[set].rej).forEach(function(id){
        var r = ob[set].rej[id], e = current[id];
        if(!e || r.n) return;
        r.n = true;
        var what = set === 'merchant'
          ? 'ซื้อ–ขาย: ' + ((e.lines || []).map(function(l){ return l.name; }).filter(Boolean).join(', ') || '-')
          : 'ยอดฟาร์ม' + (e.mapName ? ': ' + e.mapName : '');
        items.push('<li>' + escapeHtml(what) + ' (' + fmtDateTime(e.ts) + ')<br><small>' + escapeHtml(r.m) + '</small></li>');
      });
    });
    if(!items.length) return;
    cloudSaveOutbox();
    showFreeLimitPopup('<b>มี ' + items.length + ' รายการที่บันทึกขึ้นคลาวด์ไม่ได้</b>' +
      '<ul class="confirm-detail cloud-rejected-list">' + items.slice(0, 5).join('') + (items.length > 5 ? '<li>และอีก ' + (items.length - 5) + ' รายการ</li>' : '') + '</ul>' +
      '<span class="confirm-detail">รายการเหล่านี้ยังอยู่ในเครื่องนี้ แต่จะไม่เห็นในเครื่องอื่น · สมัครแพ็กเกจแล้วระบบจะส่งขึ้นให้อัตโนมัติ · หรือลบรายการนั้นในประวัติได้ตามปกติ</span>', true);
  }

  function cloudFlush(){
    if(!cloudSync.ready || !App.session) return; // ยังไม่ได้รวมข้อมูลกับคลาวด์ — คิวรอไว้ก่อน
    // ไม่มีอะไรต้องส่ง → แค่เก็บกวาดคิว ไม่ต้องถามสถานะคลาวด์
    if(!cloudHasFlushableWork()) return cloudFlushSend(null, null);
    // อ่านสถานะคลาวด์ "ก่อน" ส่ง: ตรงกับที่รู้ล่าสุด = ไม่มีเครื่องอื่นแก้อะไรระหว่างนั้น → หลังส่งจำสถานะใหม่ได้เลย
    // ไม่ตรง = มีเครื่องอื่นเพิ่งแก้ → หลังส่งต้องดึงของเครื่องนั้นมาด้วย (เดิมจำสถานะหลังส่งทับไปเลย ของเครื่องอื่นไม่เคยถูกดึง
    // แล้วคลัง/การตั้งค่าเก่าในเครื่องนี้ส่งทับของใหม่บนคลาวด์ตอนแก้ครั้งถัดไป)
    var knownBefore = cloudSync.knownState, userAtStart = cloudSync.userId;
    return cloudFetchState().then(null, function(){ return null; }).then(function(preState){
      if(!cloudSync.ready || cloudSync.userId !== userAtStart || !App.session) return;
      return cloudFlushSend(preState, knownBefore);
    });
  }
  function cloudFlushSend(preState, knownBefore){
    var userId = cloudSync.userId, ob = cloudSync.outbox, jobs = [];
    var entriesAllowed = !isExpiredAccount();
    var delJobs = [], upTasks = [];
    Object.keys(CLOUD_ENTRY_SETS).forEach(function(set){
      if(!entriesAllowed) return;
      var cfg = CLOUD_ENTRY_SETS[set];
      var current = cloudIndexById(cfg.get());
      // รายการที่เคยถูกปฏิเสธ: ถูกลบในเครื่องแล้ว → ลืมไป · มีแพ็กที่ปลดลิมิตแล้ว → ส่งใหม่
      var unlocked = cfg.plan();
      Object.keys(ob[set].rej).forEach(function(id){
        if(!current[id]) delete ob[set].rej[id];
        else if(unlocked){ delete ob[set].rej[id]; ob[set].up[id] = true; }
      });
      var rows = [], sent = {};
      Object.keys(ob[set].up).forEach(function(id){
        var e = current[id];
        if(!e){ delete ob[set].up[id]; ob[set].del[id] = true; return; }
        sent[id] = JSON.stringify(e);
        rows.push({ user_id:userId, id:id, ts:Math.round(Number(e.ts)||0), server_id:e.serverId || null, data:e });
      });
      // เรียงตามเวลา — ถ้าเกินลิมิตรายวัน รายการที่บันทึกก่อนได้ที่ก่อน (ตรงกับที่ผู้ใช้เห็นตอนบันทึก)
      rows.sort(function(a, b){ return a.ts - b.ts; });
      cloudChunks(rows, 200).forEach(function(part){
        upTasks.push(function(){ return cloudUpsertChunk(set, part, sent); });
      });
      cloudChunks(Object.keys(ob[set].del), 200).forEach(function(ids){
        delJobs.push(supa.from(cfg.table).delete().eq('user_id', userId).in('id', ids).then(function(res){
          if(res.error) throw res.error;
          ids.forEach(function(id){ if(!ob[set].up[id]) delete ob[set].del[id]; });
        }));
      });
    });
    // ลบก่อน แล้วค่อยเพิ่ม — ถ้าส่งพร้อมกัน รายการใหม่อาจถึงฐานข้อมูลก่อนตัวที่ถูกลบ
    // แล้วโดนนับว่าเกินลิมิตรายวันของบัญชีฟรี ทั้งที่ในเครื่องลบไปแล้ว
    if(delJobs.length || upTasks.length){
      jobs.push(Promise.all(delJobs.map(function(p){
        return p.then(function(){ return null; }, function(err){ return err || new Error('sync failed'); });
      })).then(function(delErrors){
        var delFailed = delErrors.filter(function(x){ return x; })[0];
        if(delFailed) throw delFailed;
        return Promise.all(upTasks.map(function(task){
          return task().then(function(){ return null; }, function(err){ return err || new Error('sync failed'); });
        })).then(function(upErrors){
          var upFailed = upErrors.filter(function(x){ return x; })[0];
          if(upFailed) throw upFailed;
        });
      }));
    }
    var kvNames = Object.keys(ob.kv).filter(function(name){
      if(CLOUD_KV[name]) return true;
      delete ob.kv[name];
      return false;
    });
    if(kvNames.length){
      var sentKv = {};
      var kvRows = kvNames.map(function(name){
        var v = CLOUD_KV[name]();
        sentKv[name] = JSON.stringify(v);
        return { user_id:userId, key:name, value: v===undefined ? null : v };
      });
      jobs.push(supa.from('user_app_data').upsert(kvRows, { onConflict:'user_id,key' }).then(function(res){
        if(res.error) throw res.error;
        kvNames.forEach(function(name){ if(JSON.stringify(CLOUD_KV[name]()) === sentKv[name]) delete ob.kv[name]; });
      }));
    }
    if(!jobs.length){ cloudSaveOutbox(); return; }
    return Promise.all(jobs.map(function(p){
      return p.then(function(){ return null; }, function(err){ return err || new Error('sync failed'); });
    })).then(function(errors){
      if(cloudSync.userId !== userId) return;
      cloudSaveOutbox();
      cloudNotifyRejected();
      var failed = errors.filter(function(x){ return x; });
      if(failed.length){ cloudOnFlushError(failed[0]); return; }
      cloudOnFlushOk();
      if(cloudHasFlushableWork()) cloudScheduleFlush(0);
      // จำสถานะล่าสุดหลังเราส่งเอง จะได้ไม่นับว่าเป็น "ของใหม่จากเครื่องอื่น" — เฉพาะตอนก่อนส่งไม่มีเครื่องอื่นแก้แทรก
      // มีเครื่องอื่นแก้แทรก → ดึงของใหม่มารวม (ของที่ยังค้างในคิวใช้ของในเครื่องเหมือนเดิม) · ห้าม return ตัวดึง
      // เพราะ cloudRefresh ต่อคิวหลัง cloudFlush ที่กำลังทำอยู่นี้ จะรอกันเองไม่จบ
      return cloudFetchState().then(function(state){
        if(cloudSync.userId !== userId) return;
        if(preState !== null && preState === knownBefore) cloudSync.knownState = state;
        else {
          cloudSync.lastCheck = 0;
          setTimeout(function(){ cloudRefresh({}).catch(function(e){ console.warn('cloud refresh after flush', e); }); }, 0);
        }
      }, function(){});
    });
  }
  function cloudOnFlushError(err){
    console.warn('cloud sync failed', err);
    Track.error('sync', err);
    cloudSync.retryDelay = Math.min(60000, cloudSync.retryDelay ? cloudSync.retryDelay*2 : 5000);
    cloudScheduleFlush(cloudSync.retryDelay);
    if(!cloudSync.failNotified){
      cloudSync.failNotified = true;
      toast('ยังบันทึกขึ้นคลาวด์ไม่ได้ — ข้อมูลยังอยู่ในเครื่องนี้ ระบบจะลองส่งใหม่เอง');
    }
  }
  function cloudOnFlushOk(){
    cloudSync.retryDelay = 0;
    if(cloudSync.failNotified){
      cloudSync.failNotified = false;
      toast('ส่งข้อมูลที่ค้างขึ้นคลาวด์เรียบร้อยแล้ว');
    }
  }

  function cloudFetchState(){
    return supa.rpc('my_app_data_state').then(function(res){
      if(res.error) throw res.error;
      return JSON.stringify(res.data);
    });
  }
  // ---- ดึงข้อมูลจากคลาวด์แบบ "เฉพาะที่เปลี่ยน" ----
  // เครื่องจำ cursor = เวลาแก้ล่าสุดบนคลาวด์ ณ รอบที่รวมข้อมูลลงเครื่องครั้งล่าสุด (เก็บคู่กับแคชใน localStorage)
  // รอบถัดไปขอแค่แถวที่ updated_at ใหม่กว่านั้น ส่วนแถวเก่าใช้ของในเครื่อง แล้วเทียบ "จำนวนแถว" กับคลาวด์:
  // ไม่ตรง (มีคนลบ/มีแถวตกหล่น) หรือมีคิวค้าง → ขอรายชื่อ id ทั้งหมด (เล็กมาก) มาเทียบ ลบของที่หายไป + ดึงแถวที่ขาด
  // ครั้งแรกของเครื่อง / ไม่มี cursor / แคชในเครื่องเคยเขียนไม่ลง → ดึงทั้งหมดเหมือนเดิม
  var CLOUD_EPOCH = '1970-01-01T00:00:00Z';
  var CLOUD_CURSOR_OVERLAP_MS = 120000; // ขอย้อนเผื่อ 2 นาที กันแถวที่บันทึกเสร็จช้ากว่าเวลาที่ประทับไว้
  function cloudMetaKey(){ return 'mvpwatch_cloudmeta_'+cloudSync.email; }
  function cloudReadCursor(){
    var meta = store(cloudMetaKey(), null);
    return (meta && meta.cursor) || {};
  }
  function cloudWriteCursor(stateObj){
    // แคชในเครื่องเคยเขียนไม่ลง (พื้นที่เบราว์เซอร์เต็ม) → ห้ามเชื่อแคช ลบ cursor ให้รอบหน้าดึงทั้งหมด
    if(cachePersistFailed){
      try{ localStorage.removeItem(cloudMetaKey()); }catch(e){}
      return;
    }
    stateObj = stateObj || {};
    function maxOf(k){ return (stateObj[k] && stateObj[k][1]) || CLOUD_EPOCH; }
    persist(cloudMetaKey(), { cursor: { merchant: maxOf('m'), farm: maxOf('f'), kv: maxOf('k') } });
  }
  function cloudSince(cursor){
    var t = Date.parse(cursor);
    return new Date((isNaN(t) ? 0 : t) - CLOUD_CURSOR_OVERLAP_MS).toISOString();
  }
  // PostgREST คืนทีละไม่เกิน 1000 แถว — ไล่ขอทีละหน้า (buildQuery ต้องสร้าง query ใหม่ทุกหน้า)
  function cloudPaged(buildQuery){
    var all = [];
    function page(from){
      return buildQuery().range(from, from+999).then(function(res){
        if(res.error) throw res.error;
        var rows = res.data || [];
        all = all.concat(rows);
        return rows.length===1000 ? page(from+1000) : all;
      });
    }
    return page(0);
  }
  function cloudFetchEntries(table){
    var userId = cloudSync.userId;
    return cloudPaged(function(){
      return supa.from(table).select('id, data').eq('user_id', userId)
        .order('ts', { ascending:true }).order('id', { ascending:true });
    });
  }
  function cloudFetchEntriesSince(table, cursor){
    var userId = cloudSync.userId;
    return cloudPaged(function(){
      return supa.from(table).select('id, data').eq('user_id', userId).gte('updated_at', cloudSince(cursor))
        .order('updated_at', { ascending:true }).order('id', { ascending:true });
    });
  }
  function cloudFetchIds(table){
    var userId = cloudSync.userId;
    return cloudPaged(function(){
      return supa.from(table).select('id').eq('user_id', userId).order('id', { ascending:true });
    }).then(function(rows){ return rows.map(function(r){ return r.id; }); });
  }
  function cloudFetchByIds(table, ids){
    var userId = cloudSync.userId;
    return Promise.all(cloudChunks(ids, 100).map(function(part){
      return supa.from(table).select('id, data').eq('user_id', userId).in('id', part).then(function(res){
        if(res.error) throw res.error;
        return res.data || [];
      });
    })).then(function(parts){ return [].concat.apply([], parts); });
  }
  function cloudRowsFromMap(map){
    return Object.keys(map).map(function(id){ return { id:id, data:map[id] }; });
  }
  // คืนค่า "ข้อมูลบนคลาวด์ทั้งหมด" ในรูปแบบเดียวกับการดึงเต็ม (แถวที่ไม่เปลี่ยนใช้ของในเครื่องแทน)
  // cloudApply จึงรวมข้อมูลด้วยกฎเดิมได้โดยไม่ต้องรู้ว่าดึงมาแบบไหน
  function cloudFetchAll(){
    var userId = cloudSync.userId;
    var firstSync = !store(cloudSyncedKey(), false);
    var cursor = cloudReadCursor();
    // อ่านสถานะก่อนตัวข้อมูล: ถ้ามีเครื่องอื่นเขียนแทรกระหว่างดึง รอบเช็คถัดไปจะเห็นว่าเปลี่ยนแล้วดึงใหม่
    return cloudFetchState().then(function(stateJson){
      var state = {};
      try{ state = JSON.parse(stateJson) || {}; }catch(e){}
      var setJobs = Object.keys(CLOUD_ENTRY_SETS).map(function(set){
        var cfg = CLOUD_ENTRY_SETS[set];
        if(firstSync || !cursor[set]) return cloudFetchEntries(cfg.table);
        var serverCount = state[cfg.stateKey] ? (Number(state[cfg.stateKey][0]) || 0) : 0;
        return cloudFetchEntriesSince(cfg.table, cursor[set]).then(function(changed){
          var ob = cloudSync.outbox[set];
          var map = cloudIndexById(cfg.get());
          changed.forEach(function(r){ if(r && r.id && r.data) map[r.id] = r.data; });
          var pending = Object.keys(ob.up).length + Object.keys(ob.del).length;
          var localOnly = Object.keys(ob.rej).filter(function(id){ return map[id]; }).length;
          if(!pending && Object.keys(map).length - localOnly === serverCount) return cloudRowsFromMap(map);
          return cloudFetchIds(cfg.table).then(function(ids){
            var onServer = {};
            ids.forEach(function(id){ onServer[id] = true; });
            Object.keys(map).forEach(function(id){ if(!onServer[id] && !ob.up[id] && !ob.rej[id]) delete map[id]; });
            var missing = ids.filter(function(id){ return !map[id] && !ob.del[id]; });
            return cloudFetchByIds(cfg.table, missing).then(function(rows){
              rows.forEach(function(r){ if(r && r.id && r.data) map[r.id] = r.data; });
              return cloudRowsFromMap(map);
            });
          });
        });
      });
      var kvNames = Object.keys(CLOUD_KV);
      var kvCount = state.k ? (Number(state.k[0]) || 0) : 0;
      var kvJob;
      if(firstSync || !cursor.kv || kvCount < kvNames.length){
        kvJob = supa.from('user_app_data').select('key, value').eq('user_id', userId).then(function(res){
          if(res.error) throw res.error;
          return res.data || [];
        });
      } else {
        kvJob = supa.from('user_app_data').select('key, value').eq('user_id', userId).gte('updated_at', cloudSince(cursor.kv)).then(function(res){
          if(res.error) throw res.error;
          var changed = {};
          (res.data || []).forEach(function(r){ if(r && r.key) changed[r.key] = r; });
          // หัวข้อที่ไม่ได้เปลี่ยน = ค่าในเครื่องตอนนี้ตรงกับคลาวด์อยู่แล้ว
          return kvNames.map(function(name){ return changed[name] || { key:name, value: cloudClone(CLOUD_KV[name]()) }; });
        });
      }
      return Promise.all(setJobs.concat([kvJob])).then(function(r){
        return { state:stateJson, stateObj:state, merchant:r[0], farm:r[1], kv:r[2] };
      });
    });
  }

  // รวมข้อมูลคลาวด์กับของในเครื่อง: คลาวด์เป็นหลัก ยกเว้นของที่ยังค้างในคิวรอส่ง (ใช้ของในเครื่อง)
  // และถ้าเป็นการย้ายครั้งแรกของเครื่องนี้ รายการที่มีแต่ในเครื่องจะถูกเพิ่มขึ้นคลาวด์ด้วย
  function cloudApply(cloud){
    var ob = cloudSync.outbox;
    var firstSync = !store(cloudSyncedKey(), false);
    var values = {}, cloudJson = {}, migrated = 0;
    Object.keys(CLOUD_ENTRY_SETS).forEach(function(set){
      var cfg = CLOUD_ENTRY_SETS[set];
      var byId = {};
      cloudJson[set] = {};
      (cloud[set] || []).forEach(function(r){
        if(!r || !r.id || !r.data || typeof r.data!=='object') return;
        r.data.id = r.id;
        byId[r.id] = r.data;
        cloudJson[set][r.id] = JSON.stringify(r.data);
      });
      var local = cloudIndexById(cfg.get());
      if(firstSync){
        Object.keys(local).forEach(function(id){
          if(!byId[id]){ byId[id] = local[id]; ob[set].up[id] = true; migrated++; }
        });
      }
      Object.keys(ob[set].up).forEach(function(id){
        if(local[id]) byId[id] = local[id];
        else delete ob[set].up[id];
      });
      // รายการที่ฐานข้อมูลไม่รับ มีแค่ในเครื่องนี้ — ห้ามถูกลบเพราะ "ไม่มีบนคลาวด์"
      Object.keys(ob[set].rej).forEach(function(id){
        if(local[id]) byId[id] = local[id];
        else delete ob[set].rej[id];
      });
      Object.keys(ob[set].del).forEach(function(id){ delete byId[id]; });
      values[cfg.name] = Object.keys(byId).map(function(id){ return byId[id]; })
        .sort(function(a, b){ return (Number(a.ts)||0) - (Number(b.ts)||0); });
    });
    var cloudKv = {};
    (cloud.kv || []).forEach(function(r){ if(r && r.key) cloudKv[r.key] = r.value; });
    Object.keys(CLOUD_KV).forEach(function(name){
      var inCloud = Object.prototype.hasOwnProperty.call(cloudKv, name);
      if(ob.kv[name] || !inCloud){
        values[name] = cloudClone(CLOUD_KV[name]());
        ob.kv[name] = true;
      } else if(firstSync && CLOUD_KV_MERGE_FIRST_SYNC[name]){
        values[name] = CLOUD_KV_MERGE_FIRST_SYNC[name](cloudKv[name], cloudClone(CLOUD_KV[name]()));
        if(JSON.stringify(values[name]) !== JSON.stringify(cloudKv[name])) ob.kv[name] = true;
      } else {
        values[name] = cloudKv[name];
      }
    });

    // โหลดผ่าน loadUserData ตัวเดิม เพื่อใช้กฎแปลงข้อมูลเก่า/ค่าเริ่มต้นชุดเดียวกันทั้งหมด
    var keepAnnouncements = App.rateAnnouncements, keepPendingItems = App.pendingItems;
    var keepFarmEdit = farmEditHoldValues(); // กำลังแก้รายการฟาร์ม — ค่าที่โหลดมาเป็นตัวสำรองใหม่ แล้วใส่ค่าในฟอร์มกลับ
    loadUserData(cloudSync.email, values);
    App.rateAnnouncements = keepAnnouncements;
    App.pendingItems = keepPendingItems;
    farmEditReapply(keepFarmEdit);

    // loadUserData อาจแปลง/เติมค่าบางอย่าง → ส่งตัวที่แปลงแล้วขึ้นไปด้วย
    Object.keys(CLOUD_ENTRY_SETS).forEach(function(set){
      (CLOUD_ENTRY_SETS[set].get() || []).forEach(function(e){
        var cj = e && e.id ? cloudJson[set][e.id] : undefined;
        if(cj !== undefined && cj !== JSON.stringify(e)) ob[set].up[e.id] = true;
      });
    });
    Object.keys(CLOUD_KV).forEach(function(name){
      if(JSON.stringify(CLOUD_KV[name]()) !== JSON.stringify(values[name])) ob.kv[name] = true;
    });

    Object.keys(CLOUD_ENTRY_SETS).forEach(function(set){
      var cfg = CLOUD_ENTRY_SETS[set];
      persist(App.keys[cfg.name], cfg.get());
    });
    Object.keys(CLOUD_KV).forEach(function(name){ if(App.keys[name]) persist(App.keys[name], CLOUD_KV[name]()); });
    cloudResetSnapshots();
    persist(cloudSyncedKey(), true);
    cloudSaveOutbox();
    cloudSync.knownState = cloud.state;
    cloudSync.ready = true;
    return { firstSync:firstSync, migrated:migrated };
  }

  function cloudRefresh(opts){
    opts = opts || {};
    return cloudRun(function(){
      var userId = cloudSync.userId;
      return cloudFetchAll().then(function(cloud){
        if(cloudSync.userId !== userId) return;
        var before = opts.initial ? null : cloudFingerprint();
        var prevServer = App.currentServerId; // เครื่องอื่นเปลี่ยนเซิร์ฟของกล่องซื้อ-ขาย → ล้างของในคลังที่เลือกค้างไว้ (ดู renderAfterCloudRefresh)
        var result = cloudApply(cloud);
        cloudWriteCursor(cloud.stateObj);
        if(result.migrated){
          toast(isExpiredAccount()
            ? 'พบประวัติเดิมในเครื่องนี้ '+fmtNum(result.migrated)+' รายการ — จะย้ายขึ้นคลาวด์ให้เมื่อต่ออายุแพ็กเกจ'
            : 'กำลังย้ายประวัติเดิมในเครื่องนี้ขึ้นคลาวด์ '+fmtNum(result.migrated)+' รายการ — ต่อไปเปิดจากเครื่องไหนก็เห็น');
        }
        if(!opts.initial && cloudFingerprint() !== before) renderAfterCloudRefresh(prevServer);
        if(cloudHasFlushableWork()) cloudScheduleFlush(0);
      });
    });
  }
  // เช็คเบาๆ ว่ามีเครื่องอื่นแก้อะไรไหม (จำนวนแถว+เวลาแก้ล่าสุด) ถ้ามีค่อยดึงทั้งก้อน
  function cloudCheckForChanges(){
    if(!cloudSync.userId || App.isGuest) return;
    var now = Date.now();
    if(now - cloudSync.lastCheck < 10000) return;
    cloudSync.lastCheck = now;
    if(!cloudSync.ready){
      cloudRefresh({}).catch(function(err){ console.warn('cloud load retry', err); });
      return;
    }
    // เช่น เพิ่งสมัครแพ็กที่ปลดลิมิต → ส่งรายการที่เคยถูกปฏิเสธขึ้นไปเลย ไม่ต้องรอบันทึกรายการใหม่
    if(cloudHasFlushableWork()) cloudScheduleFlush(0);
    cloudRun(function(){
      return cloudFetchState().then(function(state){ return state !== cloudSync.knownState; });
    }).then(function(changed){
      if(changed) return cloudRefresh({});
    }).catch(function(err){ console.warn('cloud check', err); });
  }
  function renderAfterCloudRefresh(prevServer){
    var active = document.activeElement;
    function typingIn(sel){
      return !!(active && active.closest && /^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName) && active.closest(sel));
    }
    // เซิร์ฟของกล่องซื้อ-ขายเปลี่ยนจากเครื่องอื่น → ของในคลังที่เลือกค้างไว้เป็นของเซิร์ฟเดิม ต้องล้างทิ้งและวาดฟอร์มใหม่เสมอ
    // (แม้กำลังพิมพ์อยู่) ไม่งั้นกดบันทึกแล้วขายจากคลังผิดเซิร์ฟ / บันทึกโดยไม่ตัดคลัง — แบบเดียวกับ refreshMerchantFormAfterServerSwitch
    var serverChanged = prevServer !== undefined && App.currentServerId !== prevServer;
    if(serverChanged){
      [App.zenyRows, App.itemRows, App.otherRows].forEach(function(rows){
        (rows||[]).forEach(function(row){ if(row.stockGroupKey){ row.stockGroupKey = null; row.stockGroup = null; } });
      });
    }
    if(!typingIn('#rateChips')) renderRateChips();
    renderTickerServerChips();
    renderTicker();
    renderMerchantServers();
    if(serverChanged || !typingIn('#mrExRateInput')) renderMrExchangeRate();
    // ราคา M ที่จำไว้ (อาจมาจากเครื่องอื่น): เซิร์ฟเปลี่ยน = ใช้ราคาของเซิร์ฟใหม่ · ช่องราคายังว่าง = เติมให้
    if(serverChanged || (!typingIn('#mrItemRows') && App.zenyRows && App.zenyRows[0] && !App.zenyRows[0].price)) applyRememberedZenyPrice();
    if(serverChanged || !typingIn('#mrItemRows')) renderItemRows();
    renderMerchantHistory();
    renderMerchantSummary();
    renderMrChart();
    updateItemsRailBadge();
    if(!document.getElementById('view-items').hidden) renderItemsPage();
    if(!document.getElementById('view-farm').hidden){
      if(typingIn('#view-farm')){ renderFarmChart(); renderFarmHistory(); }
      else renderFarmPage();
    }
  }
  // เริ่มตอนล็อกอิน: โหลด+รวมข้อมูลจากคลาวด์ รอไม่เกิน 8 วิ — ช้า/ล่ม ใช้ของในเครื่องไปก่อน แล้วลองใหม่ทีหลัง
  function cloudBegin(user){
    cloudEnd();
    cloudSync.userId = user.id;
    cloudSync.email = user.email;
    cloudSync.outbox = cloudReadOutbox();
    cloudResetSnapshots();
    cloudSync.lastCheck = Date.now();
    var opts = { initial:true };
    var load = cloudRefresh(opts);
    return new Promise(function(resolve){
      var settled = false;
      var timer = setTimeout(function(){
        if(settled) return;
        settled = true;
        opts.initial = false; // โหลดเสร็จทีหลังเมื่อไหร่ ให้วาดหน้าใหม่เอง
        console.warn('cloud load slow — showing local data for now');
        resolve();
      }, 8000);
      load.then(function(){
        if(settled) return;
        settled = true; clearTimeout(timer); resolve();
      }, function(err){
        console.warn('cloud load failed — showing local data for now', err);
        Track.error('load', err);
        if(settled) return;
        settled = true; clearTimeout(timer); resolve();
      });
    });
  }
  function cloudEnd(){
    clearTimeout(cloudSync.flushTimer);
    cloudSync.userId = null;
    cloudSync.email = null;
    cloudSync.ready = false;
    cloudSync.outbox = null;
    cloudSync.snap = {};
    cloudSync.kvSnap = {};
    cloudSync.knownState = null;
    cloudSync.retryDelay = 0;
    cloudSync.failNotified = false;
  }
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) cloudCheckForChanges(); });
  window.addEventListener('focus', cloudCheckForChanges);
  window.addEventListener('online', function(){
    cloudSync.lastCheck = 0;
    cloudCheckForChanges();
    if(cloudSync.ready) cloudScheduleFlush(0);
  });
  setInterval(function(){ if(!document.hidden) cloudCheckForChanges(); }, 60000);

  function saveTickerServers(){ persist(App.keys.tickerServers, App.tickerServers); cloudQueueKV('tickerServers'); }
  function saveTickerSelectedServers(){ persist(App.keys.tickerSelectedServers, App.tickerSelectedServers); cloudQueueKV('tickerSelectedServers'); }
  function saveLastRateUpdateTs(){ if(App.keys && !App.isGuest) persist(App.keys.lastRateUpdateTs, App.lastRateUpdateTs); }

  // ---------- ประกาศ "รับ M" : กระดานร่วม เก็บใน Supabase ตาราง announcements ----------
  // RLS: สมาชิกที่ล็อกอินอ่านได้ทุกแถว แต่เขียน/แก้/ลบได้เฉพาะของตัวเอง (แอดมินลบได้ทุกอัน)
  // ผู้เยี่ยมชม (ยังไม่ล็อกอิน) อ่านตารางตรงไม่ได้ → อ่านผ่าน public_announcements() ที่ส่งเฉพาะประกาศที่ยังไม่หมดเวลา
  // และเฉพาะช่องที่กระดานโชว์ (ไม่มี user_id / ref_buy) · ผู้ใช้ขอ 9 ต.ค. 2569 (migration 20261009000100)
  // โชว์ประกาศของทุกเซิร์ฟบนกระดาน (ผู้ใช้ขอ 9 ต.ค. 2569 — ช่วงแรกคนยังลงน้อย) เซิร์ฟที่เลือกไว้ขึ้นก่อน
  // false = กลับไปแบบเดิม: เห็นเฉพาะเซิร์ฟที่เลือก (ชิปบนหัวแผงเป็นตัวกรอง)
  var ANNOUNCE_SHOW_ALL_SERVERS = true;
  // แปลงเป็นรูปทรงเดิมที่ทั้งไฟล์ใช้อยู่ ({serverId, buy, userName, userId, ts, expiresAt})
  // เพื่อไม่ต้องรื้อโค้ด render ทั้งหมด
  function mapAnnouncement(r){
    return {
      id: r.id,
      serverId: r.server_id,
      buy: r.buy==null ? null : Number(r.buy),
      refBuy: r.ref_buy==null ? null : Number(r.ref_buy), // ราคาอ้างอิงที่ฐานข้อมูลล็อกไว้ตอนลงประกาศ (ใช้ตอนแก้ไข)
      userName: r.user_name,
      userId: r.user_id,
      facebookUrl: r.facebook_url || null,
      ts: new Date(r.created_at).getTime(),
      expiresAt: new Date(r.expires_at).getTime(),
      // ใช้แค่โชว์ในช่อง "ระยะเวลา" (ปิดแก้ไว้) ตอนกดแก้ไขประกาศ
      durationMs: new Date(r.expires_at).getTime() - new Date(r.created_at).getTime()
    };
  }
  function loadAnnouncements(){
    if(!App.session && !App.isGuest){ App.rateAnnouncements = []; return Promise.resolve(); }
    var query = App.session
      ? supa.from('announcements').select('*')
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending:false })
      : supa.rpc('public_announcements'); // ผู้เยี่ยมชม: ได้เป็นอาร์เรย์ใหม่สุดก่อน ช่องเดียวกับตาราง (ยกเว้น user_id / ref_buy)
    return query
      .then(function(res){
        // ตารางยังไม่ถูกสร้าง / เน็ตหลุด → ปล่อยกระดานว่างไว้ ไม่ทำให้หน้าพัง
        if(res.error){ console.warn('loadAnnouncements', res.error); return false; }
        App.rateAnnouncements = (res.data||[]).map(mapAnnouncement);
        return true;
      });
  }
  // โหลดใหม่แล้ววาดใหม่ทั้งแถบ — ใช้หลังลง/แก้/ลบประกาศ และตอน poll ตามรอบ
  function refreshAnnouncements(){
    return loadAnnouncements().then(function(ok){
      recomputeServerRatesFromAnnouncements();
      renderRateChips();
      renderTicker();
      return ok;
    });
  }
  // เช็คก่อนค่อยดึง: ถามแค่ "ประกาศที่ยังไม่หมดอายุมีกี่อัน + แก้ล่าสุดเมื่อไหร่" (announcements_state)
  // ถ้าเหมือนรอบก่อนก็ไม่ต้องโหลดทั้งกระดาน · เช็คได้ทุกหน้า: การ์ดราคารับ M (#rateChips) อยู่บนแถบด้านบนทุกหน้า
  // และกระดานย้ายไปอยู่หน้ายอดนักฟาร์มด้วย (เดิมเช็คเฉพาะหน้าบัญชีนักลงทุน หน้าอื่นเห็นราคา/ประกาศเก่าค้าง)
  // force = เช็คใหม่แม้สถานะเหมือนเดิม ใช้หลังลง/แก้/ลบประกาศเอง
  var announcementsKnownState = null;
  var announcementsCheckRun = null;
  function refreshAnnouncementsIfChanged(force){
    if(!App.session && !App.isGuest) return Promise.resolve();
    if(announcementsCheckRun){
      // กำลังเช็คอยู่: ปกติใช้ผลรอบนั้นเลย / แบบ force ต้องรอให้จบแล้วเช็คใหม่ (รอบเดิมอาจอ่านก่อนเราลงประกาศ)
      return force ? announcementsCheckRun.then(function(){ return refreshAnnouncementsIfChanged(true); }) : announcementsCheckRun;
    }
    var run = supa.rpc(App.session ? 'announcements_state' : 'public_announcements_state').then(function(res){
      if(res.error) return refreshAnnouncements(); // ยังไม่มีตัวเช็คบนคลาวด์ → ดึงทั้งกระดานแบบเดิม
      var state = JSON.stringify(res.data);
      if(!force && state === announcementsKnownState) return;
      return refreshAnnouncements().then(function(ok){ if(ok) announcementsKnownState = state; });
    }, function(){ return refreshAnnouncements(); });
    announcementsCheckRun = run.then(function(){ announcementsCheckRun = null; }, function(){ announcementsCheckRun = null; });
    return announcementsCheckRun;
  }

  // The "current buy price" per server tracks what players are actually posting
  // in the ประกาศ รับ M board, refreshed the moment an announcement changes —
  // average of each still-active announcement's รับ price. A server with no
  // active announcements keeps whatever price it last had (its admin-set default).
  function recomputeServerRatesFromAnnouncements(){
    var now = Date.now();
    SERVER_RATES.forEach(function(sv){
      var live = App.rateAnnouncements.filter(function(a){ return a.serverId===sv.id && a.buy!=null && (a.expiresAt==null || a.expiresAt>now); });
      if(live.length){
        var latest = live.reduce(function(a,b){ return b.ts>a.ts ? b : a; });
        sv.buy = latest.buy;
      }
    });
    App.lastRateUpdateTs = now;
    saveLastRateUpdateTs();
  }
  function saveMerchantServers(){ persist(App.keys.merchantServers, App.merchantServers); cloudQueueKV('merchantServers'); }
  function saveMerchantItems(){ persist(App.keys.merchantItems, App.merchantItems); cloudQueueKV('merchantItems'); }
  function saveCurrentServer(){ persist(App.keys.currentServer, App.currentServerId); cloudQueueKV('currentServer'); }
  function saveRateSlots(){ persist(App.keys.rateSlots, App.rateSlots); cloudQueueKV('rateSlots'); }

  // Keeps the "รายการซื้อ-ขาย" server list mirroring whatever servers are pinned as
  // rate-ticker chips — chips are now the only place servers get added/removed from.
  function syncMerchantServersWithRateSlots(){
    App.rateSlots.forEach(function(id){
      if(App.merchantServers.indexOf(id)===-1) App.merchantServers.push(id);
    });
    App.merchantServers = App.merchantServers.filter(function(id){ return App.rateSlots.indexOf(id)!==-1; });
    if(App.merchantServers.indexOf(App.currentServerId)===-1) App.currentServerId = App.merchantServers[0] || null;
    saveMerchantServers();
    saveCurrentServer();
  }

  // Keeps the "ประกาศ รับ M" server filter chips as an exact mirror of the pinned
  // rate-ticker chips (duplicates in rateSlots collapse to one filter chip).
  function syncTickerServersWithRateSlots(){
    var unique = [];
    App.rateSlots.forEach(function(id){ if(unique.indexOf(id)===-1) unique.push(id); });
    App.tickerServers = unique;
    saveTickerServers();
    // newly pinned servers start selected; ones no longer pinned drop out of the filter too
    unique.forEach(function(id){
      if(App.tickerSelectedServers.indexOf(id)===-1) App.tickerSelectedServers.push(id);
    });
    App.tickerSelectedServers = App.tickerSelectedServers.filter(function(id){ return unique.indexOf(id)!==-1; });
    saveTickerSelectedServers();
  }
  function saveMerchantLog(){ persist(App.keys.merchantLog, App.merchantLog); cloudQueueEntries('merchant'); }
  function saveMerchantExchangeRates(){ persist(App.keys.merchantExRate, App.merchantExchangeRates); cloudQueueKV('merchantExRate'); }
  function saveItemWarehouseStock(){ persist(App.keys.itemWarehouseStock, App.itemWarehouseStock); cloudQueueKV('itemWarehouseStock'); }
  function saveItemLineClaimedQty(){ persist(App.keys.itemLineClaimedQty, App.itemLineClaimedQty); cloudQueueKV('itemLineClaimedQty'); }
  // delta>0 when a line is dropped into a warehouse tier, delta<0 when explicitly
  // undone back to pending. Selling from stock (or restoring a sale) never calls this
  // — that only moves physical qty, it doesn't change what's "claimed" off pending.
  function addClaimedQty(serverId, lineId, delta){
    if(!lineId || !delta) return;
    if(!App.itemLineClaimedQty[serverId]) App.itemLineClaimedQty[serverId] = {};
    var next = (App.itemLineClaimedQty[serverId][lineId]||0) + delta;
    if(next <= 0.0000001) delete App.itemLineClaimedQty[serverId][lineId];
    else App.itemLineClaimedQty[serverId][lineId] = next;
  }

  function saveItemsServer(){ persist(App.keys.itemsServer, App.itemsServerId); cloudQueueKV('itemsServer'); }
  // หน้าจับเวลาบอสไม่แยกตามเซิร์ฟเวอร์อีกต่อไป — บอส/ประวัติทั้งหมดของบัญชี (หรือของหัวปาร์ตี้ที่กำลังดู)
  // รวมเป็นรายการเดียว ใช้ค่าคงที่นี้แทนการให้ผู้ใช้เลือกเซิร์ฟเวอร์ ส่ง RPC/query ที่ยังต้องการ server_id
  // อยู่ (schema เดิมไม่ได้แก้) เพื่อไม่ต้องแตะ RPC ฝั่ง Supabase เลย
  var TIMERS_SERVER = '-';
  // รายการบอสของผู้ใช้ + เวลาที่จับอยู่ (App.db/App.active) sync กับตาราง user_bosses
  // ใน Supabase โดยตรง แทนการเซฟเป็น blob เดียวใน localStorage แบบเดิม เพื่อให้ข้าม
  // อุปกรณ์ได้ — ฟังก์ชันด้านล่างแทนที่ saveDB()/saveActive() เดิม
  // กำลังดูข้อมูลบอสของใครอยู่ — ของตัวเอง (null) หรือของหัวปาร์ตี้ที่เลือกไว้
  // (App.viewingHostId) ทุกฟังก์ชันด้านล่างอ่าน/เขียนผ่านตัวนี้แทน App.session.id ตรงๆ
  // เพื่อให้สลับไปดู/แก้ข้อมูลของปาร์ตี้ได้ — RLS ฝั่ง Supabase เป็นคนอนุญาต/บล็อกจริง

  // Custom Boss adapter: the existing roster, timers and styles remain the renderer.
  var customCatalog = [], customCatalogHost = null, customCatalogSignedAt = 0, customBusy = false; // SignedAt = เวลาที่ขอลิงก์รูป (ลิงก์หมดอายุ 1 ชม.)
  function visibleCustomCatalog(){return CustomAPI && App.session && !App.isGuest && customCatalogHost===activeOwnerId() ? customCatalog : [];}
  function isCustomBossId(id){ return !!CustomAPI && String(id).indexOf('custom:')===0; }
  function customRef(id){ return {custom:true, id:id, rawId:String(id).slice(7)}; }
  // เรียกจาก loadUserBosses เท่านั้น: เติมบอส Custom ลงรายการชั่วคราว (db/active/markers) ของรอบโหลดนั้น
  // แล้วค่อยแทนที่ App.db/App.active/App.markers ทีเดียว — รอบที่ถูกรอบใหม่แซงแล้ว (seq ไม่ตรง) หรือสลับปาร์ตี้/ออกจากระบบ
  // ระหว่างรอ ทิ้งผลไปเลย (เดิมรอบเก่าที่จบทีหลังเอาเวลาเก่าของบอส Custom ที่เพิ่งเคลียร์กลับมาทับได้)
  // โหลด Custom ไม่สำเร็จ (เน็ตสะดุด) → คงบอส Custom ชุดเดิมของปาร์ตี้เดียวกันไว้ ไม่หายทั้งแถบ + ให้รอบเช็คถัดไปโหลดใหม่
  async function loadCustomBosses(host, seq, db, active, markers){
    function current(){ return seq === bossLoadSeq && !!App.session && !!App.session.id && !App.isGuest && activeOwnerId() === host; }
    function commit(){ App.db = db; App.active = active; App.markers = markers; bossLiveSync(); }
    if(!CustomAPI){ if(current()) commit(); return; }
    try {
      var results=await Promise.all([
        CustomAPI.result(supa.from('custom_bosses').select('*').eq('owner_id',host).is('archived_at',null)),
        CustomAPI.result(supa.from('custom_boss_timers').select('*').eq('owner_id',host).eq('server_id',TIMERS_SERVER))
      ]);
      if(!current()) return;
      var definitions=await Promise.all(results[0].map(async function(b){
        var images=await Promise.allSettled([CustomAPI.imageUrl(b.image_path),CustomAPI.imageUrl(b.map_image_path)]);
        return {id:'custom:'+b.id,rawId:b.id,custom:true,ownerId:b.owner_id,name:b.name,minutes:b.respawn_minutes,
          loc:b.map_location||'',map:'custom',glyph:'',items:b.items||[],record:b,
          imageUrl:images[0].status==='fulfilled'?images[0].value:null,
          mapImageUrl:images[1].status==='fulfilled'?images[1].value:null};
      }));
      if(!current()) return;
      results[1].forEach(function(t){
        var b=definitions.find(function(b){return b.rawId===t.custom_boss_id;}); if(!b)return;
        db.push(b);
        if(t.target_time)active[b.id]={targetTime:new Date(t.target_time).getTime(),startedBy:t.started_by};
        if(t.marker_x!=null && t.marker_y!=null)markers[b.id]={x:Number(t.marker_x),y:Number(t.marker_y)};
      });
      customCatalog=definitions;customCatalogHost=host;customCatalogSignedAt=Date.now();
      bossLive.customLoadFailed=false;
      commit();
    }catch(error){
      if(!current()) return;
      if(customCatalogHost===host){
        App.db.forEach(function(b){
          if(!b.custom) return;
          db.push(b);
          if(App.active[b.id]) active[b.id]=App.active[b.id];
          if(App.markers[b.id]) markers[b.id]=App.markers[b.id];
        });
      }
      commit();
      bossLive.knownState=null; // รอบเช็คถัดไป (30 วิ / กลับมาที่แท็บ) จะเห็นว่าไม่ตรงแล้วโหลดใหม่เอง
      // + กัน bossRefreshKnownState (หลังบันทึก 1.5 วิ) จำสถานะล่าสุดทับ null → รอบเช็คเห็นว่าตรงแล้วไม่โหลดใหม่ จอค้างค่าเก่า
      bossLive.customLoadFailed=true;
      toast('โหลด Custom Boss ไม่สำเร็จ: '+error.message);
    }
  }
  async function customReload(){
    await Promise.all([loadUserBosses(),loadKills()]); renderRoster();renderStats();
    if(!document.getElementById('historyOverlay').hidden)renderHistory();
  }
  async function customResult(promise){
    try {var data=await promise;await customReload();bossNotifyChanged();return {data:data,error:null};}
    catch(error){await customReload();return {error:error};}
  }
  async function customTask(work,done){
    if(customBusy)return;customBusy=true;
    try {await work();if(done)done();await customReload();bossNotifyChanged();toast('บันทึก Custom Boss แล้ว');}
    catch(error){toast(error.message||'บันทึกไม่สำเร็จ');if(/ปาร์ตี้ถูกล็อก/.test(error.message||''))refreshPartyAccess();}
    finally{customBusy=false;}
  }
  // ลบรูปที่บอสไม่ได้ใช้แล้วออกจากถัง — เช็คกับข้อมูลล่าสุดในฐานข้อมูลก่อนเสมอ (รูปที่บอสยังใช้อยู่จะไม่ถูกลบ)
  // ลบไม่สำเร็จไม่เป็นไร แค่รูปค้างในถัง ผู้ใช้ไม่เห็น error
  function customCleanupImages(bossId,candidates){
    candidates=(candidates||[]).filter(Boolean);
    if(!CustomAPI||!bossId||!candidates.length)return;
    CustomAPI.definition(bossId).then(function(def){
      var keep=[def.image_path,def.map_image_path];
      var drop=candidates.filter(function(p){return keep.indexOf(p)===-1;});
      if(drop.length)return CustomAPI.removeImages(drop);
    }).catch(function(err){console.warn('custom boss image cleanup',err);});
  }
  function customNode(tag,text){var node=document.createElement(tag);if(text!=null)node.textContent=text;return node;}
  // prefillName = ชื่อที่พิมพ์ค้นหาไว้ (เปิดจาก "สร้างบอสเอง" ท้ายรายการค้นหา) — ใช้เฉพาะตอนเพิ่มบอสใหม่
  function openCustomBossModal(boss,prefillName){
    if(!CustomAPI || !App.session || App.isGuest){toast('กรุณาเข้าสู่ระบบ');return;}
    if(activeOwnerId()!==App.session.id){toast('เจ้าของปาร์ตี้เท่านั้นที่เพิ่มหรือแก้ไขบอสได้');return;}
    var record=boss?boss.record:null,uploads={},saving=false;
    // รูปเดิมของบอส + รูปที่อัปโหลดในหน้าต่างนี้ — ตอนปิดหน้าต่าง ตัวไหนบอสไม่ได้ใช้แล้วจะถูกลบออกจากถัง
    var imageCandidates=record?[record.image_path,record.map_image_path]:[];
    var dialog=customNode('dialog'),form=customNode('form');dialog.className='custom-boss-dialog';
    var title=customNode('h3',boss?'แก้ไขบอส':'เพิ่มบอส');form.append(title);
    // หน้าต่างเพิ่มบอสใหม่: บอกว่าใช้กับบอสที่ไม่มีในรายการให้เลือก (ผู้ใช้ขอ 12 ต.ค. 2569 — วงเล็บสีแดง)
    if(!boss){var titleNote=customNode('span','(สำหรับบอสที่ไม่มีให้เลือก)');titleNote.className='custom-boss-title-note';title.append(' ',titleNote);}
    function field(label,type,value){var wrap=customNode('label',label),input=customNode('input');input.type=type;input.value=value||'';wrap.append(input);form.append(wrap);return input;}
    var name=field('ชื่อบอส *','text',record?record.name:String(prefillName||'').slice(0,120));name.required=true;name.maxLength=120;
    var minutes=field('Respawn (นาที) *','number',record?record.respawn_minutes:120);minutes.required=true;minutes.min=1;minutes.max=2147483647;minutes.step=1;
    var map=field('Map (ไม่บังคับ)','text',record&&record.map_location);map.maxLength=120;
    var bossImage=field('รูปบอส (ไม่บังคับ)','file'),mapImage=field('รูปแผนที่ (ไม่บังคับ)','file');
    bossImage.accept=mapImage.accept='image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif';
    form.append(customNode('small','PNG / JPEG / WebP / GIF ไม่เกิน 1 MiB ต่อรูป'));
    var drops=customNode('div');form.append(customNode('label','ไอเทมที่ดรอป'),drops);
    function addDrop(value){
      if(drops.children.length>=50)return;
      var row=customNode('div'),input=customNode('input'),remove=customNode('button','×');row.className='custom-drop-row';
      input.value=value||'';input.placeholder='ชื่อไอเทม';input.maxLength=120;input.setAttribute('aria-label','ชื่อไอเทมที่ดรอป');
      remove.type='button';remove.className='btn btn-ghost btn-sm';remove.setAttribute('aria-label','ลบช่องไอเทม');remove.onclick=function(){row.remove();};row.append(input,remove);drops.append(row);
    }
    (record&&record.items.length?record.items:['']).forEach(addDrop);
    var add=customNode('button','+ เพิ่มไอเทม');add.type='button';add.className='btn btn-ghost btn-sm';add.onclick=function(){addDrop('');};form.append(add);
    var error=customNode('p');error.setAttribute('role','alert');form.append(error);
    var footer=customNode('div');footer.className='custom-modal-actions';
    var cancel=customNode('button','ยกเลิก'),submit=customNode('button',boss?'บันทึก':'เพิ่มบอส');cancel.type='button';submit.type='submit';cancel.className='btn btn-ghost';submit.className='btn btn-primary';
    cancel.onclick=function(){if(!saving)dialog.close();};footer.append(cancel,submit);form.append(footer);dialog.append(form);document.body.append(dialog);
    dialog.addEventListener('cancel',function(e){if(saving)e.preventDefault();});
    dialog.addEventListener('close',function(){dialog.remove();customReload();customCleanupImages(record&&record.id,imageCandidates);},{once:true});
    form.onsubmit=async function(e){
      e.preventDefault();if(saving||customBusy)return;
      var fields={name:name.value.trim(),respawn_minutes:Number(minutes.value),map_location:map.value.trim()||null,
        items:Array.from(new Set(Array.from(drops.querySelectorAll('input')).map(function(i){return i.value.trim();}).filter(Boolean)))};
      if(!fields.name||!Number.isInteger(fields.respawn_minutes)||fields.respawn_minutes<1)return;
      saving=customBusy=true;submit.disabled=cancel.disabled=true;error.textContent='';
      try {
        CustomAPI.validateImage(bossImage.files[0]);CustomAPI.validateImage(mapImage.files[0]);
        if(!record){
          var id=await CustomAPI.rpc('create_custom_boss',{p_name:fields.name,p_respawn_minutes:fields.respawn_minutes,p_server_id:TIMERS_SERVER,p_map_location:fields.map_location,p_items:fields.items});
          record={id:id};submit.textContent='บันทึก / ลองแนบรูปอีกครั้ง';title.textContent='แก้ไขบอสที่สร้างแล้ว';
          record=await CustomAPI.definition(id);
        }
        if(!record.updated_at)record=await CustomAPI.definition(record.id);
        for(var pair of [[bossImage,'image_path'],[mapImage,'map_image_path']]){
          var file=pair[0].files[0],key=pair[1];
          if(file&&(!uploads[key]||uploads[key].file!==file)){uploads[key]={file:file,path:await CustomAPI.upload(activeOwnerId(),record.id,file)};imageCandidates.push(uploads[key].path);}
          fields[key]=uploads[key]?uploads[key].path:record[key]||null;
        }
        await CustomAPI.update(record,fields);await customReload();bossNotifyChanged();dialog.close();toast('บันทึก Custom Boss แล้ว');
      }catch(err){error.textContent=(record?'บอสยังอยู่ ไม่ต้องสร้างใหม่ — ':'')+err.message;}
      finally{saving=customBusy=false;submit.disabled=cancel.disabled=false;}
    };
    dialog.showModal();
  }

  function activeOwnerId(){ return App.viewingHostId || App.session.id; }
  // แต่ละคนเป็นสมาชิก active ได้แค่ 1 ปาร์ตี้ในเวลาเดียวกัน (บังคับด้วย unique index ฝั่ง DB)
  // ฟังก์ชันนี้เช็คจากฐานข้อมูลจริงว่าตอนนี้ฉันอยู่ปาร์ตี้ใคร แล้วอัปเดต App.viewingHostId ให้ตรงเสมอ
  // seat = เข้าปาร์ตี้แบบไหน: 'paid' จ่าย 50 แต้มแล้ว (ถาวร) · 'plan' เข้าฟรีเพราะมีแพ็กเกจ "จับเวลาบอส"
  // (ถ้าฐานข้อมูลยังไม่มีคอลัมน์ seat ถอยไปอ่านแบบเดิม = นับเป็นจ่ายแล้ว)
  // อ่านจาก my_party_status() (migration 20260928000100) — รู้ด้วยว่าแพ็กเกจของหัวปาร์ตี้ยังอยู่ไหม (ปาร์ตี้ถูกล็อก)
  // + ชื่อหัวปาร์ตี้ + วันหมดแพ็กของหัวปาร์ตี้ (เตือนล่วงหน้า) · เป็นหัวปาร์ตี้เอง = จำนวนสมาชิก (เตือนว่าปาร์ตี้จะถูกล็อก)
  // ยังไม่ได้รัน SQL → อ่านแถวสมาชิกแบบเดิม (ไม่รู้แพ็กของหัวปาร์ตี้ = ไม่ล็อกแบบหัวปาร์ตี้)
  // โหลดไม่สำเร็จ → คงสถานะเดิมไว้ (ตัวนี้ถูกเรียกซ้ำทุกนาที เน็ตสะดุดครั้งเดียวต้องไม่สลับไปข้อมูลของตัวเอง)
  function resolvePartyContext(){
    function fetchMembership(withSeat){
      return supa.from('party_members').select('host_id, '+(withSeat ? 'seat, ' : '')+'profiles!host_id(display_name)').eq('member_id', App.session.id).is('removed_at', null).maybeSingle();
    }
    function legacy(){
      return withSkewRetry(function(){ return fetchMembership(true); }).then(function(res){
        return (res.error && res.error.code==='42703') ? fetchMembership(false) : res;
      }).then(function(res){
        if(res.error){ console.error('resolvePartyContext', res.error); return; }
        App.partyStatus = null;
        App.hostHasTimers = null;
        if(res.data){
          App.viewingHostId = res.data.host_id;
          App.viewingHostName = (res.data.profiles && res.data.profiles.display_name) || '-';
          App.partySeat = res.data.seat || 'paid';
        } else {
          App.viewingHostId = null;
          App.viewingHostName = null;
          App.partySeat = null;
        }
      });
    }
    return withSkewRetry(function(){ return supa.rpc('my_party_status'); }).then(function(res){
      if(res.error && /my_party_status|PGRST202/.test((res.error.message||'')+' '+(res.error.code||''))) return legacy();
      if(res.error){ console.error('resolvePartyContext', res.error); return; }
      var st = res.data || { role:'none' };
      App.partyStatus = st;
      if(st.role === 'member'){
        App.viewingHostId = st.host_id;
        App.viewingHostName = st.host_name || '-';
        App.partySeat = st.seat || 'paid';
        App.hostHasTimers = st.host_has_timers !== false;
      } else {
        App.viewingHostId = null;
        App.viewingHostName = null;
        App.partySeat = null;
        App.hostHasTimers = null;
      }
    }).then(function(){
      renderPartyLock();
      renderPartyNote();
    });
  }
  // ถูกเอาออก / ย้ายปาร์ตี้ / หัวปาร์ตี้ต่ออายุหรือแพ็กหมด ระหว่างเปิดหน้าเว็บอยู่ → เช็คใหม่ทุกนาที + ตอนกลับมาที่แท็บ
  // + ตอนเปิดหน้าจับเวลาบอส (เดิมรู้แค่ตอนล็อกอิน/ออกจากปาร์ตี้เอง)
  var partyAccessBusy = false;
  function refreshPartyAccess(){
    if(!App.session || !App.session.id || App.isGuest || partyAccessBusy) return Promise.resolve();
    partyAccessBusy = true;
    var prevHost = App.viewingHostId, prevName = App.viewingHostName;
    return resolvePartyContext().then(function(){
      partyAccessBusy = false;
      checkHostPlanReminder();
      if(prevHost === App.viewingHostId) return;
      // เปลี่ยนปาร์ตี้ = ข้อมูลบอส/ประวัติที่ค้างอยู่เป็นของปาร์ตี้เดิม → โหลดของปาร์ตี้ใหม่ (หรือของตัวเอง)
      if(prevHost && !App.viewingHostId) toast('คุณไม่ได้อยู่ในปาร์ตี้ของ '+(prevName||'-')+' แล้ว — กลับมาใช้จับเวลาบอสของตัวเอง');
      else if(App.viewingHostId) toast('ตอนนี้คุณอยู่ในปาร์ตี้ของ '+(App.viewingHostName||'-'));
      document.getElementById('historyOverlay').hidden = true;
      bossLiveSync();
      bossScheduleReload();
      if(!document.getElementById('view-timers').hidden){ renderPartyPanel(); loadDiscordAlert(); }
    }, function(err){ partyAccessBusy = false; console.warn('party access', err); });
  }
  setInterval(function(){ if(!document.hidden) refreshPartyAccess(); }, 60000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) refreshPartyAccess(); });
  // หน้าจับเวลาบอสใช้ไม่ได้ (ฐานข้อมูลตัดสิทธิข้อมูลปาร์ตี้จริงด้วย is_party_member_of — ตรงนี้ทำหน้าจอมืด + ให้เลือกทางไปต่อ)
  //   'host' = แพ็กเกจของหัวปาร์ตี้หมดอายุ → ล็อกทั้งปาร์ตี้จนกว่าหัวปาร์ตี้จะต่ออายุ (มาก่อนกรณีอื่น)
  //   'seat' = เข้าปาร์ตี้ฟรีเพราะมีแพ็กเกจ "จับเวลาบอส" แล้วแพ็กของตัวเองหมดอายุ (โปรไฟล์ยังไม่โหลด = ยังไม่ตัดสิน)
  function partyLockReason(){
    if(!App.viewingHostId) return null;
    if(App.hostHasTimers === false) return 'host';
    if(App.partySeat === 'plan' && App.profile && !hasTimersPlan()) return 'seat';
    return null;
  }
  function isPartyLocked(){ return !!partyLockReason(); }
  var partyLockShown = false;
  function renderPartyLock(){
    var lock = document.getElementById('timersPartyLock'); if(!lock) return;
    var reason = partyLockReason(), locked = !!reason, byHost = reason === 'host';
    lock.hidden = !locked;
    var hostName = App.viewingHostName && App.viewingHostName !== '-' ? App.viewingHostName : '';
    document.getElementById('partyLockHostWrap').hidden = !hostName;
    document.getElementById('partyLockHost').textContent = hostName;
    document.getElementById('partyLockHostWrap2').hidden = !hostName;
    document.getElementById('partyLockHost2').textContent = hostName;
    document.getElementById('partyLockTitle').textContent = byHost ? 'ปาร์ตี้ถูกล็อก — แพ็กเกจของหัวปาร์ตี้หมดอายุ' : 'แพ็กเกจ "จับเวลาบอส" ของคุณหมดอายุแล้ว';
    document.getElementById('partyLockDesc').hidden = byHost;
    document.getElementById('partyLockDescHost').hidden = !byHost;
    lock.querySelector('.party-lock-card').setAttribute('aria-describedby', byHost ? 'partyLockDescHost' : 'partyLockDesc');
    // ปาร์ตี้ถูกล็อกเพราะหัวปาร์ตี้: ต่ออายุแพ็กของตัวเอง/จ่าย 50 แต้มก็ไม่ปลดล็อก → ซ่อน เหลือตรวจสอบอีกครั้ง + ออกจากปาร์ตี้
    document.getElementById('partyLockRenewBtn').hidden = byHost;
    document.getElementById('partyLockSeatBtn').hidden = byHost;
    document.getElementById('partyLockRecheckBtn').hidden = !byHost;
    document.getElementById('partyLockLeaveNote').textContent = byHost
      ? 'กลับไปใช้จับเวลาบอสของตัวเอง — จะกลับเข้าปาร์ตี้นี้ ต้องให้หัวปาร์ตี้ (ที่ต่อแพ็กเกจแล้ว) เพิ่มใหม่'
      : 'กลับไปใช้จับเวลาบอสของตัวเอง (แพ็กฟรี 1 ตัว)';
    // ทั้งหน้าด้านหลังกด/แท็บไปไม่ได้ระหว่างที่ล็อก
    Array.prototype.forEach.call(lock.parentNode.children, function(el){ if(el !== lock) el.inert = locked; });
    if(locked === partyLockShown) return;
    partyLockShown = locked;
    if(locked){
      // เพิ่งล็อก: เลิกฟังการเปลี่ยนแปลงของปาร์ตี้ + ล้างข้อมูลปาร์ตี้ที่ค้างในเครื่อง (กันเสียงเตือนบอสดังจากเวลาเก่า)
      // หน้าประวัติอยู่นอกส่วนที่ถูกล็อก → ปิดไปด้วย
      document.getElementById('historyOverlay').hidden = true;
      App.db = []; App.active = {}; App.markers = {};
      App.kills = []; App.killsHasMore = false; App.killStats = null;
      bossLiveSync();
      renderRoster(); renderStats();
      // ไอเทมที่ถูกหารให้ฉันยังดูได้ (ปุ่ม "ดูไอเทมที่ได้ส่วนแบ่ง" บนหน้าล็อก)
      if(App.session && !App.isGuest) loadKills().then(renderStats);
    } else if(App.session && !App.isGuest){
      // ปลดล็อก (ต่ออายุแล้ว / ออกจากปาร์ตี้) → โหลดข้อมูลกลับมา
      bossLiveSync();
      bossScheduleReload();
    }
    if(App.session && !App.isGuest && !document.getElementById('view-timers').hidden){ renderPartyPanel(); loadDiscordAlert(); }
  }
  var bossLoadSeq = 0; // เลขรอบโหลดบอสล่าสุด — ดู loadCustomBosses
  var bossLoadPending = 0; // จำนวนรอบโหลดที่ยังไม่จบ — ดู bossLocalWrite
  var bossWritesInFlight = 0; // บันทึกบอสปกติที่ส่งไปแล้วยังไม่ได้คำตอบ — ดู bossLocalWrite / bossAfterWrite
  function loadUserBosses(){
    var seq = ++bossLoadSeq; // รอบที่ยังค้างอยู่ (ถ้ามี) หมดสิทธิเขียนทับ รวมถึงตอนออกจากระบบ/ถูกล็อกด้านล่าง
    if(!App.session || !App.session.id){ App.db = []; App.active = {}; App.markers = {}; return Promise.resolve(); }
    // ปาร์ตี้ถูกล็อก = ไม่โหลดบอสของหัวปาร์ตี้ (ฐานข้อมูลไม่ให้อยู่แล้ว ได้แต่รายการว่างที่ดูเหมือนไม่มีบอส)
    if(isPartyLocked()){ App.db = []; App.active = {}; App.markers = {}; return Promise.resolve(); }
    var host = activeOwnerId();
    bossLoadPending++;
    // เริ่มโหลดระหว่างที่การบันทึกยังไม่เสร็จ → รอบนี้อาจอ่านค่าก่อนบันทึก → โหลดใหม่อีกรอบเมื่อบันทึกครบ (ดู bossAfterWrite)
    if(bossWritesInFlight > 0) bossLive.reloadAfterWrite = true;
    function settled(){ bossLoadPending = Math.max(0, bossLoadPending - 1); }
    return withSkewRetry(function(){ return supa.from('user_bosses').select('boss_id, target_time, started_by, marker_x, marker_y, bosses(*)').eq('user_id', host); }).then(function(res){
      if(res.error){ console.error('loadUserBosses', res.error); return; }
      if(seq !== bossLoadSeq || !App.session || !App.session.id || activeOwnerId() !== host) return;
      // สร้างในตัวแปรชั่วคราวก่อน แล้ว loadCustomBosses เติมบอส Custom และแทนที่ของเดิมทีเดียว
      var db = (res.data||[]).map(function(r){
        var b = r.bosses || {};
        return { id:b.id, name:b.name, glyph:b.glyph, imageUrl:b.image_url, map:b.map, mapImageUrl:b.map_image_url, loc:b.map_location, minutes:b.respawn_minutes, items:b.items||[] };
      });
      var active = {};
      var markers = {};
      (res.data||[]).forEach(function(r){
        if(r.marker_x!=null && r.marker_y!=null){
          markers[r.boss_id] = { x:r.marker_x, y:r.marker_y };
        }
        if(r.target_time){
          active[r.boss_id] = {
            targetTime: new Date(r.target_time).getTime(),
            startedBy: r.started_by
          };
        }
      });
      return loadCustomBosses(host, seq, db, active, markers);
    }).then(function(v){ settled(); return v; }, function(err){ settled(); throw err; });
  }
  // บอสปกติแก้ในเครื่องก่อนแล้วค่อยบันทึก (เพิ่ม/ลบ/ล้างเวลา/ปักหมุด/แก้เวลา) — ถ้ามีรอบโหลดค้างอยู่ รอบนั้นอ่านข้อมูล
  // ก่อนการแก้นี้ พอจบจะเขียนค่าเก่าทับจอ (บอสที่ลบเด้งกลับ / เวลาที่ล้างกลับมา) และไม่มีอะไรโหลดใหม่ให้
  // → ทิ้งรอบนั้น แล้วโหลดใหม่หลังบันทึกเสร็จ (ได้ทั้งค่าของเราและของเพื่อนที่รอบที่ถูกทิ้งจะพามา)
  // ทุกครั้งที่เรียกต้องจบด้วย bossAfterWrite / bossAfterWriteFailed (นับการบันทึกที่ค้างอยู่)
  function bossLocalWrite(){
    bossWritesInFlight++;
    if(bossDropPendingLoad()) bossLive.reloadAfterWrite = true;
  }
  function bossAfterWriteFailed(err){ bossAfterWrite(null); throw err; }
  // ทิ้งรอบโหลดที่ค้างอยู่ (ถ้ามี) คืน true ถ้าทิ้ง — ผู้เรียกต้องโหลดใหม่เองหลังบันทึกเสร็จ
  function bossDropPendingLoad(){
    if(bossLoadPending > 0){ bossLoadSeq++; return true; }
    return false;
  }
  function supaAddBoss(bossId){
    if(isCustomBossId(bossId)) return customResult(CustomAPI.add(customRef(bossId), activeOwnerId(), TIMERS_SERVER));
    bossLocalWrite();
    return supa.rpc('add_boss_capped', { p_owner: activeOwnerId(), p_boss_id: bossId, p_server_id: TIMERS_SERVER }).then(bossAfterWrite, bossAfterWriteFailed);
  }
  function supaRemoveBoss(bossId){
    if(isCustomBossId(bossId)) return customResult(CustomAPI.remove(customRef(bossId), activeOwnerId(), TIMERS_SERVER));
    bossLocalWrite();
    return supa.from('user_bosses').delete().eq('user_id', activeOwnerId()).eq('boss_id', bossId).then(bossAfterWrite, bossAfterWriteFailed);
  }
  function supaSetBossTime(bossId, targetTime, startedBy){
    if(isCustomBossId(bossId)) return customResult(CustomAPI.setTime(customRef(bossId), activeOwnerId(), TIMERS_SERVER, targetTime==null ? null : new Date(targetTime).toISOString(), startedBy));
    // จุดปักหมุด (marker) เป็นตำแหน่งที่เจอบอสบนแมพ ไม่ผูกกับรอบจับเวลา จึงไม่ล้าง
    // ทิ้งตรงนี้ — แก้/ล้างหมุดแยกต่างหากผ่าน supaSetBossMarker เท่านั้น
    bossLocalWrite();
    return supa.from('user_bosses').update({
      target_time: targetTime==null ? null : new Date(targetTime).toISOString(),
      started_by: targetTime==null ? null : (startedBy||null)
    }).eq('user_id', activeOwnerId()).eq('boss_id', bossId).then(bossAfterWrite, bossAfterWriteFailed);
  }
  function supaSetBossMarker(bossId, x, y){
    if(isCustomBossId(bossId)) return customResult(CustomAPI.marker(customRef(bossId), activeOwnerId(), TIMERS_SERVER, Number(x), Number(y)));
    bossLocalWrite();
    return supa.from('user_bosses').update({ marker_x:x, marker_y:y }).eq('user_id', activeOwnerId()).eq('boss_id', bossId).then(bossAfterWrite, bossAfterWriteFailed);
  }
  // ประวัติการฆ่า+ไอเทมของปาร์ตี้ที่กำลังดูอยู่ — ผูกกับหัวปาร์ตี้เหมือน user_bosses
  // โหลดทีละหน้า (ล่าสุด HISTORY_PAGE รอบ + ปุ่ม "โหลดเก่ากว่านี้") ส่วนตัวเลขรวม/มุมมองตามบอส ให้ฐานข้อมูล
  // คำนวณจากทุกแถว (boss_history_* ใน migration 20260925000500) — เดิมดึงทั้งหมดมานับในเครื่อง พอเกิน
  // 1,000 แถว (ลิมิตของ API) ประวัติเก่าหายและตัวเลขผิด · ถ้าฟังก์ชันยังไม่มีในฐานข้อมูล ถอยไปใช้วิธีเดิม (legacy*)
  var HISTORY_PAGE = 200;
  App.killsHasMore = false; App.killStats = null; App.killStatsRange = null; App.killStatsRangeSince = null; App.killsVersion = 0; App.killsScopeKey = null;
  // ช่วงเวลาของแผงประวัติการล่า (วันนี้ / 7 วัน / 30 วัน / ทั้งหมด) — นับวันตามเวลาไทยแบบเดียวกับ "วันนี้"
  // (7 วัน = วันนี้ + ย้อนหลัง 6 วัน) · บัญชีฟรีที่ไม่ได้ดูปาร์ตี้ถูกล็อกไว้ที่วันนี้ใน renderHistory
  var HUNT_RANGE_DAYS = { today:1, '7d':7, '30d':30 };
  function huntRangeSinceTs(){
    var sel = document.getElementById('historyRange');
    var days = HUNT_RANGE_DAYS[sel ? sel.value : 'all'];
    return days ? todayStartTs() - (days-1)*86400000 : null;
  }
  function loadKills(){
    if(!App.session || !App.session.id){ App.kills = []; App.killsHasMore = false; App.killStats = null; App.killStatsRange = null; App.killStatsRangeSince = null; return Promise.resolve(); }
    return Promise.all([loadKillsForActiveOwner(), loadKillStats(), loadMyLifetimeShare()]).then(function(){ App.killsVersion++; });
  }
  // ปาร์ตี้ถูกล็อก: ฐานข้อมูลไม่ให้ดูประวัติของหัวปาร์ตี้ แต่ไอเทมที่ถูกติ๊กหารให้ฉันยังดูได้ (กติกา 1ก)
  // → ขอขอบเขตของตัวเอง (boss_history_* คืนรอบของฉัน + รอบที่มีไอเทมหารให้ฉัน) และแผงประวัติเป็นแบบดูอย่างเดียว
  function historyScopeArgs(){
    if(isPartyLocked()) return { p_host: App.session.id, p_include_self: false };
    return { p_host: activeOwnerId(), p_include_self: !!App.viewingHostId };
  }
  function historyScopeKey(){ var a = historyScopeArgs(); return a.p_host+'|'+a.p_include_self; }
  function mapKillRow(k){
    return { id:k.id, bossId:k.boss_id, bossName:k.boss_name, ts:new Date(k.killed_at).getTime(), rawKilledAt:k.killed_at,
      serverId:k.server_id || null, hostId:k.host_id || null, killedById:k.killed_by || null, killedBy:k.killer_name || null,
      // เรียงชื่อไอเทมในรอบเดียวกันให้คงที่ (ฐานข้อมูลเรียงตามชื่อมาให้แล้ว เรียงซ้ำกันไว้)
      items:(k.items||[]).map(function(i){
        return { id:i.id, name:i.name, sharedWith:i.shared_with||[], soldAmount:i.sold_amount==null?null:Number(i.sold_amount), soldCurrency:i.sold_currency||'zeny', soldAt:i.sold_at, keptAt:i.kept_at||null };
      }).sort(function(a,b){ return a.name.localeCompare(b.name); }) };
  }
  // before = รายการสุดท้ายที่มีอยู่ (ใช้เวลาดิบจากฐานข้อมูล ไม่ใช่ ts ที่ตัดเหลือมิลลิวินาที กันข้ามแถว)
  function fetchHistoryPage(before, limit){
    var args = historyScopeArgs();
    args.p_limit = limit;
    if(before){ args.p_before = before.rawKilledAt || new Date(before.ts).toISOString(); args.p_before_id = before.id; }
    return withSkewRetry(function(){ return supa.rpc('boss_history_page', args); });
  }
  function loadKillsForActiveOwner(){
    var owner = activeOwnerId(), scopeKey = historyScopeKey();
    // รีโหลด (เช่นมีคนกด MVP) ให้ได้จำนวนเท่าที่โหลดไว้แล้ว ไม่หดกลับเหลือหน้าแรก
    var want = Math.min(1000, Math.max(HISTORY_PAGE, App.killsScopeKey === scopeKey ? App.kills.length : 0));
    return fetchHistoryPage(null, want).then(function(res){
      if(res.error){
        if(res.error.code === 'PGRST202') return legacyLoadKillsForActiveOwner();
        console.error('loadKills', res.error); return;
      }
      if(activeOwnerId() !== owner || historyScopeKey() !== scopeKey) return;
      var rows = (res.data || []).map(mapKillRow);
      var hasMore = rows.length === want;
      // ช่วงเวลาที่เลือกในแผงประวัติ (วันนี้/7/30 วัน) ต้องได้ของครบช่วง — หน้าแรกยังไม่ถึงต้นช่วงก็โหลดต่อ
      // (สูงสุด 5 หน้า เกินนั้นกด "โหลดเก่ากว่านี้" เอง) · "ทั้งหมด" ไม่ต้องโหลดต่อ
      var sinceTs = huntRangeSinceTs(), rounds = 0;
      function more(){
        if(sinceTs == null || !hasMore || rounds >= 5 || !rows.length || rows[rows.length-1].ts < sinceTs) return Promise.resolve();
        rounds++;
        return fetchHistoryPage(rows[rows.length-1], HISTORY_PAGE).then(function(r2){
          if(r2.error){ console.error('loadKills more', r2.error); return; }
          var next = (r2.data || []).map(mapKillRow);
          rows = rows.concat(next);
          hasMore = next.length === HISTORY_PAGE;
          return more();
        });
      }
      return more().then(function(){
        if(activeOwnerId() !== owner || historyScopeKey() !== scopeKey) return;
        App.kills = rows; App.killsHasMore = hasMore; App.killsScopeKey = scopeKey;
      });
    });
  }
  function loadOlderKills(){
    if(!App.killsHasMore || !App.kills.length || App.killsLoadingMore) return Promise.resolve();
    App.killsLoadingMore = true;
    var owner = activeOwnerId(), scopeKey = historyScopeKey();
    return fetchHistoryPage(App.kills[App.kills.length-1], HISTORY_PAGE).then(function(res){
      App.killsLoadingMore = false;
      if(res.error){ toast('โหลดประวัติไม่สำเร็จ: '+res.error.message); return; }
      if(activeOwnerId() !== owner || historyScopeKey() !== scopeKey) return;
      var seen = {}; App.kills.forEach(function(k){ seen[k.id] = true; });
      var data = res.data || [];
      App.kills = App.kills.concat(data.map(mapKillRow).filter(function(k){ return !seen[k.id]; }));
      App.killsHasMore = data.length === HISTORY_PAGE;
    }, function(err){ App.killsLoadingMore = false; toast('โหลดประวัติไม่สำเร็จ'); console.error('loadOlderKills', err); });
  }
  function mapKillStats(d){
    d = d || {};
    return { kills:Number(d.kills)||0, items:Number(d.items)||0, soldCount:Number(d.sold_count)||0,
      sold:{ zeny:Number(d.sold_zeny)||0, baht:Number(d.sold_baht)||0 },
      mineCount:Number(d.mine_count)||0, mine:{ zeny:Number(d.mine_zeny)||0, baht:Number(d.mine_baht)||0 } };
  }
  // ยอดรวมทั้งหมด (การ์ดสรุป) + ยอดตามช่วงเวลาที่เลือกในแผงประวัติ — นับจากทุกแถวในฐานข้อมูล
  // ช่วง "ทั้งหมด" ใช้ยอดรวมตัวเดียวกัน ไม่ต้องถามซ้ำ
  function loadKillStats(){
    var args = historyScopeArgs(), owner = activeOwnerId(), scopeKey = historyScopeKey();
    var sinceTs = huntRangeSinceTs();
    var argsRange = sinceTs == null ? null : Object.assign({}, args, { p_since: new Date(sinceTs).toISOString() });
    return Promise.all([
      withSkewRetry(function(){ return supa.rpc('boss_history_stats', args); }),
      argsRange ? withSkewRetry(function(){ return supa.rpc('boss_history_stats', argsRange); }) : Promise.resolve({ data:null })
    ]).then(function(rs){
      if(activeOwnerId() !== owner || historyScopeKey() !== scopeKey) return;
      var err = rs[0].error || rs[1].error;
      if(err){
        if(err.code !== 'PGRST202') console.error('boss_history_stats', err);
        App.killStats = null; App.killStatsRange = null; App.killStatsRangeSince = null; return;
      }
      App.killStats = mapKillStats(rs[0].data);
      App.killStatsRange = argsRange ? mapKillStats(rs[1].data) : null;
      App.killStatsRangeSince = sinceTs;
    });
  }
  // เปลี่ยนช่วงเวลา / เปิดแผงประวัติ: โหลดรอบเก่าเพิ่มจนครอบคลุมต้นช่วง (สูงสุด 5 หน้า) + ยอดสรุปของช่วงนั้น
  function loadKillsForRange(){
    var sinceTs = huntRangeSinceTs(), rounds = 0;
    function step(){
      var last = App.kills[App.kills.length-1];
      if(sinceTs == null || !App.killsHasMore || !last || last.ts < sinceTs || rounds >= 5) return Promise.resolve();
      rounds++;
      return loadOlderKills().then(step);
    }
    return step();
  }
  function refreshHuntRange(){
    if(!App.session || !App.session.id) return Promise.resolve();
    return Promise.all([loadKillStats(), loadKillsForRange()]).then(loadDepartedSharerNames).then(renderHistory);
  }
  var KILL_SELECT_COLS = 'id, host_id, boss_id, boss_name, killed_at, killed_by, server_id, profiles!killed_by(display_name), kill_items(id, name, shared, shared_with, sold_amount, sold_currency, sold_at, kept_at)';
  function fetchKillsFor(hostId){
    return withSkewRetry(function(){ return supa.from('kills').select(KILL_SELECT_COLS)
      .eq('host_id', hostId).order('killed_at', { ascending:false }).order('created_at', { ascending:false }); });
  }
  // ทุกก้อนที่เคยมีชื่อเราอยู่ใน "ผู้รับส่วนแบ่ง" ของไอเทมที่เคยขาย ไม่ว่าจะเป็นของปาร์ตี้ไหนก็ตาม
  // (แม้ออกจากปาร์ตี้นั้นไปแล้ว — RLS เปิดให้อ่านได้เฉพาะรายการที่มีเอี่ยว ดู migration
  // 20260922000900_kill_share_visible_after_leave.sql) ต้องดึงมารวมในประวัติด้วย ไม่ใช่แค่ไปโผล่
  // ในยอดรวม "ส่วนแบ่งของฉัน" เฉยๆ
  function fetchSharedKills(){
    if(!App.session || !App.session.id) return Promise.resolve({ data:[] });
    return supa.from('kill_items').select('kill_id').contains('shared_with', [App.session.id]).then(function(res){
      if(res.error){ console.error('fetchSharedKills lookup', res.error); return { data:[] }; }
      var ids = Array.from(new Set((res.data||[]).map(function(r){ return r.kill_id; })));
      if(!ids.length) return { data:[] };
      return withSkewRetry(function(){ return supa.from('kills').select(KILL_SELECT_COLS)
        .in('id', ids).order('killed_at', { ascending:false }).order('created_at', { ascending:false }); });
    });
  }
  // สมาชิกปาร์ตี้ (กำลังดูของหัวปาร์ตี้คนอื่นอยู่) ต้องยังเห็นประวัติส่วนตัวของตัวเอง (ก่อนเข้าปาร์ตี้)
  // รวมอยู่ในรายการเดียวกับของปาร์ตี้ด้วย เรียงตามเวลาปนกันไปเลย ไม่แยกเป็นคนละชุด — หัวปาร์ตี้เองไม่ต้อง
  // ดึงซ้ำ เพราะ activeOwnerId() ก็คือตัวเองอยู่แล้ว
  // วิธีเดิม (ดึงทั้งหมด ไม่แบ่งหน้า) — ใช้เฉพาะตอนฐานข้อมูลยังไม่มี boss_history_page
  function legacyLoadKillsForActiveOwner(){
    App.killsHasMore = false;
    var owner = activeOwnerId();
    var jobs = [fetchKillsFor(owner)];
    if(App.viewingHostId && App.session && App.session.id) jobs.push(fetchKillsFor(App.session.id));
    if(App.session && App.session.id) jobs.push(fetchSharedKills());
    return Promise.all(jobs).then(function(results){
      var rows = [], seen = {};
      results.forEach(function(res){
        if(res.error){ console.error('loadKills', res.error); return; }
        (res.data||[]).forEach(function(k){ if(!seen[k.id]){ seen[k.id] = true; rows.push(k); } });
      });
      rows.sort(function(a,b){ return new Date(b.killed_at) - new Date(a.killed_at); });
      App.kills = rows.map(function(k){
        return { id:k.id, bossId:k.boss_id, bossName:k.boss_name, ts:new Date(k.killed_at).getTime(), serverId:k.server_id || null,
          hostId:k.host_id || null,
          killedById:k.killed_by || null,
          killedBy:(k.profiles && k.profiles.display_name) || null,
          // เรียงชื่อไอเทมในรอบเดียวกันให้คงที่ — ไม่งั้นหลังแก้ไขแถวจะสลับที่กัน (DB ไม่รับประกันลำดับ)
          items:(k.kill_items||[]).map(function(i){
            return { id:i.id, name:i.name, sharedWith:i.shared_with||[], soldAmount:i.sold_amount==null?null:Number(i.sold_amount), soldCurrency:i.sold_currency||'zeny', soldAt:i.sold_at, keptAt:i.kept_at||null };
          }).sort(function(a,b){ return a.name.localeCompare(b.name); }) };
      });
    });
  }
  // "ส่วนแบ่งของฉัน" บนการ์ดสถิติ = ยอดสะสมตลอดชีพ ไม่ใช่แค่ของปาร์ตี้ที่กำลังดูอยู่ — ดึงจาก
  // kill_items ตรงๆ ไม่กรอง host_id เลย (RLS เป็นคนคุมว่าเห็นแถวไหนได้บ้าง: ของตัวเอง, ของปาร์ตี้
  // ที่อยู่อยู่ตอนนี้, และของปาร์ตี้เก่าที่เคยได้ส่วนแบ่งแต่ออกไปแล้ว — ดู migration
  // 20260922000900_kill_share_visible_after_leave.sql) แล้วกรองเอาเฉพาะแถวที่ตัวเองมีชื่ออยู่ใน
  // shared_with ฝั่งนี้อีกที
  function loadMyLifetimeShare(){
    if(!App.session || !App.session.id){ App.myLifetimeShare = {zeny:0,baht:0,count:0}; return Promise.resolve(); }
    return withSkewRetry(function(){ return supa.rpc('my_lifetime_share'); }).then(function(res){
      if(res.error){
        if(res.error.code === 'PGRST202') return legacyLoadMyLifetimeShare();
        console.error('my_lifetime_share', res.error); return;
      }
      var d = res.data || {};
      App.myLifetimeShare = { zeny:Number(d.zeny)||0, baht:Number(d.baht)||0, count:Number(d.count)||0 };
    });
  }
  function legacyLoadMyLifetimeShare(){
    return withSkewRetry(function(){ return supa.from('kill_items').select('sold_amount, sold_currency, shared_with').not('sold_amount','is',null); }).then(function(res){
      if(res.error){ console.error('loadMyLifetimeShare', res.error); return; }
      var mine = {zeny:0, baht:0}, count = 0;
      (res.data||[]).forEach(function(r){
        if((r.shared_with||[]).indexOf(App.session.id)===-1) return;
        count++;
        mine[r.sold_currency] += Number(r.sold_amount) / r.shared_with.length;
      });
      App.myLifetimeShare = { zeny:mine.zeny, baht:mine.baht, count:count };
    });
  }
  // ---------- จับเวลาบอส: อัปเดตสดระหว่างสมาชิกปาร์ตี้ / หลายเครื่อง ----------
  // ช่องทางหลัก = Supabase Realtime Broadcast ห้อง "gum100-party-<id หัวปาร์ตี้>": ใครบันทึกอะไรสำเร็จ
  // ส่งแค่สัญญาณ "changed" (ไม่มีข้อมูลในข้อความ) คนอื่นในห้องได้ยินแล้วโหลดใหม่ — จะเห็นอะไรยังคุมด้วย RLS
  // ต่อห้องเฉพาะตอนเปิดหน้าจับเวลาบอส ออกจากหน้าแล้วตัดทิ้ง (ไม่กินโควต้าคนต่อพร้อมกันของ Realtime)
  // ตัวสำรอง = boss_page_state() (จำนวนแถว + เวลาแก้ล่าสุด) เช็คทุก 30 วิ, ตอนกลับมาที่แท็บ, ตอนต่อห้องติด
  // เผื่อสายหลุดหรือพลาดสัญญาณ — ถ้าไม่เปลี่ยนก็ไม่โหลดอะไร
  var bossLive = { channel:null, hostId:null, joined:false, knownState:null, stateHost:null, reloadTimer:null, reloadWhenIdle:false, lastCheck:0 };

  // ล็อกปุ่ม MVP ของบอสตัวที่เพิ่งกด จนบันทึกเสร็จ (ขั้นต่ำ KILL_LOCK_MS) — กดรัว/กดซ้ำไม่สร้างประวัติซ้ำ
  // ล็อกเฉพาะบอสตัวนั้น ตัวอื่นกดได้ปกติ · บันทึกไม่สำเร็จ ปลดล็อกทันทีให้กดใหม่ได้
  // (กันคนละเครื่องกดพร้อมกันอยู่ที่ฐานข้อมูล: record_kill รวมการฆ่าที่ห่างกันไม่เกิน 60 วินาที)
  var KILL_LOCK_MS = 3000;
  var killSaving = {};
  // กด MVP แล้วฐานข้อมูลรวมเข้ารายการเดิม (มีการฆ่าบอสตัวนี้ห่างไม่เกิน 60 วิอยู่แล้ว)
  function killMergedToast(boss, rec, deathTs, items){
    if(!rec || rec.ts === deathTs) return; // รายการใหม่ ไม่ต้องแจ้ง
    var itemsNote = items.length ? ' · เพิ่มไอเทมที่เลือกเข้ารายการเดิมแล้ว' : '';
    if(rec.killedById && rec.killedById !== App.session.id) toast('มีคนในปาร์ตี้บันทึกการฆ่า '+boss.name+' นี้ไปแล้ว'+itemsNote);
    else toast('บันทึกการฆ่า '+boss.name+' นี้ไปแล้ว — เริ่มนับเวลาใหม่'+itemsNote);
  }
  function lockKill(bossId){ killSaving[bossId] = Date.now(); setKillBtnState(bossId); }
  function unlockKill(bossId, failed){
    var startedAt = killSaving[bossId];
    if(!startedAt) return;
    var wait = failed ? 0 : Math.max(0, KILL_LOCK_MS - (Date.now() - startedAt));
    setTimeout(function(){
      if(killSaving[bossId] !== startedAt) return;
      delete killSaving[bossId];
      setKillBtnState(bossId);
    }, wait);
  }
  function setKillBtnState(bossId){
    document.querySelectorAll('#roster .boss-card').forEach(function(card){
      if(card.dataset.boss !== String(bossId)) return;
      var btn = card.querySelector('.bc-kill-btn');
      if(!btn) return;
      var on = !!killSaving[bossId];
      btn.classList.toggle('is-saving', on);
      btn.disabled = on;
      if(on) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
    });
  }
  function bossPageOpen(){ return !!App.session && !App.isGuest && !document.getElementById('view-timers').hidden && !isPartyLocked(); }
  function bossLiveSync(){
    var hostId = bossPageOpen() ? activeOwnerId() : null;
    if(bossLive.hostId === hostId) return;
    bossLiveStop();
    if(!hostId) return;
    var ch = supa.channel('gum100-party-'+hostId, { config: { broadcast: { self:false } } });
    ch.on('broadcast', { event:'changed' }, function(){ bossScheduleReload(); });
    bossLive.channel = ch;
    bossLive.hostId = hostId;
    ch.subscribe(function(status){
      if(bossLive.channel !== ch) return;
      bossLive.joined = status === 'SUBSCRIBED';
      // ต่อติด (ครั้งแรก หรือหลังสายหลุด) → เช็คว่าระหว่างที่ไม่ได้ฟังอยู่ มีใครแก้อะไรไปไหม
      if(status === 'SUBSCRIBED') bossCheckForChanges(true);
    });
  }
  function bossLiveStop(){
    clearTimeout(bossLive.reloadTimer);
    if(bossLive.channel){ try{ supa.removeChannel(bossLive.channel); }catch(e){} }
    bossLive.channel = null;
    bossLive.hostId = null;
    bossLive.joined = false;
  }
  // เรียกหลังบันทึกสำเร็จ: บอกสมาชิกคนอื่นในปาร์ตี้ (และเครื่องอื่นของเราเอง) ให้โหลดใหม่
  function bossNotifyChanged(){
    if(bossLive.channel && bossLive.joined && bossLive.hostId === activeOwnerId()){
      var sent = bossLive.channel.send({ type:'broadcast', event:'changed', payload:{} });
      if(sent && sent.then) sent.then(null, function(){});
    }
    // ของที่เราเพิ่งแก้เอง ไม่ต้องนับเป็น "ของใหม่" ตอนเช็คสำรองรอบถัดไป
    setTimeout(bossRefreshKnownState, 1500);
  }
  function bossAfterWrite(res){
    bossWritesInFlight = Math.max(0, bossWritesInFlight - 1);
    if(res && !res.error) bossNotifyChanged();
    // มีรอบโหลดที่ถูกทิ้ง / อาจอ่านค่าก่อนบันทึก → โหลดใหม่ครั้งเดียวเมื่อการบันทึก "ตัวสุดท้าย" เสร็จ
    // (โหลดก่อนนั้นอาจอ่านแถวของการบันทึกอื่นที่ยังไม่เสร็จ แล้วเขียนค่าเก่าทับจออีก)
    if(bossLive.reloadAfterWrite && bossWritesInFlight === 0){ bossLive.reloadAfterWrite = false; bossScheduleReload(); }
    return res;
  }
  function bossFetchState(hostId){
    if(CustomAPI) return CustomAPI.pageState(hostId);
    return supa.rpc('boss_page_state', { p_host: hostId }).then(function(res){
      if(res.error) throw res.error;
      return JSON.stringify(res.data);
    });
  }
  function bossRefreshKnownState(){
    if(!App.session || App.isGuest) return;
    if(bossLive.customLoadFailed) return; // โหลด Custom ครั้งล่าสุดพลาด — ปล่อยให้รอบเช็คถัดไปโหลดใหม่ (ดู loadCustomBosses)
    var host = activeOwnerId();
    bossFetchState(host).then(function(state){
      if(activeOwnerId() !== host) return;
      bossLive.knownState = state;
      bossLive.stateHost = host;
    }, function(){});
  }
  function bossCheckForChanges(force){
    // เสียงเตือนบอสดังได้ทุกหน้า → เช็คต่อแม้ไม่ได้อยู่หน้าจับเวลาบอส ถ้าเครื่องนี้มีบอสที่จับเวลาอยู่
    // (เดิมเช็คเฉพาะหน้าจับเวลาบอส: อยู่หน้าอื่นแล้วสมาชิกกด MVP/เคลียร์/ปรับเวลา เครื่องนี้เตือนตามเวลาเก่า)
    // ห้องแจ้งเตือนสด (Realtime) ยังต่อเฉพาะหน้าจับเวลาบอสเหมือนเดิม
    if(!App.session || App.isGuest || isPartyLocked() || document.hidden) return;
    if(!bossPageOpen() && !Object.keys(App.active).length) return;
    var now = Date.now();
    if(!force && now - bossLive.lastCheck < 10000) return;
    bossLive.lastCheck = now;
    var host = activeOwnerId();
    bossFetchState(host).then(function(state){
      if(activeOwnerId() !== host) return;
      if(bossLive.stateHost !== host || bossLive.knownState === null || state !== bossLive.knownState) bossScheduleReload();
    }, function(err){ console.warn('boss_page_state', err); });
  }
  function bossScheduleReload(){
    clearTimeout(bossLive.reloadTimer);
    bossLive.reloadTimer = setTimeout(bossReloadNow, 300);
  }
  // นับเฉพาะช่องที่การโหลดใหม่วาดทับจริง (ช่องเวลาตายใน #roster · ช่องยอดขาย/สกุลเงินใน #historyList)
  // ช่องอื่น (ค้นหาบอส, แถบเสียง, ตั้งค่า Discord, ช่วงเวลาประวัติ) ไม่ถูกวาดทับ — โฟกัสค้างไว้ต้องไม่กั้นการอัปเดตสด
  function bossTypingInPage(){
    var a = document.activeElement;
    return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest && a.closest('#roster, #historyList'));
  }
  function bossReloadNow(){
    if(!App.session || App.isGuest) return;
    // กำลังพิมพ์ในหน้าจับเวลาบอส (เช่นกรอกเวลาเอง) → รอพิมพ์เสร็จก่อนค่อยวาดใหม่ ไม่งั้นช่องที่พิมพ์อยู่หาย
    if(bossTypingInPage()){ bossLive.reloadWhenIdle = true; return; }
    var host = activeOwnerId();
    // อ่านสถานะก่อนตัวข้อมูล: ถ้ามีคนแก้แทรกระหว่างโหลด รอบเช็คถัดไปจะเห็นว่าไม่ตรงแล้วโหลดใหม่
    return bossFetchState(host).then(function(state){
      bossLive.knownState = state;
      bossLive.stateHost = host;
    }, function(){}).then(function(){
      // แผงประวัติเปิดอยู่ → โหลดรายชื่อ/ช่วงเวลาสมาชิกปาร์ตี้ใหม่ด้วย (มีคนเข้า/ออกระหว่างเปิดแผงค้างไว้
      // ไอเทมใหม่ต้องติ๊กหารคนที่เพิ่งเข้าได้ และไม่ให้ติ๊กคนที่ออกไปแล้ว) + ชื่อคนหารที่ออกไปแล้ว
      var histOpen = !document.getElementById('historyOverlay').hidden;
      return Promise.all([ loadUserBosses(), loadKills(), histOpen ? loadPartyRoster() : null ]);
    }).then(function(){
      if(!App.session || activeOwnerId() !== host) return;
      renderRoster();
      renderStats();
      updatePartyPanelSummary();
      var ov = document.getElementById('historyOverlay');
      if(ov.hidden) return;
      return loadDepartedSharerNames().then(function(){
        if(App.session && activeOwnerId() === host && !ov.hidden) renderHistory();
      });
    });
  }
  document.addEventListener('focusout', function(){
    if(!bossLive.reloadWhenIdle) return;
    setTimeout(function(){
      if(!bossLive.reloadWhenIdle || bossTypingInPage()) return;
      bossLive.reloadWhenIdle = false;
      bossScheduleReload();
    }, 50);
  });
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) bossCheckForChanges(); });
  window.addEventListener('focus', function(){ bossCheckForChanges(); });
  setInterval(function(){ if(!document.hidden) bossCheckForChanges(); }, 30000);
  function historyAvatarHtml(bossId, bossName){
    var b = CATALOG.filter(function(c){ return String(c.id)===String(bossId); })[0];
    return '<div class="log-avatar">'+(b ? bossAvatarHtml(b) : escapeHtml((bossName||'').charAt(0)))+'</div>';
  }
  // ระหว่างแก้รายการฟาร์มเก่า (editingFarmId) ต้นทุน/เรท/ชื่อแผนที่ของเซิร์ฟนั้นในหน่วยความจำเป็นค่าของรายการที่แก้ (ฟอร์ม)
  // ของที่บันทึกลงเครื่อง/ส่งขึ้นคลาวด์ต้องยังเป็น "ชุดปัจจุบัน" (ตัวสำรอง farmEditCostBackup) — ตัวนี้คืนก้อนที่ใช้บันทึก
  // (เดิมบันทึกค่าของฟอร์มทับทันที ปิดแท็บ/รีเฟรชระหว่างแก้ = ชุดปัจจุบันหายถาวรทุกเครื่อง) · เซิร์ฟอื่นบันทึกตามปกติ
  // ใช้ทั้งใน save* และ CLOUD_KV (ตัวส่งขึ้นคลาวด์/ตัวดึงคลาวด์อ่านค่าในเครื่องผ่าน CLOUD_KV) ค่าของฟอร์มจึงไม่หลุดออกไปทางไหนเลย
  function farmEditSavedMap(map, field){
    if(!editingFarmId || !farmEditCostBackup) return map;
    var out = Object.assign({}, map), v = farmEditCostBackup[field];
    if(v === undefined) delete out[farmEditCostBackup.serverId]; else out[farmEditCostBackup.serverId] = v;
    return out;
  }
  function saveFarmCostItems(){ persist(App.keys.farmCostItems, CLOUD_KV.farmCostItems()); cloudQueueKV('farmCostItems'); }
  // ไอเทมหายาก: จำชื่อ/ราคา/สกุลเงิน (+จำนวนที่กำลังกรอก) แยกตามเซิร์ฟ เหมือนรายการต้นทุน (ผู้ใช้ขอ 15 ต.ค. 2569 — เดิมล้างทุกรอบ ต้องพิมพ์ใหม่)
  // ฟอร์ม (farmRareItemRows) = ของเซิร์ฟที่เลือกอยู่ · ระหว่างแก้รายการเก่า ฟอร์มเป็นของรายการนั้น → ไม่บันทึกทับรายการที่จำไว้
  function saveFarmRareItems(){
    if(editingFarmId || !App.farmServerId) return;
    App.farmRareItems[App.farmServerId] = farmRareItemRows.map(function(r){
      return { id:r.id, name:r.name||'', price:r.price==null ? '' : r.price, qty:r.qty==null ? '' : r.qty, currency:r.currency||'zeny' };
    });
    persist(App.keys.farmRareItems, App.farmRareItems);
    cloudQueueKV('farmRareItems');
  }
  // ใส่รายการที่จำไว้ของเซิร์ฟนี้ลงฟอร์ม (ยังไม่มี = แถวว่าง 1 แถว)
  function farmRareLoadForServer(sid){
    var saved = (sid && App.farmRareItems && Array.isArray(App.farmRareItems[sid])) ? App.farmRareItems[sid] : [];
    farmRareItemRows = saved.length
      ? saved.map(function(r){ return { id:r.id||uid(), name:r.name||'', price:r.price==null ? '' : r.price, qty:r.qty==null ? '' : r.qty, currency:r.currency||'zeny' }; })
      : [{ id:uid(), name:'', price:'', qty:'', currency:'zeny' }];
  }
  // จำนวนไอเทมหายากของแถว: ว่าง = 1 (เหมือนเดิม) · 0 = รอบนี้ไม่ดรอป ไม่นับ (หลังบันทึก ระบบตั้งเป็น 0 ให้)
  function farmRareQty(r){
    var raw = r && r.qty, q = parseFloat(raw);
    if(raw === '' || raw == null || isNaN(q)) return 1;
    return Math.max(0, q);
  }
  function saveFarmLog(){ persist(App.keys.farmLog, App.farmLog); cloudQueueEntries('farm'); }
  function saveFarmServer(){ persist(App.keys.farmServer, App.farmServerId); cloudQueueKV('farmServer'); }
  function saveFarmExchangeRates(){ persist(App.keys.farmExRate, CLOUD_KV.farmExRate()); cloudQueueKV('farmExRate'); }
  function saveFarmMapNames(){ persist(App.keys.farmMapNames, CLOUD_KV.farmMapNames()); cloudQueueKV('farmMapNames'); }
  // ดึงข้อมูลคลาวด์ระหว่างแก้รายการฟาร์ม (cloudApply): ค่าที่โหลดมาคือ "ชุดปัจจุบัน" ตัวล่าสุด → เก็บเป็นตัวสำรองที่จะคืนตอนจบการแก้
  // แล้วใส่ค่าในฟอร์มกลับ ไม่งั้นฟอร์มที่กำลังแก้ถูกแทนด้วยชุดปัจจุบัน แล้วกดบันทึกการแก้ไขได้ค่าผิดลงรายการ
  // (เรียกทันทีหลัง loadUserData — ก่อนบันทึกลงเครื่อง/จำ snapshot ซึ่งอ่านผ่าน CLOUD_KV แล้วได้ตัวสำรองตัวใหม่นี้)
  function farmEditHoldValues(){
    if(!editingFarmId || !farmEditCostBackup) return null;
    var sid = farmEditCostBackup.serverId;
    return { sid:sid, rows:App.farmCostItems[sid], rate:App.farmExchangeRates[sid], map:App.farmMapNames[sid] };
  }
  function farmEditReapply(keep){
    if(!keep || !editingFarmId || !farmEditCostBackup || farmEditCostBackup.serverId !== keep.sid) return;
    farmEditCostBackup.rows = farmSnapshotCostRows(keep.sid);
    farmEditCostBackup.exchangeRate = App.farmExchangeRates[keep.sid];
    farmEditCostBackup.mapName = App.farmMapNames[keep.sid];
    App.farmCostItems[keep.sid] = keep.rows;
    App.farmExchangeRates[keep.sid] = keep.rate;
    App.farmMapNames[keep.sid] = keep.map;
  }

  // ---------- audio ----------
  var actx = null;
  var BOSS_SOUND_SETTINGS_KEY = 'gum100:bossSoundSettings';
  var bossSound = (function(){
    var saved = store(BOSS_SOUND_SETTINGS_KEY, {});
    var volume = Math.max(0, Math.min(100, Number(saved.volume)));
    if(!isFinite(volume)) volume = 80;
    var lastVolume = Math.max(1, Math.min(100, Number(saved.lastVolume)));
    if(!isFinite(lastVolume)) lastVolume = volume > 0 ? volume : 80;
    return { enabled:saved.enabled !== false && volume > 0, volume:volume, lastVolume:lastVolume };
  })();
  function saveBossSound(){ persist(BOSS_SOUND_SETTINGS_KEY, bossSound); }
  function bossSoundAudible(){ return bossSound.enabled && bossSound.volume > 0; }
  function bossSoundIcon(muted){
    return muted
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m19 9-6 6M13 9l6 6"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  }
  function renderBossSoundControl(){
    var toggle = document.getElementById('bossSoundToggle');
    var enabled = document.getElementById('bossSoundEnable');
    var volume = document.getElementById('bossSoundVolume');
    var output = document.getElementById('bossSoundVolumeOutput');
    if(!toggle || !enabled || !volume || !output) return;
    var muted = !bossSoundAudible();
    toggle.innerHTML = bossSoundIcon(muted);
    toggle.classList.toggle('is-muted', muted);
    toggle.setAttribute('aria-pressed', String(!muted));
    toggle.setAttribute('aria-label', muted ? 'เปิดเสียงแจ้งเตือน' : 'ปิดเสียงแจ้งเตือน');
    toggle.title = muted ? 'ปิดเสียงอยู่' : 'เสียงแจ้งเตือน';
    enabled.checked = !muted;
    volume.value = bossSound.volume;
    output.textContent = bossSound.volume+'%';
  }
  function closeBossSoundPopover(){
    var popover = document.getElementById('bossSoundPopover');
    var menu = document.getElementById('bossSoundMenuToggle');
    if(popover) popover.hidden = true;
    if(menu) menu.setAttribute('aria-expanded','false');
  }
  function initBossSoundControl(){
    var control = document.getElementById('bossSoundControl');
    var toggle = document.getElementById('bossSoundToggle');
    var menu = document.getElementById('bossSoundMenuToggle');
    var popover = document.getElementById('bossSoundPopover');
    var enabled = document.getElementById('bossSoundEnable');
    var volume = document.getElementById('bossSoundVolume');
    var bellPreview = document.getElementById('bossSoundBellPreview');
    if(!control || !toggle || !menu || !popover || !enabled || !volume || !bellPreview) return;
    renderBossSoundControl();
    toggle.addEventListener('click', function(){
      if(bossSoundAudible()) bossSound.enabled = false;
      else { bossSound.enabled = true; if(bossSound.volume <= 0) bossSound.volume = bossSound.lastVolume || 80; }
      saveBossSound(); renderBossSoundControl();
    });
    menu.addEventListener('click', function(){
      var opening = popover.hidden;
      popover.hidden = !opening;
      menu.setAttribute('aria-expanded', String(opening));
    });
    enabled.addEventListener('change', function(){
      bossSound.enabled = enabled.checked;
      if(bossSound.enabled && bossSound.volume <= 0) bossSound.volume = bossSound.lastVolume || 80;
      saveBossSound(); renderBossSoundControl();
    });
    volume.addEventListener('input', function(){
      bossSound.volume = Math.max(0, Math.min(100, Number(volume.value)));
      if(bossSound.volume > 0){ bossSound.lastVolume = bossSound.volume; bossSound.enabled = true; }
      else bossSound.enabled = false;
      saveBossSound(); renderBossSoundControl();
    });
    bellPreview.addEventListener('click', function(){ playBellPreview(); });
    document.addEventListener('click', function(e){ if(!e.target.closest('#bossSoundControl')) closeBossSoundPopover(); });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape') closeBossSoundPopover(); });
  }
  function unlockAudio(){
    try{
      actx = actx || new (window.AudioContext||window.webkitAudioContext)();
      if(actx.state==='suspended') actx.resume().catch(function(){});
    }catch(e){}
  }
  function unlockAudioOnGesture(){ if(!audioReady()) unlockAudio(); }
  ['pointerdown','touchend','click','keydown'].forEach(function(ev){ document.addEventListener(ev, unlockAudioOnGesture, {passive:true}); });
  // คืน true = จัดการแล้ว (ดังแล้ว หรือผู้ใช้ปิดเสียงเอง) · false = เบราว์เซอร์ยังไม่ให้เล่นเสียง (ยังไม่ได้แตะหน้าเว็บ)
  // → ผู้เรียกเก็บการเตือนไว้ก่อน แตะหน้าเว็บเมื่อไรก็ดังในวินาทีถัดไป (ถ้าบอสยังไม่เกิด)
  function beep(){
    try{
      if(!bossSoundAudible()) return true;
      if(!audioReady()){ unlockAudio(); return false; }
      playBellSound(3);
    }catch(e){}
    return true;
  }
  function audioReady(){ return !!actx && actx.state === 'running'; }
  // ป้าย "แตะหน้าเว็บเพื่อเปิดเสียง" ในหน้าจับเวลาบอส: เปิดเสียงไว้ แต่เบราว์เซอร์ยังไม่ให้เล่น
  function updateSoundLockHint(){
    var el = document.getElementById('bossSoundLockHint');
    if(!el) return;
    var show = !!(App.session && App.session.id) && bossSoundAudible() && !audioReady();
    if(el.hidden === show) el.hidden = !show;
  }
  function playBellSound(seconds){
    try{
      var volume = Math.max(0.02, bossSound.volume/100), repeats = Math.max(1, Math.ceil(seconds/.72));
      actx = actx || new (window.AudioContext||window.webkitAudioContext)();
      if(actx.state==='suspended') actx.resume().catch(function(){});
      for(var hit=0;hit<repeats;hit++) [1318.5, 1661.2, 2093].forEach(function(freq, index){
        var o = actx.createOscillator(), g = actx.createGain(), start = actx.currentTime + hit*.72 + index*.035;
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(0.075*volume/(index+1), start+.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start+.62);
        o.connect(g); g.connect(actx.destination); o.start(start); o.stop(start+.67);
      });
    }catch(e){}
  }
  function playBellPreview(){ playBellSound(1); }
  initBossSoundControl();

  // ---------- map svg ----------
  function mapSVG(type){
    if(type==='grid'){
      var cells = '';
      var colors = ['#5b6a8b','#5a8b6f','#8b5a5a','#5b7c9b','#8b7c5a'];
      for(var r=0;r<3;r++){ for(var c=0;c<4;c++){
        var col = colors[(r*4+c)%colors.length];
        cells += '<rect x="'+(c*25)+'" y="'+(r*33.3)+'" width="23" height="31" rx="2" fill="'+col+'" opacity="0.55"/>';
      }}
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100" fill="var(--surface-2)"/>'+cells+'<g stroke="#c34fd2" stroke-width="0.8" opacity="0.55">'+
        '<line x1="0" y1="33.3" x2="100" y2="33.3"/><line x1="0" y1="66.6" x2="100" y2="66.6"/>'+
        '<line x1="25" y1="0" x2="25" y2="100"/><line x1="50" y1="0" x2="50" y2="100"/><line x1="75" y1="0" x2="75" y2="100"/></g></svg>';
    }
    if(type==='cave'){
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100" fill="var(--surface-2)"/>'+
        '<path d="M10 20 L35 20 L35 45 L65 45 L65 20 L90 20 L90 55 L55 55 L55 80 L20 80 L20 55 L10 55 Z" fill="none" stroke="#7c8aa3" stroke-width="6" stroke-linejoin="round"/></svg>';
    }
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100" fill="var(--surface-2)"/>'+
      '<rect x="6" y="6" width="88" height="88" fill="none" stroke="#6b7086" stroke-width="1.2"/></svg>';
  }

  // ---------- state helpers ----------
  function timerState(remaining){
    // ใช้ targetTime จริงเสมอ: เมื่อถึงเวลาเกิดแล้วให้คงสถานะแดงจนกว่าจะฆ่าบอสใหม่
    if(remaining<=0) return 'overdue';
    if(remaining<=300000) return 'warning';
    return 'normal';
  }

  function itemChip(boss, it){
    var selected = (App.pendingItems[boss.id]||[]).indexOf(it) !== -1;
    var url = itemImageUrl(it);
    var box = url
      ? '<span class="dot has-img"><img src="'+url.replace(/"/g,'&quot;')+'" alt=""></span>'
      : '<span class="dot">'+(selected?'✓':'')+'</span>';
    return '<button type="button" class="item-chip'+(selected?' selected':'')+'" data-boss="'+boss.id+'" data-item="'+escapeHtml(it)+'">'+
      box+escapeHtml(it)+'</button>';
  }

  // ---------- rendering ----------
  function renderRoster(){
    var guestView = !App.session || !App.session.id;
    if(guestView && !App.isGuest) return;
    // ผู้เยี่ยมชม (ยังไม่ล็อกอิน): โชว์การ์ด Baphomet 1 ใบเป็นตัวอย่าง — กดอะไรก็เด้ง login (guestBlock) ไม่ใช่ข้อมูลของใครและไม่เก็บอะไรไว้
    var guestDemo = guestView ? (CATALOG.filter(function(c){ return c.id==='baphomet'; })[0] || null) : null;
    var root = document.getElementById('roster');
    if(guestView && !guestDemo){ root.innerHTML = ''; return; }
    var now = Date.now();
    var rows = guestDemo ? [{ boss:guestDemo, act:null }] : App.db.map(function(boss){ return { boss:boss, act: App.active[boss.id] || null }; });

    var activeRows = rows.filter(function(r){ return r.act; }).sort(function(a,b){ return a.act.targetTime - b.act.targetTime; });
    var idleRows = rows.filter(function(r){ return !r.act; });
    var ordered = activeRows.concat(idleRows);

    if(!ordered.length){
      root.innerHTML = '<p class="empty-note">ยังไม่มีบอสในรายการ — ค้นหาจากช่องด้านบนแล้วกด "+ เพิ่ม"</p>';
      return;
    }

    // สมาชิกปาร์ตี้แพ็กฟรี = ดูอย่างเดียว: ไม่มีปุ่ม × / เคลียร์เวลา · ช่องเวลาตายกับหมุดแผนที่กดไม่ได้
    // (ฐานข้อมูลกันจริงด้วย — user_bosses / ฟังก์ชันบอส Custom ต้องมีแพ็กจับเวลาบอส)
    var viewOnly = !guestView && isFreePartyMember();
    root.innerHTML = ordered.map(function(r, idx){
      var boss = r.boss, act = r.act;
      var rankHtml = act ? '<div class="bc-rank">'+(activeRows.indexOf(r)+1)+'</div>' : '<div class="bc-dot"></div>';
      var remaining = act ? act.targetTime - now : null;
      var st = act ? timerState(remaining) : null;
      var timeHtml, subHtml, delayHtml = '';
      if(act){
        timeHtml = '<div class="bc-time mono state-'+st+'" data-time>'+(st==='overdue' ? fmtDuration(remaining).replace(/^\+/,'') : fmtDuration(remaining))+'</div>';
        var approxMin = Math.max(0, Math.ceil(remaining/60000));
        subHtml = '<div class="bc-time-sub" data-sub>'+(remaining>0 ? 'อีก ~'+approxMin+' นาที' : 'เกิดมาแล้ว')+'</div>';
        // ปุ่มนี้โผล่ทุกครั้งที่มีการจับเวลาอยู่ (ไม่ใช่แค่ตอนแก้เวลาตายเอง) เพราะเป็น
        // ปุ่ม "เคลียร์เวลา" ทั่วไป ไว้ล้างรอบที่กำลังจับอยู่ กลับไปเป็นยังไม่ได้ฆ่า
        if(!viewOnly) delayHtml = '<button type="button" class="bc-delay-pill" data-action="clear-time" title="ล้างเวลาที่จับอยู่ กลับไปเป็นยังไม่ได้ฆ่า">⏱ เคลียร์เวลา</button>';
      } else {
        timeHtml = '<div class="bc-time idle">—</div>';
        subHtml = '<div class="bc-time-sub">ยังไม่ได้ฆ่า</div>';
      }
      var killedByHtml = (act && act.startedBy) ? '<div class="bc-killedby">🏹 ฆ่าโดย '+escapeHtml(act.startedBy)+'</div>' : '';
      var metaLine ='เกิดใหม่ทุก '+boss.minutes+' นาที • '+escapeHtml(boss.loc) + (act ? ' • เกิดเวลา '+fmtClock(act.targetTime) : '');

      var shake = act && st==='overdue' && remaining <= 0 && remaining >= -600000;
      return '<div class="boss-card'+(st==='warning'?' state-warning':'')+(st==='overdue'?' state-spawn':'')+(shake?' state-shake':'')+'" data-boss="'+boss.id+'">'+
        '<div class="bc-row">'+
          '<div class="bc-left">'+
            rankHtml+
            '<div class="bc-avatar">'+bossAvatarHtml(boss)+'</div>'+
            '<div class="bc-main"><div class="bc-title">'+escapeHtml(boss.name)+(boss.custom ? ' <span class="custom-boss-badge">Custom</span>' : '')+'</div><div class="bc-sub">'+metaLine+'</div>'+killedByHtml+'</div>'+
          '</div>'+
          '<div class="bc-map'+(viewOnly ? ' bc-map-readonly' : '')+'" data-map>'+bossMapHtml(boss)+(App.markers[boss.id] ? '<div class="bc-pin" style="left:'+App.markers[boss.id].x+'%;top:'+App.markers[boss.id].y+'%"></div>' : '')+'</div>'+
          '<div class="bc-right">'+
          '<div class="bc-time-col"><div class="bc-time-block">'+timeHtml+subHtml+'</div>'+delayHtml+'</div>'+
          '<input class="bc-input" type="text" inputmode="decimal" placeholder="เวลาหลุม" data-minutes'+(viewOnly ? ' disabled title="แพ็กเกจฟรี เข้าร่วมปาร์ตี้ เยี่ยมชมเท่านั้น"' : ' title="ระบุเวลาที่บอสตายจริง เช่น 14.35 หรือ 1435 (ถ้าไม่ตรงกับตอนนี้)"')+'>'+
          '<div>'+
          '<button type="button" class="bc-kill-btn bc-kill-btn-img'+(viewOnly ? '' : ' has-caption')+(killSaving[boss.id] ? ' is-saving" disabled aria-busy="true' : '')+'" data-action="kill" title="ตายแล้ว" aria-label="ตายแล้ว"><img src="data:image/png;base64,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" alt="ตายแล้ว">'+(viewOnly ? '' : '<span class="bc-kill-caption">กดเมื่อตาย</span>')+'</button></div>'+
          (viewOnly ? '' : '<button class="bc-close" data-action="remove" title="เอาออกจากรายการ">'+
            '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M18 6L6 18M6 6l12 12"/></svg></button>')+
          '</div>'+
        '</div>'+
        '<div class="bc-items"><span class="bc-items-label">ไอเทมที่ดรอป</span>'+boss.items.map(function(it){ return itemChip(boss, it); }).join('')+'</div>'+
        (boss.custom && boss.ownerId===App.session.id && activeOwnerId()===App.session.id ? '<div class="custom-boss-actions"><button class="btn btn-ghost btn-sm" data-action="custom-edit">แก้ไข</button><button class="btn btn-ghost btn-sm" data-action="custom-archive">ลบออก</button></div>' : '')+
      '</div>';
    }).join('') + (guestDemo ? '<p style="margin:.7rem 0 0;text-align:center;font-size:.82rem;color:var(--text-dim)">ตัวอย่างการ์ดบอส — เข้าสู่ระบบเพื่อเริ่มจับเวลาบอสของคุณ</p>' : '');
  }

  function tickTimers(){
    if(!App.session || !App.session.id) return;
    document.querySelectorAll('.boss-card').forEach(function(card){
      var bossId = card.dataset.boss;
      var act = App.active[bossId];
      if(!act) return;
      // เวลาเกิดเปลี่ยน (รอบใหม่ ไม่ว่าจะกดจากเครื่องนี้หรือสมาชิกคนอื่น) → เริ่มนับเตือนใหม่
      // ไม่งั้นบอสเกิดเร็ว (≤5 นาที) จะไม่เคยเข้าสถานะ normal ให้รีเซ็ต แล้วไม่ดังอีกเลยจนรีเฟรชหน้า
      if(fired.target[bossId] !== act.targetTime){ fired.target[bossId] = act.targetTime; fired.warn[bossId] = false; fired.threeMin[bossId] = false; }
      var remaining = act.targetTime - Date.now();
      var st = timerState(remaining);
      var timeEl = card.querySelector('[data-time]');
      var subEl = card.querySelector('[data-sub]');
      if(timeEl){ timeEl.className = 'bc-time mono state-'+st; timeEl.textContent = st==='overdue' ? fmtDuration(remaining).replace(/^\+/,'') : fmtDuration(remaining); }
      if(subEl){ subEl.textContent = remaining>0 ? 'อีก ~'+Math.max(0,Math.ceil(remaining/60000))+' นาที' : 'เกิดมาแล้ว'; }
      card.classList.toggle('state-warning', st==='warning');
      card.classList.toggle('state-spawn', st==='overdue');
      card.classList.toggle('state-shake', st==='overdue' && remaining <= 0 && remaining >= -600000);
      card.classList.remove('state-critical','state-overdue');

      if(st==='warning' && !fired.warn[bossId]){
        fired.warn[bossId] = true;
        card.classList.add('shake');
        setTimeout(function(){ card.classList.remove('shake'); }, 550);
      }
      // แจ้งเสียงหนึ่งครั้งเมื่อเข้าสู่ช่วง 3 นาทีก่อนบอสเกิด โดยไม่เปลี่ยนสี warning ของ UI
      // ยังไม่ได้แตะหน้าเว็บ (เบราว์เซอร์กันเสียง) = ยังไม่นับว่าเตือนแล้ว — ดังทันทีที่แตะ ถ้าบอสยังไม่เกิด
      if(remaining>0 && remaining<=180000 && !fired.threeMin[bossId]){
        if(beep()) fired.threeMin[bossId] = true;
      }
      if(st==='normal'){ fired.warn[bossId]=false; fired.threeMin[bossId]=false; }
    });
  }

  function computeStats(){
    if(App.killStats){
      var ks = App.killStats;
      return { totalKills:ks.kills, totalItems:ks.items, soldCount:ks.soldCount, sold:ks.sold, mineCount:ks.mineCount, mine:ks.mine };
    }
    var totalKills = App.kills.length;
    var totalItems = App.kills.reduce(function(s,l){ return s + l.items.length; }, 0);
    var allLootRows = [];
    App.kills.forEach(function(k){ k.items.forEach(function(it){ allLootRows.push({ kill:k, item:it }); }); });
    var loot = computeLootTotals(allLootRows);
    return { totalKills:totalKills, totalItems:totalItems, soldCount:loot.soldCount, sold:loot.sold, mineCount:loot.mineCount, mine:loot.mine };
  }

  function statAmountLines(amount){
    return '<span>'+fmtNum(Math.round(amount.zeny || 0))+' Z</span><span>'+fmtNum(Math.round(amount.baht || 0))+' ฿</span>';
  }

  function renderStats(){
    if(!App.session || !App.session.id) return;
    var s = computeStats();
    document.getElementById('statTotalKills').textContent = s.totalKills;
    document.getElementById('statTotalItems').textContent = s.totalItems;
    document.getElementById('statItemsSold').textContent = s.soldCount;
    document.getElementById('statItemsSoldAmount').innerHTML = statAmountLines(s.sold);
    // ยอดสะสมตลอดชีพ (ทุกปาร์ตี้ที่เคยเข้าร่วม รวมปาร์ตี้ที่ออกไปแล้ว) — ไม่ใช่แค่ของ App.kills
    // ที่สโคปตามบัญชี/ปาร์ตี้ที่กำลังดูอยู่ (ดู loadMyLifetimeShare)
    document.getElementById('statMyShare').textContent = App.myLifetimeShare.count;
    document.getElementById('statMyShareAmount').innerHTML = statAmountLines(App.myLifetimeShare);
    // รูปล่าสุดในการ์ด: การ์ด "ฆ่า" = บอสที่กดฆ่าล่าสุด, การ์ด "ไอเทม" = ไอเทมชิ้นล่าสุด — มีรูปในหลังบ้านถึงจะโชว์ ไม่มีก็ซ่อนช่อง
    var sorted = App.kills.slice().sort(function(a,b){ return b.ts-a.ts; });
    setStatThumb('thumbTotalKills', latestBossThumb(sorted));
    setStatThumb('thumbTotalItems', latestItemThumb(sorted));
  }
  function latestBossThumb(kills){
    if(!kills.length) return null;
    var k = kills[0];
    var b = CATALOG.filter(function(c){ return String(c.id)===String(k.bossId); })[0];
    return (b && b.imageUrl) ? { url:b.imageUrl, title:k.bossName } : null;
  }
  function latestItemThumb(kills){
    var k = kills.filter(function(x){ return x.items.length>0; })[0];
    if(!k) return null;
    for(var i=0;i<k.items.length;i++){
      var url = itemImageUrl(k.items[i].name);
      if(url) return { url:url, title:k.items[i].name };
    }
    return null;
  }
  function setStatThumb(id, t){
    var el = document.getElementById(id);
    var q = function(s){ return String(s).replace(/"/g,'&quot;'); };
    el.hidden = !t;
    el.innerHTML = t ? '<img src="'+q(t.url)+'" alt="'+q(t.title)+'" title="ล่าสุด: '+q(t.title)+'">' : '';
  }

  function renderGuestChip(){
    document.getElementById('userMenu').hidden = true;
    document.getElementById('guestAuthButtons').hidden = false;
    document.getElementById('pointsValue').textContent = '0';
  }
  function userPackageChipInfo(profile){
    var now = Date.now();
    var rows = settingsPackageRows(profile, now);
    var plan = rows[0] || {name:'ฟรี',expiry:0};
    // บัญชีรุ่นเดิมที่ยังมีวันหมดอายุรวม แต่ไม่มีข้อมูลแพ็กเกจแยก
    var legacyExpiry = new Date((profile && profile.expires_at)||0).getTime() || 0;
    if(!plan.expiry && legacyExpiry > now && !isNoExpiry(legacyExpiry)) plan = {name:'แพ็กเกจสมาชิก',expiry:legacyExpiry};
    if(!plan.expiry && profile && (profile.role==='admin' || profile.legacy_unlimited)) plan = {name:'4 in 1 — ครบทั้ง 4 ระบบ',expiry:0};
    // มีหลายแพ็กเกจพร้อมกัน (เช่น จับเวลาบอส + 1 in 1): ป้ายโชว์ตัวแรก + "+N" และรายชื่อทั้งหมดอยู่ใน tooltip
    if(plan===rows[0] && plan.expiry && rows.length>1){
      plan = {name:plan.name, expiry:plan.expiry, extra:rows.length-1,
        all:rows.map(function(r){ return r.name+' — หมดอายุ '+fmtDate(r.expiry); })};
    }
    return plan;
  }
  function packageTimeText(expiry){
    if(!expiry) return 'ใช้งานได้ไม่จำกัด';
    var remaining = Math.max(0, expiry-Date.now());
    return 'เหลือ '+Math.floor(remaining/86400000)+' วัน '+(Math.floor(remaining/3600000)%24)+' ชม.';
  }
  function renderUser(){
    renderSettingsPackages();
    if(App.isGuest){ renderGuestChip(); return; }
    document.getElementById('userMenu').hidden = false;
    document.getElementById('guestAuthButtons').hidden = true;
    var acc = App.profile;
    if(!acc) return;
    var name = acc.display_name || '';
    document.getElementById('userAvatar').textContent = name.trim().charAt(0).toUpperCase();
    document.getElementById('userName').textContent = name;
    document.getElementById('pointsValue').textContent = fmtNum(acc.points||0);
    var pill = document.getElementById('userPill');
    var expiry = document.getElementById('userExpiry');
    var packageInfo = userPackageChipInfo(acc);
    var remaining = packageInfo.expiry ? packageInfo.expiry-Date.now() : 0;
    var soon = packageInfo.expiry && remaining <= 7*86400000;
    pill.textContent = (packageInfo.expiry ? packageInfo.name : (packageInfo.name==='ฟรี' ? 'แพ็กเกจฟรี' : packageInfo.name)) + (packageInfo.extra ? ' +'+packageInfo.extra : '');
    pill.title = packageInfo.all ? packageInfo.all.join('\n') : '';
    pill.className = 'membership-pill '+(soon?'soon':packageInfo.expiry?'ok':'neutral');
    expiry.textContent = packageInfo.expiry ? packageTimeText(packageInfo.expiry) : 'ใช้งานได้ไม่จำกัด';
    expiry.className = 'membership-time'+(soon?' soon':'');
    renderExpiryState();
    renderPartyLock(); // แพ็กเกจเปลี่ยน (ต่ออายุ/หมดอายุ) → ปลด/ล็อกหน้าจับเวลาบอสของสมาชิกที่เข้าปาร์ตี้ฟรี
    renderPartyNote(); // หัวปาร์ตี้: แพ็กหมด = ปาร์ตี้ถูกล็อก / ใกล้หมด
  }

  // โทเค็นที่เพิ่งต่ออายุอาจถูกเซิร์ฟเวอร์ปฏิเสธชั่วคราว (นาฬิกาเหลื่อมกันไม่กี่วินาที → PGRST303)
  // ลองใหม่อีก 1 ครั้งหลังรอสั้นๆ กันข้อมูลหลักโหลดไม่ขึ้นตอนเปิดแอป
  function withSkewRetry(run){
    return run().then(function(res){
      if(res && res.error && res.error.code==='PGRST303'){
        return new Promise(function(r){ setTimeout(r, 1500); }).then(run);
      }
      return res;
    });
  }
  var PROFILE_COLS = 'display_name, points, role, expires_at, username, birth_date, servers, server_quota, facebook_url, legacy_unlimited, plan_bundle_expires_at, plan_timers_expires_at';
  // อ่านโปรไฟล์ตัวเองผ่านฟังก์ชัน my_profile — ฐานข้อมูลไม่ให้สมาชิกปาร์ตี้อ่านวันเกิด/แต้มของกันได้แล้ว
  // (ตาราง profiles เปิดอ่านได้แค่ id กับ display_name) จึงอ่านคอลัมน์ส่วนตัวตรงๆ ไม่ได้อีก
  function refreshProfile(){
    return withSkewRetry(function(){ return supa.rpc('my_profile'); }).then(function(res){
      // ยังไม่ได้รัน SQL สร้างฟังก์ชัน → ใช้วิธีอ่านตารางตรงแบบเดิมไปก่อน (กันหน้าเว็บพังระหว่างอัปเดต)
      if(res.error && /my_profile|PGRST202/.test((res.error.message||'')+' '+(res.error.code||''))){
        console.warn('ยังไม่มีฟังก์ชัน my_profile — อ่านโปรไฟล์แบบเดิมไปก่อน', res.error);
        return refreshProfileLegacy();
      }
      if(res.error || !res.data){ console.error('refreshProfile', res.error); return; }
      return applyProfile(res.data);
    });
  }
  function refreshProfileLegacy(){
    return withSkewRetry(function(){ return supa.from('profiles').select(PROFILE_COLS).eq('id', App.session.id).single(); }).then(function(res){
      // กันกรณีที่ยังไม่ได้รัน SQL เพิ่มคอลัมน์ใหม่ๆ — ถ้าไม่ดักไว้ โปรไฟล์จะโหลดไม่ได้เลย
      // และทั้งแอพจะพัง ถอยไปใช้คอลัมน์ชุดเดิมทีละคอลัมน์แทน
      if(res.error && PROFILE_COLS.indexOf('facebook_url')!==-1 && /facebook_url/.test(res.error.message||'')){
        console.warn('profiles.facebook_url ยังไม่มีในฐานข้อมูล — ข้ามไปก่อน', res.error);
        PROFILE_COLS = PROFILE_COLS.replace(', facebook_url', '');
        return refreshProfileLegacy();
      }
      if(res.error && PROFILE_COLS.indexOf('server_quota')!==-1 && /server_quota/.test(res.error.message||'')){
        console.warn('profiles.server_quota ยังไม่มีในฐานข้อมูล — ใช้โควต้าเริ่มต้น 1 เซิร์ฟไปก่อน', res.error);
        PROFILE_COLS = PROFILE_COLS.replace(', server_quota', '');
        return refreshProfileLegacy();
      }
      if(res.error && PROFILE_COLS.indexOf('legacy_unlimited')!==-1 && /legacy_unlimited|plan_bundle_expires_at|plan_timers_expires_at/.test(res.error.message||'')){
        console.warn('คอลัมน์สิทธิแพ็กเกจใหม่ยังไม่มีในฐานข้อมูล — ถือว่าไม่จำกัดสิทธิไปก่อน', res.error);
        PROFILE_COLS = PROFILE_COLS.replace(', legacy_unlimited, plan_bundle_expires_at, plan_timers_expires_at', '');
        return refreshProfileLegacy();
      }
      if(res.error){ console.error('refreshProfile', res.error); return; }
      return applyProfile(res.data);
    });
  }
  function applyProfile(data){
      App.profile = data;
      document.getElementById('railAdminBtn').hidden = App.profile.role !== 'admin';
      var packageProfile = App.profile;
      packageProfile.feature_expiries = {};
      return supa.from('package_feature_entitlements').select('feature,expires_at').eq('user_id', App.session.id).then(function(entitlements){
        if(App.profile !== packageProfile) return;
        // Missing/unavailable scoped entitlement data never grants additional rights.
        if(!entitlements.error) (entitlements.data||[]).forEach(function(e){
          if(e.feature==='farm' || e.feature==='accountItems') packageProfile.feature_expiries[e.feature]=e.expires_at;
        });
        renderUser();
      }).catch(function(){ if(App.profile===packageProfile) renderUser(); });
  }

  function renderHistory(){
    if(!App.session || !App.session.id) return; // ออกจากระบบไปแล้ว (เช่น .then ที่ค้างของการแก้ไอเทม) — ไม่มีอะไรให้วาด
    var list = document.getElementById('historyList');
    var today = todayKey(Date.now());
    // สมาชิกปาร์ตี้ดูประวัติย้อนหลังได้ไม่จำกัดเสมอ ไม่ว่าตัวเองจะมีแพ็กเกจไหม (สิทธิดูมาจากการเป็น
    // สมาชิกของปาร์ตี้นั้นโดยตรง) — แต่แก้ไข/ลบยังคุมแยกอีกชั้นด้วย isFreePartyMember() ใน lootRowHtml
    var timersAllowed = hasTimersPlan() || !!App.viewingHostId;
    var rangeSel = document.getElementById('historyRange');
    lockHistoryRangeSelect(rangeSel, timersAllowed);
    if(!timersAllowed) rangeSel.title = 'บัญชีฟรีดูประวัติได้แค่วันนี้ — สมัครแพ็กเกจ "จับเวลาบอส" เพื่อดูย้อนหลังทั้งหมด';
    // ต้นช่วงตามเวลาไทย — ตรงกับที่ฐานข้อมูลนับให้ (boss_history_stats / by_boss) · null = ทั้งหมด
    var sinceTs = huntRangeSinceTs();
    var entries = App.kills.filter(function(l){ return sinceTs == null || l.ts >= sinceTs; })
                          .slice().sort(function(a,b){ return b.ts-a.ts; });
    document.getElementById('htabKills').className = App.historyTab==='kills' ? 'active' : '';
    document.getElementById('htabItems').className = App.historyTab==='items' ? 'active' : '';
    document.getElementById('htabBoss').className = App.historyTab==='boss' ? 'active' : '';
    document.getElementById('historyDeleteAll').hidden = !App.kills.length || isFreePartyMember() || isPartyLocked();
    if(App.historyTab==='items'){ renderLootView(list, entries.filter(function(l){ return l.items.length>0; }), sinceTs); return; }
    if(App.historyTab==='boss'){ renderBossView(list, entries, sinceTs); return; }
    if(!entries.length){ list.innerHTML = '<p class="empty-note">ไม่มีข้อมูลในช่วงนี้</p>' + historyMoreHtml(sinceTs); return; }
    list.innerHTML = entries.map(function(l){
      // รายการของปาร์ตี้อื่นที่เคยได้ส่วนแบ่งไว้แต่ไม่ได้อยู่แล้ว (ดึงมาโชว์ผ่าน fetchSharedKills) หรือ
      // เป็นสมาชิกฟรีของปาร์ตี้ปัจจุบัน (isFreePartyMember) ลบไม่ได้
      // สมาชิกแก้/ลบได้เฉพาะรอบที่ตัวเองอยู่ในปาร์ตี้ตอนนั้น (ตรงกับ RLS ใหม่ party_kill_visible) — รอบที่เห็นเพราะมีคนหารให้ = ดูอย่างเดียว
      var writable = !isPartyLocked() && (l.hostId===App.session.id || (l.hostId===activeOwnerId() && !isFreePartyMember() && wasInPartyAt(App.session.id, l)));
      var delBtn = writable ? '<button type="button" class="hist-del" data-del-kill="'+l.id+'" title="ลบรายการนี้">✕</button>' : '';
      return '<div class="log-row">'+historyAvatarHtml(l.bossId, l.bossName)+'<div class="log-body">'+
        '<div class="hist-head"><div class="when">'+fmtDateTime(l.ts)+(l.killedBy ? ' · '+escapeHtml(l.killedBy) : '')+'</div>'+
          delBtn+'</div>'+
        '<div class="boss">'+escapeHtml(l.bossName)+'</div>'+
        '<div class="chip-row">'+(l.items.length ? l.items.map(function(it){ return '<span class="chip">'+itemIconHtml(it.name,'item-ic')+escapeHtml(it.name)+'</span>'; }).join('') : '<span class="chip">ไม่มีไอเทม</span>')+'</div></div></div>';
    }).join('') + historyMoreHtml(sinceTs);
  }
  // ท้ายรายการ: ยังมีประวัติเก่ากว่าที่โหลดมา → ปุ่มโหลดเพิ่ม — ถ้ารอบที่โหลดมาเลยต้นช่วงที่เลือกไปแล้ว
  // (ได้ของในช่วงครบแล้ว) ไม่ต้องโชว์ปุ่ม
  function historyMoreHtml(sinceTs){
    var last = App.kills[App.kills.length-1];
    if(!App.killsHasMore || (sinceTs != null && last && last.ts < sinceTs)) return '';
    return '<div class="history-more"><span>แสดง '+fmtNum(App.kills.length)+' รอบล่าสุด</span>'+
      '<button type="button" class="btn btn-ghost btn-sm" data-history-more>โหลดเก่ากว่านี้</button></div>';
  }

  // ---------- รอบ 2: ของที่ได้ — หารกับปาร์ตี้ / บันทึกขาย / ส่วนแบ่ง ----------
  var lootFilter = 'all';
  var lootEditing = null;
  // ช่อง "ขายได้" ระหว่างบันทึก: soldPending = ค่าที่กำลังส่ง (แถวโชว์ "กำลังบันทึก..." แทนช่องว่าง)
  // soldDraft = ค่าที่พิมพ์ไว้ของรอบที่บันทึกไม่สำเร็จ → เปิดช่องกรอกค้างไว้พร้อมค่าเดิม ไม่ต้องพิมพ์ใหม่
  var soldPending = {}, soldDraft = {};
  function loadPartyRoster(){
    var hostId = activeOwnerId();
    return Promise.all([
      withSkewRetry(function(){ return supa.from('profiles').select('id, display_name').eq('id', hostId).maybeSingle(); }),
      // ดึงทุกแถว (รวมคนที่ออกไปแล้ว) พร้อมเวลาเข้า/ออก — ใช้ดูว่าใครอยู่ในปาร์ตี้ตอนได้ของแต่ละชิ้น (wasInPartyAt)
      withSkewRetry(function(){ return supa.from('party_members').select('member_id, created_at, removed_at, profiles!member_id(display_name)').eq('host_id', hostId).order('created_at', { ascending:true }); })
    ]).then(function(rs){
      if(rs[0].error) console.error('loadPartyRoster host', rs[0].error);
      if(rs[1].error) console.error('loadPartyRoster members', rs[1].error);
      // โหลดรายชื่อไม่สำเร็จ (เน็ตสะดุด/โทเค็นเพิ่งต่ออายุ) หรือสลับปาร์ตี้ระหว่างโหลด → คงรายชื่อเดิมไว้
      // (เดิมเขียนรายชื่อว่างทับ → ระหว่างเปิดประวัติ ชิปหาร/ปุ่ม ✕ ถูกล็อกจนกว่าจะโหลดรอบถัดไปสำเร็จ)
      // ยังไม่เคยโหลดสำเร็จ = partyStintsHost ไม่ตรงหัวปาร์ตี้ → wasInPartyAt ปฏิเสธไว้ก่อนเหมือนเดิม
      if(activeOwnerId() !== hostId) return;
      if(rs[1].error){
        // ยังไม่มีรายชื่อของปาร์ตี้นี้เลย (เพิ่งสลับปาร์ตี้) → ไม่โชว์รายชื่อของปาร์ตี้เก่า เหลือแค่หัวปาร์ตี้
        // + ล้างช่วงเวลาและเจ้าของรายชื่อด้วย (null = ไม่ตรงหัวปาร์ตี้ไหน wasInPartyAt ปฏิเสธไว้ก่อน) ให้ครั้งถัดไป
        //   ที่โหลดไม่สำเร็จไม่เข้าใจว่ารายชื่อนี้เป็นของเดิมแล้วเก็บไว้ต่อ
        if(App.partyStintsHost !== hostId){
          App.partyRoster = [{ id:hostId, name:(rs[0].data && rs[0].data.display_name) || '-' }];
          App.partyStints = {}; App.partyStintsHost = null;
        }
        return;
      }
      var prevHostName = App.partyStintsHost === hostId && App.partyRoster && App.partyRoster[0] && App.partyRoster[0].id === hostId ? App.partyRoster[0].name : null;
      var host = rs[0].data;
      var rows = rs[1].data || [];
      var stints = {};
      rows.forEach(function(m){
        (stints[m.member_id] = stints[m.member_id] || []).push({ from:Date.parse(m.created_at), to:m.removed_at ? Date.parse(m.removed_at) : null });
      });
      App.partyStints = stints;
      App.partyStintsHost = hostId;
      App.partyRoster = [{ id:hostId, name:(host && host.display_name) || (rs[0].error && prevHostName) || '-' }].concat(rows.filter(function(m){ return !m.removed_at; }).map(function(m){
        return { id:m.member_id, name:(m.profiles && m.profiles.display_name) || 'ไม่ทราบชื่อ' };
      }));
    });
  }
  // ใครหารของชิ้นนี้ได้: หัวปาร์ตี้ (เจ้าของประวัติ) · คนกด MVP รอบนั้น · หรือคนที่อยู่ในปาร์ตี้ตอนบอสตาย
  // (นับทุกช่วงที่เคยอยู่ — ออกแล้วกลับมาใหม่ก็นับ · เผื่อ 1 นาทีให้เวลาที่พิมพ์เองไม่มีวินาที/นาฬิกาเครื่องเพี้ยน)
  // ต้องตรงกับ party_member_present_at() + trigger kill_items_shared_with_guard ในฐานข้อมูล (migration 20260927001100)
  var PARTY_JOIN_GRACE_MS = 60000;
  function wasInPartyAt(memberId, k){
    if(memberId === k.hostId || memberId === k.killedById) return true;
    // ข้อมูลช่วงเวลายังเป็นของปาร์ตี้เดิม / ยังโหลดไม่เสร็จ (เปิดประวัติครั้งแรก, เพิ่งย้ายปาร์ตี้) → ถือว่าไม่อยู่ไว้ก่อน
    // แถวจะเป็นแบบดูอย่างเดียวชั่วครู่ แล้ววาดใหม่เมื่อ loadPartyRoster เสร็จ (กันกดหารด้วยข้อมูลของปาร์ตี้อื่น)
    if(App.partyStintsHost !== k.hostId) return false;
    var st = (App.partyStints || {})[memberId] || [];
    for(var i=0;i<st.length;i++){
      if(st[i].from <= k.ts + PARTY_JOIN_GRACE_MS && (st[i].to == null || st[i].to > k.ts)) return true;
    }
    return false;
  }
  // คนที่เคยติ๊กหาร (อยู่ใน shared_with ของไอเทมที่เคยขาย) แต่ออกจากปาร์ตี้ไปแล้ว — ไม่อยู่ใน
  // partyRoster ปัจจุบัน จึงต้องดึงชื่อแยกมาเก็บไว้เอง เพื่อโชว์เป็นชิปล็อก (ดู lootRowHtml)
  // App.departedSharerNames จริงๆ คือ "แผนที่ชื่อของทุกคนที่เคยหารของ" ไม่ใช่แค่คนที่ออกปาร์ตี้ไปแล้ว —
  // ตั้งต้นด้วยชื่อจาก partyRoster ก่อน (ฟรี ไม่ต้อง query) แล้วดึงเพิ่มเฉพาะ id ที่ยังไม่มีชื่อ เหตุผลที่
  // ต้องทำแบบนี้แทนที่จะเช็คแค่ "อยู่ใน partyRoster ปัจจุบันไหม": lootRowHtml คำนวณ roster ของแต่ละแถวแยก
  // ต่างหาก (ว่างเปล่าถ้าแถวนั้น read-only เช่น สมาชิกฟรี) ถ้าคนนั้นถูกนับว่า "known" จาก partyRoster
  // ตรงนี้ แต่แถวนั้นไม่ได้โชว์ผ่าน roster จริง ก็จะไม่มีชื่อให้ใช้เลย ต้องมีชื่อสำรองไว้ในแผนที่นี้เสมอ
  function loadDepartedSharerNames(){
    var names = {}; (App.partyRoster||[]).forEach(function(p){ names[p.id] = p.name; });
    var missing = {};
    App.kills.forEach(function(k){ k.items.forEach(function(it){
      (it.sharedWith||[]).forEach(function(id){ if(!names[id]) missing[id] = true; });
    }); });
    var ids = Object.keys(missing);
    if(!ids.length){ App.departedSharerNames = names; return Promise.resolve(); }
    return supa.from('profiles').select('id, display_name').in('id', ids).then(function(res){
      if(res.error){ console.error('loadDepartedSharerNames', res.error); App.departedSharerNames = names; return; }
      (res.data||[]).forEach(function(p){ names[p.id] = p.display_name || 'ไม่ทราบชื่อ'; });
      App.departedSharerNames = names;
    });
  }
  function lootRows(entries, applyFilter){
    var rows = [];
    entries.forEach(function(k){ k.items.forEach(function(it){ rows.push({ kill:k, item:it }); }); });
    // "ยังไม่ขาย" = ของที่ยังค้างตัดสินใจจริงๆ ไม่นับของที่กด "เก็บไว้" แล้ว
    if(applyFilter && lootFilter==='unsold') rows = rows.filter(function(r){ return r.item.soldAmount==null && !r.item.keptAt; });
    if(applyFilter && lootFilter==='sold') rows = rows.filter(function(r){ return r.item.soldAmount!=null; });
    if(applyFilter && lootFilter==='kept') rows = rows.filter(function(r){ return !!r.item.keptAt; });
    // "ทั้งหมด" = ของทุกชิ้นยกเว้นที่กด "เก็บไว้" แล้ว (ย้ายไปอยู่แท็บ "เก็บไว้" แทน ไม่ปนกัน)
    if(applyFilter && lootFilter==='all') rows = rows.filter(function(r){ return !r.item.keptAt; });
    return rows;
  }
  function currencyLabel(c){ return c==='baht' ? 'บ' : 'z'; }
  // ยอดขาย+ส่วนแบ่งของฉัน คิดจากไอเทมทั้งชุดที่ส่งมา (rows) — ใช้ทั้งในสรุปประวัติการล่า
  // และการ์ดสถิติหน้าจับเวลาบอส (computeStats ส่ง App.kills ทั้งหมดเข้ามา ไม่กรองตามวัน)
  function computeLootTotals(rows){
    var sold = { zeny:0, baht:0 }, mine = { zeny:0, baht:0 }, soldCount = 0, mineCount = 0;
    rows.forEach(function(r){
      var it = r.item;
      if(it.soldAmount==null) return;
      soldCount++;
      sold[it.soldCurrency] += it.soldAmount;
      if(it.sharedWith.indexOf(App.session.id)!==-1){
        mineCount++;
        mine[it.soldCurrency] += it.soldAmount / it.sharedWith.length;
      }
    });
    return { sold:sold, mine:mine, soldCount:soldCount, mineCount:mineCount };
  }
  function lootPairText(o){ var p=[]; if(o.zeny) p.push(fmtNum(Math.round(o.zeny))+' z'); if(o.baht) p.push(fmtNum(Math.round(o.baht))+' บ'); return p.length ? p.join(' · ') : '0'; }
  function lootSummaryHtml(rows){
    var t = computeLootTotals(rows);
    return '<div class="loot-summary">'+
      '<div><span class="lbl">ได้ของทั้งหมด</span><b>'+rows.length+' ชิ้น</b></div>'+
      '<div><span class="lbl">ขายแล้ว '+t.soldCount+' ชิ้น</span><b>'+lootPairText(t.sold)+'</b></div>'+
      '<div><span class="lbl">ส่วนแบ่งของฉัน</span><b>'+lootPairText(t.mine)+'</b></div>'+
    '</div>';
  }
  function lootRowHtml(r){
    var k = r.kill, it = r.item;
    // แก้ไข/ลบ/ติ๊กหารได้เฉพาะรายการที่ยังมีสิทธิเขียนจริง (ตรงกับเงื่อนไข RLS ฝั่ง DB: เจ้าของ หรือ
    // สมาชิกปัจจุบันของปาร์ตี้นั้นที่มีแพ็กเกจจับเวลาบอส) — ของตัวเองเขียนได้เสมอ, ของปาร์ตี้ปัจจุบัน
    // เขียนได้ถ้าไม่ใช่ "สมาชิกฟรี" (isFreePartyMember), ของปาร์ตี้อื่นที่เคยได้ส่วนแบ่งไว้แต่ไม่ได้อยู่
    // แล้ว (ดึงมาโชว์ผ่าน fetchSharedKills) ล็อกทั้งแถวเสมอ ดูได้อย่างเดียว
    // + ต้องอยู่ในปาร์ตี้ตอนได้ของชิ้นนี้ (ตรงกับ RLS ใหม่ party_item_visible) — ของที่เห็นเพราะมีคนหารให้ = ดูอย่างเดียว
    var writable = !isPartyLocked() && (k.hostId===App.session.id || (k.hostId===activeOwnerId() && !isFreePartyMember() && wasInPartyAt(App.session.id, k)));
    // รายการนี้เป็นประวัติส่วนตัวของตัวเอง (ก่อนเข้าปาร์ตี้ปัจจุบัน) ที่ถูกรวมมาแสดงปนกับของ
    // ปาร์ตี้ (ดู loadKillsForActiveOwner) — ต้องหารกับตัวเองเท่านั้น ไม่ใช่ roster ของปาร์ตี้ที่กำลังดูอยู่
    // เพราะไอเทมนี้ไม่ได้เกี่ยวอะไรกับปาร์ตี้นั้นเลย
    var roster = !writable ? [] : (k.hostId && k.hostId !== activeOwnerId())
      ? [{ id:App.session.id, name:(App.profile && App.profile.display_name) || '-' }]
      : (App.partyRoster || []).filter(function(p){
          // หารได้เฉพาะคนที่อยู่ในปาร์ตี้ตอนได้ของชิ้นนี้ — คนที่ติ๊กไว้แล้ว (ข้อมูลเก่า) ยังโชว์ให้กดเอาออกได้
          return wasInPartyAt(p.id, k) || it.sharedWith.indexOf(p.id) !== -1;
        });
    var unit = currencyLabel(it.soldCurrency);
    // คนที่เคยติ๊กหารไว้แต่ออกจากปาร์ตี้ไปแล้ว (ไม่อยู่ใน roster ปัจจุบัน) ยังต้องค้างชื่อไว้ในประวัติ
    // เหมือนเดิม แค่กดติ๊กออกไม่ได้แล้ว (ดู loadDepartedSharerNames) — ต่างจากคนในปาร์ตี้ตอนนี้ที่ยัง
    // กดติ๊ก/ปลดได้ปกติ — แถวที่ไม่มีสิทธิเขียนเลย (writable=false) ล็อกทุกชื่อหมด ไม่มีใครกดได้
    var rosterIds = {}; roster.forEach(function(p){ rosterIds[p.id] = true; });
    var departed = (it.sharedWith||[]).filter(function(id){ return !rosterIds[id]; }).map(function(id){
      return { id:id, name:id===App.session.id ? ((App.profile && App.profile.display_name) || '-') : (App.departedSharerNames[id] || 'ไม่ทราบชื่อ') };
    });
    // ไม่มีปาร์ตี้ (roster มีแค่ตัวเอง 1 คน) ก็ยังต้องโชว์แถวนี้ ไม่งั้นไม่มีทางติ๊กชื่อตัวเอง
    // ยอดขายเลยไม่มีวันเข้า "ส่วนแบ่งของฉัน" ได้เลยเพราะ sharedWith ว่างตลอด
    var shareHtml = (roster.length > 0 || departed.length > 0) ? '<div class="loot-line"><span class="loot-lbl">หาร</span>'+
      roster.map(function(p){
        var on = it.sharedWith.indexOf(p.id)!==-1;
        return '<button type="button" class="share-chip'+(on?' on':'')+'" data-share-toggle="'+it.id+'" data-member="'+p.id+'"'+(itemSaving[it.id]?' disabled':'')+'>'+(on?'✓ ':'')+escapeHtml(p.name)+'</button>';
      }).join('')+
      departed.map(function(p){
        return '<button type="button" class="share-chip on chip-locked" disabled title="'+(writable ? 'ออกจากปาร์ตี้ไปแล้ว — แก้ไขไม่ได้' : (isPartyLocked() || k.hostId===activeOwnerId() ? 'ดูได้อย่างเดียว' : 'ปาร์ตี้อื่น — ดูได้อย่างเดียว'))+'">✓ '+escapeHtml(p.name)+'</button>';
      }).join('')+'</div>' : '';
    var soldHtml, pend = itemSaving[it.id] && soldPending[it.id], draft = soldDraft[it.id];
    // ยอดขายเปลี่ยนไปจากตอนที่เราบันทึกไม่สำเร็จ (มีคนขาย/แก้/ยกเลิกทีหลัง) → ค่าที่พิมพ์ค้างไว้เก่าแล้ว ทิ้งไป โชว์ของจริง
    if(draft && (it.soldAmount!=null ? it.soldAmount : null) !== draft.base){
      delete soldDraft[it.id]; draft = null;
      if(lootEditing === it.id) lootEditing = null;
    }
    if(pend){
      soldHtml = pend.clear ? '<div class="loot-line"><span class="loot-lbl">ยังไม่ขาย</span><span class="loot-each">กำลังบันทึก...</span></div>'
        : '<div class="loot-line"><span class="loot-lbl">ขายได้</span><b>'+fmtNum(pend.amount)+' '+currencyLabel(pend.currency)+'</b><span class="loot-each">กำลังบันทึก...</span></div>';
    } else if(it.soldAmount!=null && (lootEditing!==it.id || !writable)){
      var each = it.sharedWith.length ? it.soldAmount / it.sharedWith.length : null;
      soldHtml = '<div class="loot-line"><span class="loot-lbl">ขายแล้ว</span><b>'+fmtNum(it.soldAmount)+' '+unit+'</b>'+
        '<span class="loot-each">'+(each!=null ? 'คนละ '+fmtNum(Math.round(each))+' '+unit+' ('+it.sharedWith.length+' คน)' : 'ไม่หาร')+'</span>'+
        (writable ? '<button type="button" class="btn btn-ghost btn-sm" data-sold-edit="'+it.id+'">แก้ไข</button>' : '')+'</div>';
    } else if(writable) {
      soldHtml = '<div class="loot-line"><span class="loot-lbl">ขายได้</span>'+
        '<input type="text" inputmode="numeric" class="sold-amount" placeholder="จำนวน" value="'+(draft ? escapeHtml(draft.text) : it.soldAmount!=null ? fmtNum(it.soldAmount) : '')+'" data-sold-input="'+it.id+'">'+
        '<select class="sold-currency" data-sold-currency="'+it.id+'"><option value="zeny"'+((draft ? draft.currency : it.soldCurrency)!=='baht'?' selected':'')+'>zeny</option><option value="baht"'+((draft ? draft.currency : it.soldCurrency)==='baht'?' selected':'')+'>บาท</option></select>'+
        '<button type="button" class="btn btn-primary btn-sm" data-sold-save="'+it.id+'">บันทึก</button>'+
        (it.soldAmount!=null ? '<button type="button" class="btn btn-ghost btn-sm" data-sold-clear="'+it.id+'">ยกเลิกขาย</button>' : '')+
      '</div>';
    } else {
      soldHtml = '<div class="loot-line"><span class="loot-lbl">ยังไม่ขาย</span></div>';
    }
    // สถานะ: ขายแล้ว > เก็บไว้ (ไม่หาร ไม่ขาย เช่นของราคาถูก — เก็บประวัติไว้โดยไม่ต้องลบ) > หาร N คน > รอแบ่ง (ยังไม่ตัดสินใจ)
    var kept = !!it.keptAt && it.soldAmount==null;
    var pill, action = '';
    if(it.soldAmount!=null) pill = '<span class="membership-pill ok">ขายแล้ว</span>';
    else if(kept){
      pill = '<span class="membership-pill neutral">เก็บไว้</span>';
      if(writable) action = '<button type="button" class="loot-act" data-keep-undo="'+it.id+'" title="กลับไปเป็นรอแบ่ง"'+(itemSaving[it.id]?' disabled':'')+'>ยกเลิก</button>';
    } else {
      pill = it.sharedWith.length ? '<span class="membership-pill soon">หาร '+it.sharedWith.length+' คน</span>' : '<span class="membership-pill neutral">รอแบ่ง</span>';
      if(writable) action = '<button type="button" class="loot-act" data-keep="'+it.id+'" title="ของไม่มีมูลค่า ไม่หาร ไม่ขาย — เก็บประวัติไว้เฉยๆ"'+(itemSaving[it.id]?' disabled':'')+'>เก็บไว้</button>';
    }
    var bodyHtml = kept
      ? '<div class="loot-line"><span class="loot-lbl">เก็บไว้</span><span class="loot-each">ไม่หาร ไม่ขาย · กดเก็บเมื่อ '+fmtDateTime(it.keptAt)+'</span></div>'
      : shareHtml+soldHtml;
    var delBtn = writable ? '<button type="button" class="hist-del" data-del-item="'+it.id+'" title="ลบไอเทมนี้">✕</button>' : '';
    return '<div class="log-row loot-row">'+historyAvatarHtml(k.bossId, k.bossName)+'<div class="log-body">'+
      '<div class="loot-head"><div class="boss">'+itemIconHtml(it.name,'item-ic item-ic-lg')+escapeHtml(it.name)+'</div>'+
        '<div class="loot-head-r">'+pill+action+delBtn+'</div></div>'+
      '<div class="when">'+escapeHtml(k.bossName)+' · '+fmtDateTime(k.ts)+(k.killedBy ? ' · '+escapeHtml(k.killedBy) : '')+'</div>'+
      bodyHtml+
    '</div></div>';
  }
  function statsSummaryHtml(s){
    return '<div class="loot-summary">'+
      '<div><span class="lbl">ได้ของทั้งหมด</span><b>'+fmtNum(s.items)+' ชิ้น</b></div>'+
      '<div><span class="lbl">ขายแล้ว '+fmtNum(s.soldCount)+' ชิ้น</span><b>'+lootPairText(s.sold)+'</b></div>'+
      '<div><span class="lbl">ส่วนแบ่งของฉัน</span><b>'+lootPairText(s.mine)+'</b></div>'+
    '</div>';
  }
  function renderLootView(list, entries, sinceTs){
    var allRows = lootRows(entries, false);
    var rows = lootRows(entries, true);
    // สรุปด้านบนนับจากทุกแถวในฐานข้อมูล (ไม่ใช่แค่ที่โหลดมา) — ถอยไปนับเองจากที่โหลดมาถ้ายังไม่มีฟังก์ชัน
    // ในฐานข้อมูล หรือยอดของช่วงที่เพิ่งเลือกยังโหลดไม่เสร็จ
    var totals = sinceTs == null ? App.killStats : (App.killStatsRangeSince === sinceTs ? App.killStatsRange : null);
    var filterHtml = '<div class="loot-filter">'+
      '<button type="button" class="'+(lootFilter==='all'?'active':'')+'" data-loot-filter="all">ทั้งหมด</button>'+
      '<button type="button" class="'+(lootFilter==='unsold'?'active':'')+'" data-loot-filter="unsold">ยังไม่ขาย</button>'+
      '<button type="button" class="'+(lootFilter==='sold'?'active':'')+'" data-loot-filter="sold">ขายแล้ว</button>'+
      '<button type="button" class="'+(lootFilter==='kept'?'active':'')+'" data-loot-filter="kept">เก็บไว้</button></div>';
    list.innerHTML = (totals ? statsSummaryHtml(totals) : lootSummaryHtml(allRows)) + filterHtml +
      (rows.length ? rows.map(lootRowHtml).join('') : '<p class="empty-note">ไม่มีไอเทมในช่วงนี้</p>') + historyMoreHtml(sinceTs);
  }
  function findKillItem(itemId){
    for(var i=0;i<App.kills.length;i++){
      var its = App.kills[i].items;
      for(var j=0;j<its.length;j++){ if(its[j].id===itemId) return its[j]; }
    }
    return null;
  }
  function findKillByItem(itemId){
    for(var i=0;i<App.kills.length;i++){
      if(App.kills[i].items.some(function(x){ return x.id===itemId; })) return App.kills[i];
    }
    return null;
  }
  // ไอเทมที่กำลังบันทึกอยู่ — ปุ่มของแถวนั้นกดไม่ได้จนบันทึก+โหลดใหม่เสร็จ (เดิมติ๊กหารรัวๆ แต่ละครั้งสร้างจากสำเนาเดิมแล้วทับกันเอง)
  var itemSaving = {};
  // opts.guard(q) = เงื่อนไขว่าแถวในฐานข้อมูลยังเป็นค่าที่อ่านมา — มีคนแก้พร้อมกัน = 0 แถว ไม่เขียนทับของคนอื่น
  // opts.unchanged(item) = หลังโหลดใหม่ แถวยังเหมือนเดิมไหม: เหมือนเดิม = ไม่มีสิทธิแก้ · เปลี่ยนไปแล้ว = มีคนแก้พร้อมกัน
  function updateKillItem(itemId, patch, opts){
    opts = opts || {};
    itemSaving[itemId] = true;
    renderHistory();
    var q = supa.from('kill_items').update(patch).eq('id', itemId);
    if(opts.guard) q = opts.guard(q);
    // .select('id') = รู้ว่าแก้ได้จริงกี่แถว — 0 แถว = ไม่มีสิทธิแก้รายการนี้ (RLS กรองทิ้งเงียบๆ) ต้องบอกผู้ใช้
    var ok = false;
    // ช่อง "ขายได้": สำเร็จ = ลบค่าที่ค้างไว้ · ไม่สำเร็จ = เปิดช่องกรอกค้างไว้พร้อมค่าที่พิมพ์ (ไม่ต้องพิมพ์ใหม่)
    function settleSold(){
      var p = soldPending[itemId]; delete soldPending[itemId];
      if(!p) return;
      if(ok) delete soldDraft[itemId];
      else if(!p.clear){
        soldDraft[itemId] = { text:p.text, currency:p.currency, base:p.base };
        // ยังไม่ขาย = ช่องกรอกโชว์อยู่แล้ว ไม่ต้องเข้าโหมดแก้ · กำลังแก้แถวอื่นอยู่ = ไม่ปิดแถวนั้น
        if(p.wasSold && lootEditing == null) lootEditing = itemId;
      }
    }
    return q.select('id').then(function(res){
      var none = false;
      if(res.error){ console.error('updateKillItem', res.error); toast('บันทึกไม่สำเร็จ: '+res.error.message); }
      else if(!(res.data||[]).length){ none = true; }
      else { ok = true; bossNotifyChanged(); }
      return loadKills().then(function(){
        if(!none) return;
        var now = findKillItem(itemId);
        toast(opts.guard && now && !(opts.unchanged && opts.unchanged(now)) ? 'มีคนแก้ไขรายการนี้พร้อมกัน ลองอีกครั้ง' : 'บันทึกไม่สำเร็จ: ไม่มีสิทธิแก้ไขรายการนี้');
      });
    }).then(function(){ delete itemSaving[itemId]; settleSold(); renderHistory(); renderStats(); },
      function(err){ delete itemSaving[itemId]; settleSold(); console.error('updateKillItem', err); toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'); renderHistory(); });
  }
  // มุมมอง "ตามบอส" แยกตามคนกด MVP/ตายแล้ว (kills.killed_by): ปุ่มเลือกคน = สมาชิกปาร์ตี้ + คนที่เคยกดแม้ออกจากปาร์ตี้ไปแล้ว
  // 'all' = ทุกคน (มีบรรทัด "กดโดย ใคร ×กี่ครั้ง" ใต้ชื่อบอส), 'none' = รอบเก่าที่ไม่รู้ว่าใครกด
  var bossKillerFilter = 'all';
  function killerNameOf(k){ return k.killedById ? (k.killedBy || 'ไม่ทราบชื่อ') : 'ไม่ระบุ'; }
  function killerOptions(){
    var seen = {}, opts = [];
    (App.partyRoster||[]).forEach(function(p){ if(!seen[p.id]){ seen[p.id] = true; opts.push({ id:p.id, name:p.name }); } });
    App.kills.forEach(function(k){
      var id = k.killedById || 'none';
      if(seen[id]) return;
      seen[id] = true; opts.push({ id:id, name:killerNameOf(k) });
    });
    return opts;
  }
  // มุมมอง "ตามบอส": ฐานข้อมูลรวมยอดจากทุกแถว (boss_history_by_boss) — นับครบแม้ยังไม่ได้โหลดประวัติเก่า
  var bossView = { req:0, argsKey:null, version:-1, data:null, since:null }; // since = p_since ของ data (ปุ่ม ✕ ลบให้ตรงช่วงเดียวกัน)
  App.bossGroupsIndex = {}; App.bossKillersIndex = {};
  function renderBossView(list, entries, sinceTs){
    var todayIso = new Date(todayStartTs()).toISOString();
    var args = historyScopeArgs();
    args.p_since = sinceTs == null ? null : new Date(sinceTs).toISOString();
    args.p_today_start = todayIso;
    args.p_killer = bossKillerFilter === 'all' ? null : bossKillerFilter;
    var argsKey = JSON.stringify(args);
    if(bossView.argsKey === argsKey && bossView.data){
      drawBossView(list, bossView.data);
      if(bossView.version === App.killsVersion) return;   // ข้อมูลยังไม่เปลี่ยน ไม่ต้องถามใหม่
    } else {
      list.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';
    }
    var req = ++bossView.req, version = App.killsVersion;
    withSkewRetry(function(){ return supa.rpc('boss_history_by_boss', args); }).then(function(res){
      if(req !== bossView.req || App.historyTab !== 'boss' || document.getElementById('historyOverlay').hidden) return;
      if(res.error){
        if(res.error.code === 'PGRST202'){ legacyRenderBossView(list, entries); return; }
        console.error('boss_history_by_boss', res.error);
        list.innerHTML = '<p class="empty-note">โหลดไม่สำเร็จ: '+escapeHtml(res.error.message)+'</p>';
        return;
      }
      bossView.argsKey = argsKey; bossView.version = version; bossView.data = res.data || {}; bossView.since = args.p_since;
      drawBossView(list, bossView.data);
    }, function(err){ console.error('boss_history_by_boss', err); });
  }
  function drawBossView(list, data){
    var killers = data.killers || [], groups = data.groups || [];
    // ปุ่มเลือกคน = สมาชิกปาร์ตี้ปัจจุบัน + ทุกคนที่เคยกด (จากฐานข้อมูล แม้ออกจากปาร์ตี้ไปแล้ว)
    var seen = {}, opts = [], counts = {};
    App.bossKillersIndex = {};
    killers.forEach(function(k){ counts[k.id] = Number(k.count)||0; App.bossKillersIndex[k.id] = k.name; });
    (App.partyRoster||[]).forEach(function(p){ if(!seen[p.id]){ seen[p.id] = true; opts.push({ id:p.id, name:p.name }); } });
    killers.forEach(function(k){ if(!seen[k.id]){ seen[k.id] = true; opts.push({ id:k.id, name:k.name }); } });
    if(bossKillerFilter!=='all' && !opts.some(function(o){ return o.id===bossKillerFilter; })){ bossKillerFilter = 'all'; renderHistory(); return; }
    var multi = opts.length > 1;
    var killer = multi ? bossKillerFilter : null;
    var chips = multi ? '<div class="loot-filter">'+
      '<button type="button" class="'+(bossKillerFilter==='all'?'active':'')+'" data-boss-killer="all">ทั้งหมด</button>'+
      opts.map(function(o){
        return '<button type="button" class="'+(bossKillerFilter===o.id?'active':'')+'" data-boss-killer="'+escapeHtml(o.id)+'">'+escapeHtml(o.name)+' ('+(counts[o.id]||0)+')</button>';
      }).join('')+'</div>' : '';
    App.bossGroupsIndex = {};
    var delAttr = (killer && killer!=='all') ? ' data-del-killer="'+escapeHtml(killer)+'"' : '';
    var cards = groups.map(function(g){
      var sid = g.server_id || '';
      var items = g.items || [];
      // since = ต้นช่วงที่ฐานข้อมูลใช้นับการ์ดนี้ (null = ทั้งหมด) — ปุ่ม ✕ ต้องลบเฉพาะรอบในช่วงเดียวกับที่นับให้ดู
      App.bossGroupsIndex[g.boss_id+''+sid] = { name:g.boss_name, kills:Number(g.kills)||0, items:items.reduce(function(s,i){ return s+(Number(i.count)||0); }, 0), since:bossView.since };
      var byHtml = killer==='all' ? '<div class="hist-by">กดโดย '+(g.by||[]).map(function(b){ return escapeHtml(b.name)+' ×'+b.count; }).join(' · ')+'</div>' : '';
      var svAttr = ' data-del-server="'+escapeHtml(sid)+'"';
      return '<div class="log-row">'+historyAvatarHtml(g.boss_id, g.boss_name)+'<div class="log-body">'+
        '<div class="hist-head"><div class="when">ฆ่าแล้ว '+fmtNum(g.kills)+' ครั้ง · วันนี้ '+fmtNum(g.today)+' · ล่าสุด '+fmtDateTime(new Date(g.last_at).getTime())+'</div>'+
          ((isPartyLocked() || isFreePartyMember()) ? '</div>' : '<button type="button" class="hist-del" data-del-boss="'+String(g.boss_id).replace(/"/g,'&quot;')+'"'+svAttr+delAttr+' title="'+(delAttr ? 'ลบประวัติบอสตัวนี้เฉพาะรอบที่คนนี้กด' : 'ลบประวัติบอสตัวนี้ทั้งหมด')+'">✕</button></div>')+
        '<div class="boss">'+escapeHtml(g.boss_name)+'</div>'+byHtml+
        '<div class="chip-row">'+(items.length ? items.map(function(it){ return '<span class="chip">'+itemIconHtml(it.name,'item-ic')+escapeHtml(it.name)+(it.count>1 ? ' ×'+it.count : '')+'</span>'; }).join('') : '<span class="chip">ยังไม่เคยได้ไอเทม</span>')+'</div></div></div>';
    }).join('');
    list.innerHTML = chips + (cards || '<p class="empty-note">ไม่มีข้อมูลในช่วงนี้</p>');
  }
  // วิธีเดิม (นับจากประวัติที่โหลดมาในเครื่อง) — ใช้เฉพาะตอนฐานข้อมูลยังไม่มี boss_history_by_boss
  function legacyRenderBossView(list, entries){
    var opts = killerOptions();
    if(bossKillerFilter!=='all' && !opts.some(function(o){ return o.id===bossKillerFilter; })) bossKillerFilter = 'all';
    var counts = {};
    entries.forEach(function(k){ var id = k.killedById || 'none'; counts[id] = (counts[id]||0)+1; });
    var multi = opts.length > 1;
    var chips = multi ? '<div class="loot-filter">'+
      '<button type="button" class="'+(bossKillerFilter==='all'?'active':'')+'" data-boss-killer="all">ทั้งหมด</button>'+
      opts.map(function(o){
        return '<button type="button" class="'+(bossKillerFilter===o.id?'active':'')+'" data-boss-killer="'+o.id+'">'+escapeHtml(o.name)+' ('+(counts[o.id]||0)+')</button>';
      }).join('')+'</div>' : '';
    var scoped = bossKillerFilter==='all' ? entries : entries.filter(function(k){ return (k.killedById||'none')===bossKillerFilter; });
    list.innerHTML = chips + (scoped.length ? historyByBossHtml(scoped, multi ? bossKillerFilter : null) : '<p class="empty-note">ไม่มีข้อมูลในช่วงนี้</p>');
  }
  // รวมยอดต่อตัว (ฆ่ากี่ครั้ง/วันนี้/ไอเทมที่เคยได้) เรียงตัวที่ฆ่าล่าสุดขึ้นก่อน
  // killer: null = ไม่แยกคน, 'all' = โชว์บรรทัด "กดโดย", อื่นๆ = กำลังดูคนเดียว (ปุ่ม ✕ ลบเฉพาะรอบของคนนั้น)
  function historyByBossHtml(entries, killer){
    // แยกการ์ดตาม (บอส, เซิร์ฟเวอร์) ไม่ใช่แค่บอสอย่างเดียว — บอสตัวเดียวกันที่ฆ่าคนละเซิร์ฟ
    // จะไม่ถูกรวมยอดปนกัน (รอบเก่าที่ไม่มี server_id เก็บไว้ จะรวมเป็นการ์ดเดียวแยกไม่มีป้าย)
    var groups = {}, order = [];
    entries.forEach(function(l){
      var key = l.bossId+''+(l.serverId||'');
      if(!groups[key]){ groups[key] = { bossId:l.bossId, serverId:l.serverId, name:l.bossName, kills:[], items:Object.create(null), by:{}, byOrder:[] }; order.push(key); }
      var g = groups[key];
      g.kills.push(l);
      var who = killerNameOf(l);
      if(!g.by[who]){ g.by[who] = 0; g.byOrder.push(who); }
      g.by[who]++;
      l.items.forEach(function(it){ g.items[it.name] = (g.items[it.name]||0)+1; });
    });
    var today = todayKey(Date.now());
    var delAttr = (killer && killer!=='all') ? ' data-del-killer="'+killer+'"' : '';
    return order.map(function(key){
      var g = groups[key];
      var todayCount = g.kills.filter(function(l){ return todayKey(l.ts)===today; }).length;
      var names = Object.keys(g.items);
      var byHtml = killer==='all' ? '<div class="hist-by">กดโดย '+g.byOrder.map(function(w){ return escapeHtml(w)+' ×'+g.by[w]; }).join(' · ')+'</div>' : '';
      var displayName = g.name;
      var svAttr = ' data-del-server="'+(g.serverId||'')+'"';
      return '<div class="log-row">'+historyAvatarHtml(g.bossId, g.name)+'<div class="log-body">'+
        '<div class="hist-head"><div class="when">ฆ่าแล้ว '+g.kills.length+' ครั้ง · วันนี้ '+todayCount+' · ล่าสุด '+fmtDateTime(g.kills[0].ts)+'</div>'+
          ((isPartyLocked() || isFreePartyMember()) ? '</div>' : '<button type="button" class="hist-del" data-del-boss="'+String(g.bossId).replace(/"/g,'&quot;')+'"'+svAttr+delAttr+' title="'+(delAttr ? 'ลบประวัติบอสตัวนี้เฉพาะรอบที่คนนี้กด' : 'ลบประวัติบอสตัวนี้ทั้งหมด')+'">✕</button></div>')+
        '<div class="boss">'+escapeHtml(displayName)+'</div>'+byHtml+
        '<div class="chip-row">'+(names.length ? names.map(function(it){ return '<span class="chip">'+itemIconHtml(it,'item-ic')+escapeHtml(it)+(g.items[it]>1 ? ' ×'+g.items[it] : '')+'</span>'; }).join('') : '<span class="chip">ยังไม่เคยได้ไอเทม</span>')+'</div></div></div>';
    }).join('');
  }

  function renderRateChips(){
    var root = document.getElementById('rateChips');
    var removable = App.rateSlots.length > 1;
    if(!SERVER_RATES.length){ root.innerHTML = '<p class="empty-note">ยังไม่มีเซิร์ฟเวอร์ในระบบ</p>'; return; }
    var cards = App.rateSlots.map(function(serverId, i){
      var sv = serverRateById(serverId) || SERVER_RATES[0];
      var options = myServerIds().map(function(id){
        var s = serverRateById(id);
        return '<option value="'+id+'"'+(id===sv.id?' selected':'')+'>'+(s?s.name:id)+'</option>';
      }).join('');
      return '<div class="stat-chip rate-chip">'+
        (removable ? '<button type="button" class="rate-chip-remove" data-remove-rate-slot="'+i+'" title="ลบการ์ด">✕</button>' : '')+
        '<select class="rate-select" data-slot="'+i+'">'+options+'</select>'+
        '<div class="rate-values">'+
          '<div class="rate-buy"><span class="rate-label">รับ</span><span class="rate-num">'+sv.buy+'บ</span></div>'+
        '</div>'+
      '</div>';
    }).join('');
    // ปุ่มนี้ทำ 2 หน้าที่: ถ้ายังมีเซิร์ฟในโควต้าที่ยังไม่ได้วางการ์ด = เพิ่มฟรี
    // ถ้าใช้โควต้าหมดแล้ว = ซื้อโควต้าเพิ่ม SERVER_SLOT_COST แต้ม — ราคาขึ้นในกล่องยืนยันตอนกด (ป้ายราคาบนปุ่มเอาออกตามที่ผู้ใช้ขอ 28 ก.ย. 2569)
    var addBtn = '<button type="button" class="stat-chip rate-chip-add" id="addRateChipBtn">'+
          '<span class="rate-chip-add-label">+ เพิ่มเซิร์ฟเวอร์</span>'+
          // ใช้ไปกี่ช่อง / ซื้อไว้ทั้งหมดกี่ช่อง
          '<span class="rate-chip-count">('+App.rateSlots.length+'/'+serverQuota()+')</span>'+
        '</button>';
    root.innerHTML = cards + addBtn;
  }

  function renderTickerServerChips(){
    var chips = document.getElementById('tickerServerChips');
    chips.innerHTML = App.tickerServers.map(function(id){
      var sv = serverRateById(id);
      var selected = App.tickerSelectedServers.indexOf(id)!==-1;
      return '<span class="chip chip-server'+(selected?' selected':'')+'" data-ticker-server="'+id+'">'+(sv?sv.name:id)+'</span>';
    }).join('');

    renderTicker();
  }

  // Presentation only: scroll the real announcements only when their content overflows.
  // วนต่อเนื่องเป็นวงกลม: การ์ดยาวเกินแถบ → ต่อท้ายด้วยสำเนาอีกชุด (ให้ตามองอย่างเดียว: aria-hidden, ปุ่ม Tab ข้าม)
  // แล้วเลื่อนไปทางเดียวตลอด พอเลื่อนครบหนึ่งชุด (tickerLoopPeriod) ก็ถอยกลับเท่าหนึ่งชุดพอดี — ภาพเหมือนเดิมเป๊ะ
  // เพราะสำเนาหน้าตาเหมือนกัน จึงไม่มีจังหวะดึงกลับไปต้นแถบแบบเดิม
  var tickerTrackElement = document.getElementById('tickerTrack');
  var tickerWrapElement = tickerTrackElement.parentElement;
  var tickerMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  var tickerFrame = 0, tickerLastFrame = 0, tickerLoopPeriod = 0, tickerOffset = 0;
  var tickerHovered = false, tickerPointerId = null, tickerResumeAt = 0;

  // พับตำแหน่งให้อยู่ในหนึ่งชุด (0 ถึง tickerLoopPeriod) — ลากเข้าไปในชุดสำเนาแล้วปล่อย ก็กลับมาจุดเดียวกันในชุดแรก
  function wrapTickerOffset(x){
    if(tickerLoopPeriod<=0) return Math.max(0, x);
    x = x % tickerLoopPeriod;
    return x<0 ? x+tickerLoopPeriod : x;
  }

  function animateTickerFrame(now){
    tickerFrame = 0;
    if(tickerMotionPreference.matches || tickerLoopPeriod<=0) return;
    var elapsed = tickerLastFrame ? Math.min(now - tickerLastFrame, 64) : 0;
    tickerLastFrame = now;
    var active = document.activeElement;
    var keyboardFocus = active && tickerWrapElement.contains(active) && active.matches(':focus-visible');
    if(tickerHovered || tickerPointerId!==null || now<tickerResumeAt || keyboardFocus || document.hidden){
      // หยุดรอ (ชี้/แตะ/ลาก/โฟกัส/ซ่อนแท็บ): จำตำแหน่งที่ผู้ใช้เลื่อนไว้ แล้วเลื่อนต่อจากตรงนั้น
      tickerOffset = tickerWrapElement.scrollLeft;
    }else{
      tickerOffset = wrapTickerOffset(tickerOffset + elapsed * 0.024); // 24px/second
      tickerWrapElement.scrollLeft = tickerOffset;
    }
    tickerFrame = requestAnimationFrame(animateTickerFrame);
  }

  function rebuildTickerLoop(){
    cancelAnimationFrame(tickerFrame);
    tickerFrame = 0;
    tickerLastFrame = 0;
    tickerLoopPeriod = 0;
    // เอาสำเนาชุดเก่าออกก่อน แล้ววัดใหม่ว่าการ์ดจริงยาวเกินแถบไหม
    tickerTrackElement.querySelectorAll('[data-ticker-clone]').forEach(function(el){ el.remove(); });
    var originals = tickerTrackElement.querySelectorAll('[data-announce-id]');
    var overflow = tickerWrapElement.scrollWidth - tickerWrapElement.clientWidth;
    if(!originals.length || overflow<=1 || tickerMotionPreference.matches || !tickerWrapElement.clientWidth){
      tickerOffset = Math.max(0, Math.min(tickerWrapElement.scrollLeft, Math.max(0, overflow)));
      tickerWrapElement.scrollLeft = tickerOffset;
      return;
    }
    var copies = document.createDocumentFragment();
    originals.forEach(function(el){
      var copy = el.cloneNode(true);
      copy.removeAttribute('data-announce-id');
      copy.setAttribute('data-ticker-clone', '');
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('a').forEach(function(a){ a.tabIndex = -1; });
      copies.appendChild(copy);
    });
    tickerTrackElement.appendChild(copies);
    // ระยะหนึ่งชุด = จากการ์ดใบแรกถึงสำเนาใบแรก (รวมช่องว่างระหว่างการ์ด) วัดแบบทศนิยม ภาพไม่กระตุกตอนพับกลับ
    var firstCopy = tickerTrackElement.querySelector('[data-ticker-clone]');
    tickerLoopPeriod = firstCopy.getBoundingClientRect().left - originals[0].getBoundingClientRect().left;
    if(!(tickerLoopPeriod>0)){ tickerLoopPeriod = 0; return; }
    tickerOffset = wrapTickerOffset(tickerWrapElement.scrollLeft);
    tickerWrapElement.scrollLeft = tickerOffset;
    tickerFrame = requestAnimationFrame(animateTickerFrame);
  }

  tickerWrapElement.addEventListener('pointerenter', function(e){
    if(e.pointerType==='mouse') tickerHovered = true;
  });
  tickerWrapElement.addEventListener('pointerleave', function(e){
    if(e.pointerType==='mouse') tickerHovered = false;
  });
  tickerWrapElement.addEventListener('pointerdown', function(e){
    tickerPointerId = e.pointerId;
    tickerResumeAt = performance.now()+1200;
  }, {passive:true});
  function releaseTickerPointer(e){
    if(e.pointerId!==tickerPointerId) return;
    tickerPointerId = null;
    tickerResumeAt = performance.now()+1200;
  }
  window.addEventListener('pointerup', releaseTickerPointer, {passive:true});
  window.addEventListener('pointercancel', releaseTickerPointer, {passive:true});
  tickerWrapElement.addEventListener('wheel', function(){
    tickerResumeAt = performance.now()+1200;
  }, {passive:true});
  tickerWrapElement.addEventListener('scroll', function(){
    var now = performance.now();
    // Keep waiting while a touch swipe is still coasting; automatic scrolls do not pause it.
    if(tickerPointerId!==null || now<tickerResumeAt) tickerResumeAt = now+1200;
  }, {passive:true});
  tickerMotionPreference.addEventListener('change', rebuildTickerLoop);
  var tickerObservedSize = '';
  var tickerResizeObserver = new ResizeObserver(function(){
    var size = tickerWrapElement.clientWidth+':'+tickerWrapElement.scrollWidth;
    if(size!==tickerObservedSize){
      tickerObservedSize = size;
      rebuildTickerLoop();
    }
  });
  tickerResizeObserver.observe(tickerWrapElement);
  tickerResizeObserver.observe(tickerTrackElement);
  if(document.fonts) document.fonts.ready.then(rebuildTickerLoop);

  function renderTicker(){
    var track = document.getElementById('tickerTrack');
    var now = Date.now();

    // ตัดประกาศที่หมดอายุออกจากหน่วยความจำ (แถวจริงในฐานข้อมูลถูกกรองด้วย expires_at
    // ตอน select อยู่แล้ว ตรงนี้ไว้กันอันที่หมดอายุระหว่างที่ยังไม่ได้ poll รอบใหม่)
    App.rateAnnouncements = App.rateAnnouncements.filter(function(a){ return a.expiresAt==null || a.expiresAt>now; });

    // เรียงตามลำดับชิปเซิร์ฟที่เลือกไว้บนหัวแผง (ผู้ใช้ขอ 9 ต.ค. 2569): ชิปแรกทั้งหมดก่อน → ชิปถัดไป → … → เซิร์ฟที่ไม่ได้เลือก
    // (โชว์ทุกเซิร์ฟ = ANNOUNCE_SHOW_ALL_SERVERS) · ในแต่ละเซิร์ฟใหม่สุดก่อน · ลำดับชิป = ลำดับใน App.tickerServers
    var picked = App.tickerSelectedServers;
    var chipOrder = App.tickerServers.filter(function(id){ return picked.indexOf(id)!==-1; });
    var chipRank = function(a){ var i = chipOrder.indexOf(a.serverId); return i===-1 ? chipOrder.length : i; };
    var posts = App.rateAnnouncements.filter(function(a){ return ANNOUNCE_SHOW_ALL_SERVERS || picked.indexOf(a.serverId)!==-1; })
                                      .slice().sort(function(a,b){ return chipRank(a)-chipRank(b) || b.ts-a.ts; });
    if(!posts.length){
      track.style.animation = 'none';
      track.innerHTML = '<span class="ticker-item"><span class="dashboard-empty-title">'+(ANNOUNCE_SHOW_ALL_SERVERS ? 'ยังไม่มีประกาศ' : 'ยังไม่มีประกาศจากเซิร์ฟเวอร์ที่เลือก')+'</span><span class="dashboard-empty-detail">'+
        (ANNOUNCE_SHOW_ALL_SERVERS
          ? (App.isGuest ? 'เข้าสู่ระบบเพื่อลงประกาศรับ M' : 'กด "ลงประกาศ" เพื่อเริ่มประกาศรับ M')
          : (App.isGuest ? 'เข้าสู่ระบบเพื่อเลือกเซิร์ฟเวอร์และลงประกาศรับ M' : 'เลือกเซิร์ฟเวอร์ที่ต้องการดู หรือกด "ลงประกาศ" เพื่อเริ่มประกาศรับ M'))+'</span></span>';
      rebuildTickerLoop();
      return;
    }

    var items = posts.map(function(a){
      var sv = serverRateById(a.serverId);
      var parts = [];
      if(a.buy!=null) parts.push('<span class="buy">รับM '+fmtNum(a.buy)+'บ</span>');
      // ไม่โชว์เวลานับถอยหลังบนการ์ดแล้ว (ผู้ใช้ขอ 27 ก.ย. 2569) — ประกาศที่หมดเวลายังหายเองผ่าน tickTickerCountdowns
      // มีลิงก์ Facebook แนบมากับประกาศ (จำสำเนาไว้ตอนลงประกาศ) ให้กดชื่อแล้วไปหน้านั้นได้เลย
      var posterHtml = a.facebookUrl
        ? '<a class="poster" href="'+escapeHtml(/^https?:\/\//i.test(a.facebookUrl) ? a.facebookUrl : 'https://'+a.facebookUrl)+'" target="_blank" rel="noopener noreferrer">('+escapeHtml(a.userName)+')</a>'
        : '<span class="poster">('+escapeHtml(a.userName)+')</span>';
      return '<span class="ticker-item" data-announce-id="'+a.id+'">'+
        // ชื่อเซิร์ฟเป็นป้ายกรอบทองแบบชิปเซิร์ฟบนหัวแผง (ผู้ใช้ขอ 8 ต.ค. 2569 — เดิมตัวเล็กสีจางกลืนกับชื่อคนประกาศ)
        '<span class="ticker-item-main"><span class="ticker-server">'+escapeHtml(sv?sv.name:a.serverId)+'</span> '+posterHtml+'</span>'+
        '<span class="ticker-item-sub">'+parts.join(' / ')+'</span>'+
      '</span>';
    }).join('');

    // Render each real announcement once, retaining its countdown and profile link.
    track.style.animation = 'none';
    track.innerHTML = items;
    rebuildTickerLoop();
  }

  // ทุก 1 วิ: มีประกาศหมดเวลา → วาดแถบใหม่ (renderTicker ตัดอันที่หมดออก) + รายการ "ประกาศของฉัน" ถ้าเปิดอยู่
  // ไม่มีอันไหนหมด → แค่เดินช่อง "เหลือเวลา" ในหน้าต่างประกาศของฉัน (การ์ดบนแถบไม่มีตัวนับแล้ว)
  function tickTickerCountdowns(){
    var now = Date.now();
    var myOpen = !document.getElementById('myAnnouncementsOverlay').hidden;
    if(App.rateAnnouncements.some(function(a){ return a.expiresAt!=null && a.expiresAt<=now; })){
      renderTicker();
      if(myOpen) renderMyAnnouncements();
      return;
    }
    if(!myOpen) return;
    document.querySelectorAll('#myAnnouncementsList [data-expires-at]').forEach(function(el){
      el.textContent = 'เหลือเวลา '+fmtDuration(Math.max(0, parseInt(el.dataset.expiresAt, 10) - now));
    });
  }

  // ---------- merchant รับ/ขาย bar chart (real data from App.merchantLog) ----------
  // Hand-rolled inline SVG — no charting library, so nothing depends on a CDN script executing.
  // realized = กำไรจากที่ขาย (ยอดขาย − ต้นทุนของชิ้นที่ขาย) ต่างจาก profit (เงินสุทธิ = ขาย − ซื้อ ที่นับของที่ยังถืออยู่เป็นเงินออก)
  var MR_CHART_SERIES_KEYS = ['sell','buy','profit','realized'];
  var MR_CHART_SERIES_LABEL = { sell:'ขาย', buy:'ซื้อ', profit:'เงินสุทธิ', realized:'กำไรจากที่ขาย' };
  var MR_CHART_SERIES_COLOR = { sell:'#3fbd75', buy:'#ef5a56', profit:'#5b8ef4', realized:'#e9b949' };
  var MR_LOSS_COLOR = '#ef5a56';
  var hiddenMrChartSeries = { sell:false, buy:false, profit:false, realized:false };
  var mrChartTimeframe = 'today';
  var mrChartServerId = null;
  var mrChartServerUserChanged = false;
  var mrChartCategoryFilter = 'all';
  var mrChartGeom = null; // recomputed on each render; used by the hover handler

  // ---------- กราฟแท่ง/เส้น (ใช้ร่วมกันทั้งกราฟซื้อ–ขาย และยอดนักฟาร์ม) ----------
  // เส้นหยักขึ้นลง (ลูกค้าขอ 8 ต.ค. 2569 "แบบสัญลักษณ์ไฟฟ้า") — เลือกแยกต่อกราฟ จำไว้ในเครื่องนี้
  var CHART_TYPE_KEY = 'mvpwatch_charttype';
  var chartTypePref = store(CHART_TYPE_KEY, null) || {};
  function chartTypeOf(name){ return (chartTypePref || {})[name]==='line' ? 'line' : 'bar'; }
  function setChartType(name, type){
    chartTypePref = chartTypePref || {};
    chartTypePref[name] = type==='line' ? 'line' : 'bar';
    persist(CHART_TYPE_KEY, chartTypePref);
  }
  function syncChartTypeToggle(id, type){
    document.querySelectorAll('#'+id+' .seg-btn').forEach(function(b){
      var on = b.dataset.charttype===type;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  // โหมดเส้น + ช่วงที่มีแค่วันเดียว (วันนี้ / ทั้งหมดที่เพิ่งเริ่มบันทึกวันนี้) → แบ่ง 24 ชั่วโมงของวันนี้ ไม่งั้นเส้นเหลือจุดเดียว
  function chartHourly(cfg, type){ return type==='line' && cfg.unit==='day' && cfg.count===1; }
  function todayHourBuckets(){
    var now = new Date(), out = [];
    for(var h=0; h<24; h++){
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h);
      var hh = (h<10?'0':'')+h, nx = (h+1<10?'0':'')+(h+1);
      // future = ชั่วโมงที่ยังมาไม่ถึง — ไม่วาดจุด/เส้น (ไม่ใช่ 0)
      out.push({ key:farmBucketKey(d.getTime(), 'hour'), label:hh+':00', tooltipLabel:'วันนี้ '+hh+':00–'+nx+':00 น.', future:h>now.getHours() });
    }
    return out;
  }
  // จุดกลมขนาดคงที่บนจอ: เส้นยาวศูนย์หัวมน + non-scaling-stroke — กราฟยืดตามกล่องไม่เท่ากันสองแกน (preserveAspectRatio none)
  // ถ้าใช้ <circle> จะกลายเป็นวงรี · ขอบสีพื้นการ์ดกันจุดที่ซ้อนกันกลืนเป็นก้อนเดียว
  function chartDot(x, y, color, size){
    var d = 'M'+x.toFixed(1)+' '+y.toFixed(1)+'h0';
    return '<path d="'+d+'" style="stroke:var(--surface)" stroke-width="'+(size+3)+'" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'+
      '<path d="'+d+'" stroke="'+color+'" stroke-width="'+size+'" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
  }
  // เส้นละสี ผ่านทุกช่วงที่ผ่านมาแล้ว (ช่วงที่ไม่มีรายการ = 0) · จุดเฉพาะช่วงที่มียอด จะได้ไม่รกตรงเส้นศูนย์
  function chartLineParts(buckets, series, valueOf, colorOf, xCenter, yAt){
    var parts = [];
    series.forEach(function(s){
      var pts = [];
      buckets.forEach(function(b, i){ if(!b.future) pts.push({ x:xCenter(i), y:yAt(valueOf(b, s)), v:valueOf(b, s) }); });
      if(!pts.length) return;
      var color = colorOf(s);
      if(pts.length>1){
        parts.push('<polyline points="'+pts.map(function(p){ return p.x.toFixed(1)+','+p.y.toFixed(1); }).join(' ')+
          '" fill="none" stroke="'+color+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>');
      }
      pts.forEach(function(p){ if(p.v!==0 || pts.length===1) parts.push(chartDot(p.x, p.y, color, 7)); });
    });
    return parts;
  }
  // ชี้ในโหมดเส้น: เส้นแนวตั้ง + จุดใหญ่ของทุกเส้นที่ช่วงนั้น
  function chartHoverLineParts(b, series, valueOf, colorOf, cx, yAt, top, bottom){
    var bits = ['<line x1="'+cx.toFixed(1)+'" y1="'+top+'" x2="'+cx.toFixed(1)+'" y2="'+bottom+'" stroke="rgba(255,255,255,0.28)" stroke-width="1" vector-effect="non-scaling-stroke"/>'];
    if(!b.future) series.forEach(function(s){ bits.push(chartDot(cx, yAt(valueOf(b, s)), colorOf(s), 10)); });
    return bits;
  }

  // Bucket unit/count come from CHART_TIMEFRAME_CONFIG (shared with the farm chart) so both
  // pages tier day → week → month at the same breakpoints instead of always bucketing by day
  // (which used to render 365 unreadable slivers at "1 ปี").
  function mrChartGenerateBuckets(cfg, endOffsetUnits){
    var buckets = generateTimeBuckets(cfg.unit, cfg.count, endOffsetUnits);
    buckets.forEach(function(b){ b.sell = 0; b.buy = 0; });
    return buckets;
  }

  // กำไรจากที่ขายแล้ว ต่อการขายแต่ละบรรทัด = ยอดขาย − ต้นทุนของชิ้นที่ขาย (ซื้อก่อน-ขายก่อน แบบเดียวกับการ์ดในประวัติ
  // computeHistoryItemGroups — ลำดับรายการเหมือนกันทุกอย่าง ยอดรวมต่อไอเทมจึงเท่ากับ "กำไร" บนการ์ด) แล้วผูกกำไรไว้กับเวลาที่ขาย
  // → รวมเป็นรายวัน/รายเดือนได้ · ไม่หักเงินที่ซื้อของมาถือไว้ · ขายก่อนบันทึกซื้อ = ต้นทุนมาจากรายการซื้อที่บันทึกตามมา
  // (คิดให้การขายครั้งนั้น) · ชิ้นที่ยังไม่มีรายการซื้อเลย = ยังไม่หักต้นทุน (การ์ดก็คิดแบบเดียวกัน)
  // lines = [{entry, line, type}] ใหม่สุดก่อน (แบบ historyScopedLines) — ต้องครอบคลุมประวัติทั้งหมดของไอเทม ไม่ใช่แค่ช่วงที่เลือก
  function realizedSales(lines){
    var groups = {}, order = [], out = [];
    lines.forEach(function(t){
      var key = t.entry.serverId+'|'+(t.entry.category||'zeny')+'|'+t.line.name+'|'+JSON.stringify(t.line.slots||[]);
      if(!groups[key]){ groups[key] = []; order.push(key); }
      groups[key].push(t);
    });
    order.forEach(function(key){
      var lots = [], owed = [];
      groups[key].slice().reverse().forEach(function(t){          // เก่าสุดก่อน
        var qty = parseFloat(t.line.qty)||0, baht = lineBahtValue(t.entry, t.line);
        if(t.type==='buy'){
          if(qty<=0) return;
          var unitCost = baht/qty;
          while(qty>0 && owed.length){
            var o = owed[0], cover = Math.min(qty, o.qty);
            o.sale.cost += cover*unitCost; o.qty -= cover; qty -= cover;
            if(o.qty<=0) owed.shift();
          }
          if(qty>0) lots.push({ qty:qty, unitCost:unitCost });
          return;
        }
        var sale = { ts:t.entry.ts, sell:baht, cost:0 };
        out.push(sale);
        var need = qty;
        while(need>0 && lots.length){
          var lot = lots[0], take = Math.min(need, lot.qty);
          sale.cost += take*lot.unitCost; lot.qty -= take; need -= take;
          if(lot.qty<=0) lots.shift();
        }
        if(need>0) owed.push({ sale:sale, qty:need });
      });
    });
    out.forEach(function(x){ x.profit = x.sell - x.cost; });
    return out;
  }
  // บรรทัดซื้อ-ขายของกราฟ (เซิร์ฟ + หมวดของกราฟ ทุกช่วงเวลา) — เพดานแพ็กฟรี (ดูได้แค่วันนี้) เหมือนประวัติ
  function mrChartLines(serverId, categoryFilter){
    var cap = App.profile ? capStartTsForPlan(null, hasTradePlan()) : null;
    var out = [];
    App.merchantLog.forEach(function(e){
      if(serverId!=='all' && e.serverId!==serverId) return;
      if(categoryFilter && categoryFilter!=='all' && (e.category||'zeny')!==categoryFilter) return;
      if(cap!=null && e.ts<cap) return;
      var t = entryType(e);
      (e.lines||[]).forEach(function(l){ out.push({ entry:e, line:l, type:t }); });
    });
    out.sort(function(a,b){ return b.entry.ts-a.entry.ts; });
    return out;
  }

  function mrChartBuckets(tf, serverId, endOffsetUnits, categoryFilter, hourly){
    var cfg = mrChartCfg(tf, serverId, categoryFilter);
    var unit = hourly ? 'hour' : cfg.unit;
    var buckets = hourly ? todayHourBuckets() : mrChartGenerateBuckets(cfg, endOffsetUnits);
    if(hourly) buckets.forEach(function(b){ b.sell = 0; b.buy = 0; });
    var byKey = {};
    buckets.forEach(function(b){ byKey[b.key] = b; });
    App.merchantLog.forEach(function(e){
      if(serverId!=='all' && e.serverId!==serverId) return;
      if(categoryFilter && categoryFilter!=='all' && (e.category||'zeny')!==categoryFilter) return;
      var b = byKey[farmBucketKey(e.ts, unit)];
      if(!b) return;
      var t = entryTotals(e);
      var amount = t.baht + (t.zeny>0 && e.exchangeRate>0 ? farmZenyToBaht(t.zeny, e.exchangeRate) : 0);
      if(entryType(e)==='sell'){ b.sell += amount; }
      else { b.buy += amount; }
    });
    buckets.forEach(function(b){ b.profit = b.sell-b.buy; b.realized = 0; });
    realizedSales(mrChartLines(serverId, categoryFilter)).forEach(function(x){
      var b = byKey[farmBucketKey(x.ts, unit)];
      if(b) b.realized += x.profit;
    });
    return buckets;
  }

  function populateMrChartServerSelect(){
    var sel = document.getElementById('mrChartServerSelect');
    var ids = historyPickerServerIds();
    var invalid = mrChartServerId!=='all' && (mrChartServerId==null || ids.indexOf(mrChartServerId)===-1);
    if(!mrChartServerUserChanged || invalid) mrChartServerId = firstMyServerIn(ids);
    sel.innerHTML = ids.map(function(id){
      return '<option value="'+id+'">'+serverLabel(id)+'</option>';
    }).join('')+'<option value="all">ทั้งหมด</option>';
    sel.value = mrChartServerId;

    var tag = document.getElementById('mrChartServerTag');
    var tagNames = mrChartServerId==='all'
      ? ids.map(function(id){ var sv = serverRateById(id); return sv?sv.name:id; })
      : [(function(){ var sv = serverRateById(mrChartServerId); return sv ? sv.name : (mrChartServerId||''); })()];
    tag.innerHTML = tagNames.map(function(n){ return '<span class="farm-revenue-server">'+n+'</span>'; }).join('');
  }

  function niceStep(rough){
    var mag = Math.pow(10, Math.floor(Math.log10(rough||1)));
    var norm = rough / mag;
    var step = norm<1.5 ? 1 : norm<3 ? 2 : norm<7 ? 5 : 10;
    return step * mag;
  }

  // ---------- ยอดนักฟาร์ม (farm yield tracker) ----------
  var FARM_SERIES_COLOR = { earned:'#f2c94c', cost:'#ef5a56', profit:'#3fbd75', avgPerSession:'#c9a8f0' };
  var FARM_SERIES_LABEL = { earned:'ยอดรวม', cost:'ทุน', profit:'กำไร', avgPerSession:'เฉลี่ย/กั้ม' };
  var FARM_SERIES_KEYS = ['earned','cost','profit','avgPerSession'];

  function farmBucketVal(b, key){
    return farmChartUnit==='baht' ? (b[key+'Baht']||0) : (b[key]||0);
  }
  function farmUnitSuffix(){
    return farmChartUnit==='baht' ? ' บ' : ' z';
  }
  // TF ชุดเดียวใช้ร่วมกันทุกที่: กราฟกำไร 2 หน้า + ประวัติซื้อ-ขาย + ประวัติการฟาร์ม
  // unit/count = ความละเอียดของแท่งกราฟ, days/months/years = ช่วงย้อนหลังของ "ประวัติ"
  var CHART_TIMEFRAME_CONFIG = {
    'today': { unit:'day', count:1, label:'วันนี้', days:1 },
    '7d': { unit:'day', count:7, label:'7วัน', days:7 },
    '30d': { unit:'day', count:30, label:'30วัน', days:30 },
    '15d': { unit:'day', count:15, label:'15วัน', days:15 },
    '1m': { unit:'week', count:5, label:'1เดือน', months:1 },
    '3m': { unit:'month', count:3, label:'3เดือน', months:3 },
    '6m': { unit:'month', count:6, label:'6เดือน', months:6 },
    '1y': { unit:'month', count:12, label:'1ปี', years:1 },
    'all': { unit:'month', count:12, label:'ทั้งหมด' }
  };

  // จุดเริ่มของช่วงเวลาที่ TF ครอบคลุม (null = ทั้งหมด ไม่ตัดอะไรทิ้ง)
  function tfRangeStartTs(tf){
    var cfg = CHART_TIMEFRAME_CONFIG[tf];
    if(!cfg || tf==='all') return null;
    var d = new Date(); d.setHours(0,0,0,0);
    if(cfg.days) d.setDate(d.getDate()-(cfg.days-1));
    else if(cfg.months) d.setMonth(d.getMonth()-cfg.months);
    else if(cfg.years) d.setFullYear(d.getFullYear()-cfg.years);
    return d.getTime();
  }
  // "วันนี้" = เที่ยงคืนตามเวลาไทย (ไม่ขึ้นกับเขตเวลาในเครื่อง) — ตรงกับที่ฐานข้อมูลนับลิมิตบัญชีฟรีรายวัน
  function todayStartTs(){ var off = 7*3600000; return Math.floor((Date.now() + off) / 86400000) * 86400000 - off; }
  // บัญชีฟรี (ไม่มีสิทธิตามพารามิเตอร์ allowed) ดูประวัติย้อนหลังได้แค่วันนี้ — ไม่ว่าตัวกรอง
  // ช่วงเวลาที่เลือกไว้จะกว้างแค่ไหนก็ตาม (ข้อมูลจริงยังอยู่ครบ แค่ไม่โชว์เกินวันนี้ให้เห็น)
  function capStartTsForPlan(rawStartTs, allowed){
    if(allowed) return rawStartTs;
    var t = todayStartTs();
    return rawStartTs===null ? t : Math.max(rawStartTs, t);
  }

  // TF "ทั้งหมด" บนกราฟไม่มีจำนวนแท่งตายตัว — ย้อนไปถึงรายการแรกสุดที่มีจริง แล้วเลือก
  // ความละเอียด วัน/สัปดาห์/เดือน ให้แท่งไม่ถี่จนอ่านไม่ออก (เหมือนที่ 1 ปี ใช้แท่งเดือน)
  function tfConfigFor(tf, earliestTs){
    var cfg = CHART_TIMEFRAME_CONFIG[tf] || CHART_TIMEFRAME_CONFIG['7d'];
    if(tf!=='all') return cfg;
    if(!earliestTs) return { unit:'day', count:7, label:cfg.label };
    var now = new Date(); now.setHours(0,0,0,0);
    var start = new Date(earliestTs); start.setHours(0,0,0,0);
    var days = Math.floor((now.getTime()-start.getTime())/86400000)+1;
    if(days<=31) return { unit:'day', count:Math.max(1,days), label:cfg.label };
    // นับจากเลขสัปดาห์ (สัปดาห์เริ่มวันพุธ ตาม farmWeekIndex) ไม่ใช่ days/7 — ไม่งั้นรายการแรกสุดอาจตกอยู่ก่อนแท่งเก่าสุด
    // แล้วหายไปจากกราฟ/ยอดรวม "ทั้งหมด" (เช่น เริ่มบันทึกวันเสาร์ ห่าง 40 วัน ได้ 6 แท่ง แต่ต้องใช้ 7)
    if(days<=182){
      var weeks = farmWeekIndex(now.getTime()) - farmWeekIndex(start.getTime()) + 1;
      return { unit:'week', count:Math.max(1,weeks), label:cfg.label };
    }
    var months = (now.getFullYear()-start.getFullYear())*12 + (now.getMonth()-start.getMonth()) + 1;
    return { unit:'month', count:Math.min(Math.max(1,months),60), label:cfg.label };
  }

  function farmEarliestTs(serverId){
    var min = null;
    App.farmLog.forEach(function(e){ if(e.serverId!==serverId) return; if(min===null || e.ts<min) min = e.ts; });
    return min;
  }
  function mrEarliestTs(serverId, categoryFilter){
    var min = null;
    App.merchantLog.forEach(function(e){
      if(serverId!=='all' && e.serverId!==serverId) return;
      if(categoryFilter && categoryFilter!=='all' && (e.category||'zeny')!==categoryFilter) return;
      if(min===null || e.ts<min) min = e.ts;
    });
    return min;
  }
  function farmChartCfg(){
    return tfConfigFor(farmTimeframe, farmTimeframe==='all' ? farmEarliestTs(App.farmServerId) : null);
  }
  function mrChartCfg(tf, serverId, categoryFilter){
    return tfConfigFor(tf, tf==='all' ? mrEarliestTs(serverId, categoryFilter) : null);
  }
  var hiddenFarmSeries = { earned:false, cost:false, profit:false, avgPerSession:false };
  var farmTimeframe = 'today';
  var farmChartUnit = 'zeny';
  var farmChartGeom = null;

  function farmCostRows(serverId){
    if(!App.farmCostItems[serverId]) App.farmCostItems[serverId] = [{ id:uid(), name:'', price:'', qty:'', currency:'zeny' }];
    return App.farmCostItems[serverId];
  }

  function farmExchangeRate(serverId){
    var v = App.farmExchangeRates[serverId];
    return v!=null && v!=='' ? parseFloat(v) : 0;
  }

  function farmZenyToBaht(zeny, rate){
    return (zeny/1000000)*rate;
  }
  function farmBahtToZeny(baht, rate){
    return rate>0 ? (baht/rate)*1000000 : 0;
  }

  function merchantExchangeRate(serverId){
    var v = App.merchantExchangeRates[serverId];
    return v!=null && v!=='' ? parseFloat(v) : 0;
  }

  function farmCostBreakdown(serverId){
    var zenyTotal = 0, bahtTotal = 0, hasBaht = false;
    farmCostRows(serverId).forEach(function(r){
      var lineTotal = (parseFloat(r.price)||0)*(parseFloat(r.qty)||0);
      if((r.currency||'zeny')==='baht'){ bahtTotal += lineTotal; hasBaht = true; }
      else zenyTotal += lineTotal;
    });
    var rate = farmExchangeRate(serverId);
    var bahtConverted = rate>0 ? (bahtTotal/rate)*1000000 : 0;
    return { zenyTotal:zenyTotal, bahtTotal:bahtTotal, bahtConverted:bahtConverted, total:zenyTotal+bahtConverted, rate:rate, hasBaht:hasBaht };
  }

  function farmCostTotal(serverId){
    return farmCostBreakdown(serverId).total;
  }

  function farmSnapshotCostRows(serverId){
    return farmCostRows(serverId).map(function(r){ return { id:r.id, name:r.name, price:r.price, qty:r.qty, currency:r.currency||'zeny' }; });
  }

  // หน้าฟาร์มใช้ dropdown ตัวเดียวคุมทั้ง "ช่องกรอกต้นทุน" และ "กราฟ/ประวัติการฟาร์ม"
  // เลยต้องโชว์เซิร์ฟที่เคยมีข้อมูลฟาร์มไว้ด้วย ไม่งั้นเลิกเล่นเซิร์ฟไหนแล้วประวัติเซิร์ฟนั้นจะเข้าไม่ถึงเลย
  // เซิร์ฟที่พักอยู่จะดูย้อนหลังได้อย่างเดียว กรอกใหม่ไม่ได้ (ดู renderFarmRetiredState)
  // ไม่กรองเซิร์ฟพักที่ซ่อนไว้ — ใช้สำหรับหน้าตั้งค่า (เหมือน rawHistoryServerIds)
  function rawFarmServerIds(){
    var ids = myServerIds().slice();
    App.farmLog.forEach(function(e){ if(e.serverId && ids.indexOf(e.serverId)===-1) ids.push(e.serverId); });
    Object.keys(App.farmCostItems||{}).forEach(function(id){
      if(ids.indexOf(id)===-1 && (App.farmCostItems[id]||[]).length) ids.push(id);
    });
    return ids;
  }
  // ตัดเซิร์ฟพักที่ผู้ใช้ซ่อนไว้ออก (ดู isHistoryServerShown) — เซิร์ฟที่เล่นอยู่ (myServerIds) ไม่ถูกกรองอยู่แล้ว
  function farmServerIds(){
    return rawFarmServerIds().filter(isHistoryServerShown);
  }
  function populateFarmServerSelect(){
    var sel = document.getElementById('farmServerSelect');
    var ids = farmServerIds();
    if(ids.indexOf(App.farmServerId)===-1){
      // เซิร์ฟของรายการที่กำลังแก้ถูกซ่อน/พักระหว่างไปหน้าอื่น → ยกเลิกการแก้ไขก่อนสลับเซิร์ฟ (คืนชุดต้นทุนของเซิร์ฟนั้น)
      if(editingFarmId){ cancelFarmEdit(); toast('ยกเลิกการแก้ไขแล้ว — เซิร์ฟเวอร์ของรายการนี้ถูกซ่อนอยู่', 4000); }
      App.farmServerId = ids[0] || null;
      saveFarmServer();
    }
    sel.innerHTML = ids.map(function(id){ return '<option value="'+id+'">'+serverLabel(id)+'</option>'; }).join('');
    sel.value = App.farmServerId;
  }

  function renderFarmExchangeRate(){
    var input = document.getElementById('farmExRateInput');
    var v = App.farmExchangeRates[App.farmServerId];
    input.value = v!=null && v!=='' ? Number(v).toLocaleString('th-TH') : '';
    input.classList.remove('farm-exrate-invalid');
    document.getElementById('farmExRateError').hidden = true;
  }

  function renderFarmMapName(){
    document.getElementById('farmMapInput').value = App.farmMapNames[App.farmServerId] || '';
  }

  function updateFarmCostSummary(){
    var bd = farmCostBreakdown(App.farmServerId);
    document.getElementById('farmCostTotal').textContent = fmtNum(bd.total)+' z';
  }

  function renderFarmCostItems(){
    var rows = farmCostRows(App.farmServerId);
    var removable = rows.length > 1;
    document.getElementById('farmCostItems').innerHTML = rows.map(function(r, rowIdx){
      var currency = r.currency || 'zeny';
      return '<div class="farm-cost-row" data-row-id="'+r.id+'">'+
        '<span class="mr-row-index">'+(rowIdx+1)+'.</span>'+
        '<input type="text" class="farm-cost-name" maxlength="120" placeholder="วิง, เร่ง, กั้ม" value="'+(r.name||'').replace(/"/g,'&quot;')+'">'+
        '<input type="number" class="farm-cost-qty" placeholder="จำนวน" value="'+(r.qty===''||r.qty==null?'':r.qty)+'">'+
        '<input type="text" inputmode="numeric" class="farm-cost-price" placeholder="ราคา" value="'+(r.price===''||r.price==null?'':fmtNum(r.price))+'">'+
        '<select class="farm-cost-currency">'+
          '<option value="zeny"'+(currency==='zeny'?' selected':'')+'>Zeny</option>'+
          '<option value="baht"'+(currency==='baht'?' selected':'')+'>บาท</option>'+
        '</select>'+
        '<button type="button" class="mr-row-remove" data-remove-row="'+r.id+'"'+(removable?'':' disabled')+'>✕</button>'+
      '</div>';
    }).join('');
    updateFarmCostSummary();
  }

  function farmRareItemsTotal(){
    return farmRareItemRows.reduce(function(s,r){ return s + (parseFloat(r.price)||0)*farmRareQty(r); }, 0);
  }

  function renderFarmRareItems(){
    var rows = farmRareItemRows;
    var removable = rows.length > 1;
    document.getElementById('farmRareItems').innerHTML = rows.map(function(r, rowIdx){
      var currency = r.currency || 'zeny';
      // จำนวน 0 = รอบนี้ไม่ดรอป (ไม่นับ) → แถวจางลง ให้เห็นว่าแถวไหนนับในรอบนี้
      return '<div class="farm-rare-row'+(farmRareQty(r)===0 ? ' farm-rare-off' : '')+'" data-row-id="'+r.id+'">'+
        '<span class="mr-row-index">'+(rowIdx+1)+'.</span>'+
        '<input type="text" class="farm-rare-name" maxlength="120" placeholder="Elu, Ori, Card" value="'+(r.name||'').replace(/"/g,'&quot;')+'">'+
        '<input type="number" class="farm-rare-qty" placeholder="จำนวน" title="จำนวนที่ดรอปรอบนี้ — 0 = ไม่ดรอป ไม่นับ" value="'+(r.qty===''||r.qty==null?'':r.qty)+'" min="0">'+
        '<input type="text" inputmode="numeric" class="farm-rare-price" placeholder="ราคา" value="'+(r.price===''||r.price==null?'':fmtNum(r.price))+'">'+
        '<select class="farm-rare-currency">'+
          '<option value="zeny"'+(currency==='zeny'?' selected':'')+'>Zeny</option>'+
          '<option value="baht"'+(currency==='baht'?' selected':'')+'>บาท</option>'+
        '</select>'+
        '<button type="button" class="mr-row-remove" data-remove-rare-row="'+r.id+'"'+(removable?'':' disabled')+'>✕</button>'+
      '</div>';
    }).join('');
  }

  function farmWeekIndex(ts){
    var days = Math.floor((new Date(ts) - new Date(2020,0,1))/86400000);
    return Math.floor(days/7);
  }
  function farmWeekRangeLabel(weekIdx){
    var start = new Date(new Date(2020,0,1).getTime() + weekIdx*7*86400000);
    var end = new Date(start.getTime() + 6*86400000);
    return start.toLocaleDateString('th-TH',{day:'numeric',month:'short'})+' - '+end.toLocaleDateString('th-TH',{day:'numeric',month:'short'});
  }
  function farmBucketKey(ts, unit){
    var d = new Date(ts);
    if(unit==='hour') return d.toDateString()+' '+d.getHours();
    if(unit==='week') return 'w'+farmWeekIndex(ts);
    if(unit==='month') return d.getFullYear()+'-'+d.getMonth();
    return d.toDateString();
  }

  function farmBeShort(d){ return String(d.getFullYear()+543).slice(-2); }

  // Shared day/week/month bucket generator — used by both the farm and merchant charts
  // so a given timeframe tiers to the same granularity (and bar count) on either page.
  function generateTimeBuckets(unit, count, endOffsetUnits){
    endOffsetUnits = endOffsetUnits || 0;
    var now = new Date();
    var buckets = [];
    for(var i=count-1;i>=0;i--){
      var idx = i + endOffsetUnits*count;
      var d, label;
      if(unit==='week'){
        d = new Date(now.getFullYear(), now.getMonth(), now.getDate()-idx*7);
        label = farmWeekRangeLabel(farmWeekIndex(d.getTime()));
      } else if(unit==='month'){
        d = new Date(now.getFullYear(), now.getMonth()-idx, 1);
        label = d.toLocaleDateString('th-TH',{month:'short'});
      } else {
        d = new Date(now.getFullYear(), now.getMonth(), now.getDate()-idx);
        label = d.toLocaleDateString('th-TH',{day:'numeric',month:'short'});
      }
      var tooltipLabel = label+' '+farmBeShort(d);
      buckets.push({ key:farmBucketKey(d.getTime(),unit), label:label, tooltipLabel:tooltipLabel });
    }
    return buckets;
  }

  function farmGenerateBuckets(unit, count, endOffsetUnits){
    var buckets = unit==='hour' ? todayHourBuckets() : generateTimeBuckets(unit, count, endOffsetUnits);
    buckets.forEach(function(b){
      b.earned=0; b.cost=0; b.profit=0; b.count=0; b.earnedBaht=0; b.costBaht=0; b.profitBaht=0;
    });
    return buckets;
  }

  function farmBuckets(serverId, unit, count, endOffsetUnits){
    var buckets = farmGenerateBuckets(unit, count, endOffsetUnits);
    var byKey = {};
    buckets.forEach(function(b){ byKey[b.key] = b; });
    App.farmLog.forEach(function(e){
      if(e.serverId!==serverId) return;
      var b = byKey[farmBucketKey(e.ts, unit)];
      if(!b) return;
      b.earned += e.earned; b.profit += e.profit; b.cost += e.cost; b.count += (e.count||1);
      if(e.exchangeRate>0){
        b.earnedBaht += farmZenyToBaht(e.earned, e.exchangeRate);
        b.profitBaht += farmZenyToBaht(e.profit, e.exchangeRate);
        b.costBaht += farmZenyToBaht(e.cost, e.exchangeRate);
      }
    });
    buckets.forEach(function(b){
      b.avgPerSession = b.count>0 ? b.profit/b.count : 0;
      b.avgPerSessionBaht = b.count>0 ? b.profitBaht/b.count : 0;
    });
    return buckets;
  }

  function renderFarmChart(){
    hideFarmChartHover();
    // บัญชีฟรี (ไม่มีแพ็กยอดนักฟาร์ม) ดูกราฟได้แค่วันนี้ — กติกาเดียวกับประวัติการฟาร์ม (farmRangeAllowed)
    // ต้องบังคับก่อน farmChartCfg() ด้านล่าง · ตัวเลขสรุป (renderFarmKpi) ถูกเรียกจากในนี้ จึงใช้ช่วงเดียวกัน
    var farmChartAllowed = !App.profile || hasFarmPlan();
    if(!farmChartAllowed) farmTimeframe = 'today';
    lockHistoryRangeSelect(document.getElementById('farmTimeframeSelect'), farmChartAllowed, CHART_RANGE_LOCK_TITLE);
    var serverTagEl = document.getElementById('farmRevenueServerTag');
    var curServer = serverRateById(App.farmServerId);
    serverTagEl.textContent = curServer ? curServer.name : '';
    var svg = document.getElementById('farmChartSvg');
    var cfg = farmChartCfg();
    var chartType = chartTypeOf('farm');
    syncChartTypeToggle('farmChartTypeToggle', chartType);
    var hourly = chartHourly(cfg, chartType);
    var buckets = farmBuckets(App.farmServerId, hourly ? 'hour' : cfg.unit, hourly ? 24 : cfg.count, 0);
    var series = FARM_SERIES_KEYS.filter(function(s){ return !hiddenFarmSeries[s]; });
    var W=640, H=220, padL=52, padR=8, padT=10, padB=22;
    var plotW = W-padL-padR, plotH = H-padT-padB;
    var n = buckets.length;

    var allVals = [0];
    series.forEach(function(s){ buckets.forEach(function(b){ allVals.push(farmBucketVal(b,s)); }); });
    var rawMin = Math.min.apply(null, allVals), rawMax = Math.max.apply(null, allVals);
    var step = niceStep((rawMax-rawMin)/4 || rawMax*0.1 || 1);
    var yMin = Math.floor(rawMin/step)*step;
    var yMax = Math.ceil(rawMax/step)*step;
    if(yMax===yMin) yMax = yMin+step;

    var slotW = plotW/n;
    function xSlot(i){ return padL + i*slotW; }
    function yAt(v){ return padT + plotH - ((v-yMin)/(yMax-yMin))*plotH; }
    var y0 = yAt(0);

    var parts = [], lineParts = null;
    var gridCount = (yMax-yMin)/step;
    for(var g=0; g<=gridCount; g++){
      var gv = yMin + g*step, gy = yAt(gv);
      parts.push('<line x1="'+padL+'" y1="'+gy+'" x2="'+(W-padR)+'" y2="'+gy+'" stroke="#262832" stroke-width="1"/>');
      parts.push('<text x="'+(padL-6)+'" y="'+(gy+3)+'" text-anchor="end" font-size="9" fill="#8b8d98">'+fmtNum(gv)+'</text>');
    }
    var everyN = Math.max(1, Math.ceil(n/8));
    for(var i=0;i<n;i+=everyN){
      parts.push('<text x="'+(xSlot(i)+slotW/2)+'" y="'+(H-6)+'" text-anchor="middle" font-size="9" fill="#8b8d98">'+buckets[i].label+'</text>');
    }
    if(!App.farmLog.some(function(e){ return e.serverId===App.farmServerId; })){
      parts.push('<text x="'+(W/2)+'" y="'+(H/2)+'" text-anchor="middle" font-size="11" fill="#8b8d98">ยังไม่มีข้อมูลการฟาร์ม — บันทึกกั้มแรกทางด้านขวา</text>');
    } else if(chartType==='line'){
      // วาดหลังเส้นศูนย์ (ด้านล่าง) ให้เส้นอยู่บนสุด
      lineParts = chartLineParts(buckets, series, farmBucketVal, function(s){ return FARM_SERIES_COLOR[s]; },
        function(i){ return xSlot(i)+slotW/2; }, yAt);
    } else {
      var groupPad = n<=1 ? 0.32 : 0.16;
      var groupW = slotW*(1-groupPad*2);
      var barGap = groupW*0.08;
      var barW = (groupW - barGap*(series.length-1))/Math.max(series.length,1);
      buckets.forEach(function(b,i){
        var groupX = xSlot(i) + slotW*groupPad;
        series.forEach(function(s, si){
          var bx = groupX + si*(barW+barGap);
          var v = farmBucketVal(b,s);
          var y1 = yAt(v), y2 = y0;
          var top = Math.min(y1,y2), h = Math.max(Math.abs(y1-y2), 1);
          parts.push('<rect x="'+bx.toFixed(1)+'" y="'+top.toFixed(1)+'" width="'+barW.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="'+FARM_SERIES_COLOR[s]+'"/>');
        });
      });
    }
    if(yMin<0){
      parts.push('<line x1="'+padL+'" y1="'+y0.toFixed(1)+'" x2="'+(W-padR)+'" y2="'+y0.toFixed(1)+'" stroke="#3a3c48" stroke-width="1"/>');
    }
    if(lineParts) parts = parts.concat(lineParts);
    parts.push('<g id="farmChartHoverLayer"></g>');
    svg.setAttribute('viewBox','0 0 '+W+' '+H);
    svg.setAttribute('aria-label', chartType==='line' ? 'กราฟเส้นยอดฟาร์ม' : 'กราฟยอดฟาร์มรายวัน');
    svg.innerHTML = parts.join('');

    farmChartGeom = { W:W, H:H, padL:padL, plotW:plotW, padT:padT, n:n, slotW:slotW, xSlot:xSlot, yAt:yAt, buckets:buckets, type:chartType };
    renderFarmChartLegend(buckets);
    renderFarmSeriesFilter();
    renderFarmKpi();
  }

  function renderFarmSeriesFilter(){
    var shown = FARM_SERIES_KEYS.filter(function(s){ return !hiddenFarmSeries[s]; });
    var hidden = FARM_SERIES_KEYS.filter(function(s){ return hiddenFarmSeries[s]; });
    document.getElementById('farmSeriesChips').innerHTML = shown.map(function(s){
      var color = FARM_SERIES_COLOR[s];
      return '<span class="farm-series-chip" style="background:color-mix(in srgb, '+color+' 20%, transparent)">'+
        '<span class="cl-dot" style="background:'+color+'"></span>'+FARM_SERIES_LABEL[s]+
        '<button type="button" class="farm-series-chip-x" data-farm-legend-remove="'+s+'" aria-label="ซ่อนเส้น '+FARM_SERIES_LABEL[s]+'">✕</button></span>';
    }).join('');
    var dropdownBtn = document.getElementById('farmSeriesDropdownBtn');
    dropdownBtn.hidden = !hidden.length;
    var dropdown = document.getElementById('farmSeriesDropdown');
    dropdown.innerHTML = hidden.map(function(s){
      var color = FARM_SERIES_COLOR[s];
      return '<button type="button" class="farm-series-dropdown-item" data-farm-legend-add="'+s+'"><span class="cl-dot" style="background:'+color+'"></span>'+FARM_SERIES_LABEL[s]+'</button>';
    }).join('') || '<span class="farm-series-dropdown-empty">แสดงครบทุกรายการแล้ว</span>';
  }

  function renderFarmChartLegend(buckets){
    var el = document.getElementById('farmChartLegend');
    var totals = { earned:0, cost:0, profit:0, count:0, earnedBaht:0, costBaht:0, profitBaht:0 };
    buckets.forEach(function(b){
      totals.earned+=b.earned; totals.cost+=b.cost; totals.profit+=b.profit; totals.count+=b.count;
      totals.earnedBaht+=b.earnedBaht; totals.costBaht+=b.costBaht; totals.profitBaht+=b.profitBaht;
    });
    var displayVals = {
      earned: farmChartUnit==='baht'?totals.earnedBaht:totals.earned,
      cost: farmChartUnit==='baht'?totals.costBaht:totals.cost,
      profit: farmChartUnit==='baht'?totals.profitBaht:totals.profit,
      avgPerSession: totals.count>0 ? (farmChartUnit==='baht'?totals.profitBaht:totals.profit)/totals.count : 0
    };
    var unit = farmUnitSuffix();
    var row = FARM_SERIES_KEYS.map(function(s){
      var off = hiddenFarmSeries[s];
      var countSuffix = s==='avgPerSession' ? ' <span style="color:var(--text-dim);font-weight:400">('+totals.count+' กั้ม)</span>' : '';
      return '<button type="button" class="chart-legend-item chart-legend-dir'+(off?' off':'')+'" data-farm-legend="'+s+'">'+
        '<span class="cl-dot" style="background:'+FARM_SERIES_COLOR[s]+'"></span>'+FARM_SERIES_LABEL[s]+
        ' <b style="color:'+FARM_SERIES_COLOR[s]+'">'+fmtNum(displayVals[s])+unit+'</b>'+countSuffix+'</button>';
    }).join('');
    el.innerHTML = '<div class="chart-legend-row">'+row+'</div>';
  }

  function renderFarmKpi(){
    var cfg = farmChartCfg();
    var cur = farmBuckets(App.farmServerId, cfg.unit, cfg.count, 0);
    var prev = farmBuckets(App.farmServerId, cfg.unit, cfg.count, 1);
    function sum(arr,k){ return arr.reduce(function(s,b){ return s+b[k]; }, 0); }
    var profitKey = farmChartUnit==='baht' ? 'profitBaht' : 'profit';
    var unit = farmUnitSuffix();
    var curProfit = sum(cur,profitKey);
    var prevProfit = sum(prev,profitKey);
    var valueEl = document.getElementById('farmKpiValue');
    valueEl.textContent = (curProfit<0?'-':'')+fmtNum(Math.abs(curProfit))+unit;
    valueEl.style.color = curProfit>=0 ? FARM_SERIES_COLOR.profit : FARM_LOSS_COLOR;
    document.getElementById('farmKpiPeriod').textContent = '('+cfg.label+')';
    var deltaEl = document.getElementById('farmKpiDelta');
    if(prevProfit!==0){
      var deltaPct = (curProfit-prevProfit)/Math.abs(prevProfit)*100;
      deltaEl.hidden = false;
      deltaEl.className = 'farm-kpi-delta '+(deltaPct>=0?'up':'down');
      deltaEl.textContent = (deltaPct>=0?'▲ ':'▼ ')+Math.abs(deltaPct).toFixed(1)+'%';
    } else {
      deltaEl.hidden = true;
    }
    var totalCount = sum(cur,'count');
    var avgLineEl = document.getElementById('farmKpiAvgLine');
    if(totalCount>0){
      var avgPerSession = curProfit/totalCount;
      avgLineEl.textContent = 'เฉลี่ย/กั้ม: '+(avgPerSession<0?'-':'')+fmtNum(Math.abs(avgPerSession))+unit+' ('+totalCount+' กั้ม)';
    } else {
      avgLineEl.textContent = '';
    }
  }

  var FARM_LOSS_COLOR = '#ef5a56';

  function handleFarmChartHover(evt){
    if(!farmChartGeom) return;
    var g = farmChartGeom;
    var svg = document.getElementById('farmChartSvg');
    var rect = svg.getBoundingClientRect();
    var relX = ((evt.clientX-rect.left)/rect.width)*g.W;
    var idx = Math.floor((relX-g.padL)/g.slotW);
    idx = Math.max(0, Math.min(g.n-1, idx));
    // เส้นรายชั่วโมง: ชั่วโมงที่ยังมาไม่ถึงไม่มีจุด → ชี้ได้ถึงชั่วโมงปัจจุบัน
    while(idx>0 && g.buckets[idx].future) idx--;

    var layer = document.getElementById('farmChartHoverLayer');
    var slotX = g.xSlot(idx);
    var centerX = slotX + g.slotW/2;
    var b = g.buckets[idx];
    var series = FARM_SERIES_KEYS.filter(function(s){ return !hiddenFarmSeries[s]; });
    var svgBits = g.type==='line'
      ? chartHoverLineParts(b, series, farmBucketVal, function(s){ return FARM_SERIES_COLOR[s]; }, centerX, g.yAt, g.padT, g.H-22)
      : ['<rect x="'+slotX.toFixed(1)+'" y="'+g.padT+'" width="'+g.slotW.toFixed(1)+'" height="'+(g.H-22-g.padT)+'" fill="rgba(255,255,255,0.05)"/>'];
    var rows = [];
    var hoverUnit = farmUnitSuffix();
    series.forEach(function(s){
      var color = FARM_SERIES_COLOR[s];
      var v = farmBucketVal(b,s);
      rows.push('<div class="ct-row"><span class="ct-key"><span class="ct-swatch" style="background:'+color+'"></span>'+FARM_SERIES_LABEL[s]+'</span><span class="ct-val" style="color:'+color+'">'+fmtNum(v)+hoverUnit+'</span></div>');
    });
    if(b.count>0){
      rows.push('<div class="ct-row"><span class="ct-key">จำนวนกั้ม</span><span class="ct-val">'+b.count+' กั้ม</span></div>');
    }
    if(layer) layer.innerHTML = svgBits.join('');

    var tip = document.getElementById('farmChartTooltip');
    tip.innerHTML = '<span class="ct-time">'+(b.tooltipLabel||b.label)+'</span>'+rows.join('');
    var wrapW = document.getElementById('farmChartWrap').clientWidth;
    var tipLeft = (centerX/g.W)*wrapW + 10;
    if(tipLeft+150>wrapW) tipLeft = (centerX/g.W)*wrapW - 150;
    tip.style.left = Math.max(4, tipLeft)+'px';
    tip.hidden = false;
  }

  function hideFarmChartHover(){
    document.getElementById('farmChartTooltip').hidden = true;
    var layer = document.getElementById('farmChartHoverLayer');
    if(layer) layer.innerHTML = '';
  }

  var farmHistoryPage = 0;
  var farmHistoryRange = 'today';
  // กดซ่อนการ์ดวันไหน = เหลือแสดงแค่ใบล่าสุดของวันนั้น (rows[0] เพราะ sort ใหม่สุดก่อนไว้แล้ว)
  var farmHistoryDayCollapsed = {};
  // รายการที่เพิ่งกดบันทึกล่าสุด — ติดป้าย "ล่าสุด" (แดง) จนกว่าจะบันทึกรายการถัดไป (ป้ายย้ายไปใบใหม่) หรือรีเฟรชหน้า
  // เก็บในหน่วยความจำอย่างเดียว ไม่บันทึกลงเครื่อง/คลาวด์ · การแก้ไขรายการเดิม (✎) ไม่ติดป้าย
  var farmNewEntryId = null;
  var editingFarmId = null;
  // ค่าในฟอร์มตอนเริ่มแก้ (JSON) — เทียบตอนคลิกนอกกล่อง: เปลี่ยนไปแล้ว = ถามก่อนยกเลิก (ดู farmEditFormState)
  var farmEditBaseline = null;
  var farmEditCostBackup = null;
  var farmOcActive = false;
  var farmOcHintAcknowledged = false;
  var farmRareItemRows = [{ id:uid(), name:'', price:'', qty:'', currency:'zeny' }];
  var FARM_HISTORY_PAGE_SIZE = 5;
  var FARM_HISTORY_PAGE_SIZE_OPTIONS = [5,10,15,20,30];

  function renderFarmHistory(){
    var farmRangeAllowed = !App.profile || hasFarmPlan();
    if(!farmRangeAllowed) farmHistoryRange = 'today';
    lockHistoryRangeSelect(document.getElementById('farmHistoryRange'), farmRangeAllowed);
    renderFreeQuotaNotes();
    var list = document.getElementById('farmHistoryList');
    var pag = document.getElementById('farmHistoryPagination');
    // ประวัติการฟาร์มใช้ TF ชุดเดียวกับกราฟ ไม่ต้องเลือกวันที่เริ่ม-สิ้นสุดเองแล้ว
    var startTs = capStartTsForPlan(tfRangeStartTs(farmHistoryRange), hasFarmPlan());
    var entries = App.farmLog.filter(function(e){
      return e.serverId===App.farmServerId && (startTs===null || e.ts>=startTs);
    });
    entries.sort(function(a,b){ return b.ts-a.ts; });

    // จัดกลุ่มตามวันที่จากรายการทั้งหมดก่อน แล้วค่อยแบ่งหน้าโดยนับเป็น "วัน" (ไม่ใช่นับรายการ)
    var allDayOrder = [], allDayGroups = {};
    entries.forEach(function(e){
      var dk = mrDateStr(new Date(e.ts));
      if(!allDayGroups[dk]){ allDayGroups[dk] = { ts:e.ts, rows:[] }; allDayOrder.push(dk); }
      allDayGroups[dk].rows.push(e);
    });

    var summaryCount = entries.reduce(function(s,e){ return s+(e.count||1); }, 0);
    var summaryProfit = entries.reduce(function(s,e){ return s+e.profit; }, 0);
    var summaryHasRate = entries.some(function(e){ return e.exchangeRate>0; });
    var summaryBaht = entries.reduce(function(s,e){
      return s + (e.exchangeRate>0 ? farmZenyToBaht(e.profit, e.exchangeRate) : 0);
    }, 0);
    var summaryBahtText = summaryHasRate ? '<span style="color:#f3d48e"> = '+(summaryProfit>=0?'+':'')+fmtNum(summaryBaht)+' บ</span>' : '';
    var summaryEl = document.getElementById('farmHistorySummary');
    if(entries.length){
      summaryEl.innerHTML = '<span class="farm-history-summary-count">'+allDayOrder.length+' วัน</span><span class="farm-history-summary-count">'+summaryCount+' กั้ม</span><span class="farm-history-summary-profit '+(summaryProfit>=0?'farm-profit-pos':'farm-profit-neg')+'">กำไรรวม '+(summaryProfit>=0?'+':'')+fmtNum(summaryProfit)+' z</span>'+summaryBahtText;
    } else {
      summaryEl.textContent = '';
    }

    if(!entries.length){
      list.innerHTML = '<p class="mr-empty">ไม่มีประวัติการฟาร์มในช่วงที่เลือกสำหรับเซิร์ฟเวอร์นี้</p>';
      pag.innerHTML = '';
      return;
    }

    var totalPages = Math.max(1, Math.ceil(allDayOrder.length/FARM_HISTORY_PAGE_SIZE));
    if(farmHistoryPage > totalPages-1) farmHistoryPage = totalPages-1;
    if(farmHistoryPage < 0) farmHistoryPage = 0;
    var pageDayKeys = allDayOrder.slice(farmHistoryPage*FARM_HISTORY_PAGE_SIZE, farmHistoryPage*FARM_HISTORY_PAGE_SIZE+FARM_HISTORY_PAGE_SIZE);

    function farmHistoryEntryHtml(e, displayIndex){
      var pos = e.profit>=0;
      var count = e.count || 1;
      var hasRate = e.exchangeRate>0;
      var costBahtText = hasRate ? ' = '+fmtNum(farmZenyToBaht(e.cost, e.exchangeRate))+' บ' : '';
      var profitBahtText = hasRate ? ' = '+(pos?'+':'')+fmtNum(farmZenyToBaht(e.profit, e.exchangeRate))+' บ' : '';
      var earnedBahtText = hasRate ? ' = '+fmtNum(farmZenyToBaht(e.earned, e.exchangeRate))+' บ' : '';
      var avgProfit = e.profit / count;
      var avgProfitBahtText = hasRate ? ' = '+(pos?'+':'')+fmtNum(farmZenyToBaht(avgProfit, e.exchangeRate))+' บ' : '';
      var mapChip = e.mapName ? '<span class="farm-history-chip farm-history-map">Map: '+escapeHtml(e.mapName)+'</span>' : '';
      var rareTag = (e.rareItems||[]).filter(function(r){ return r.name; }).map(function(r){
        var qtySuffix = r.qty>1 ? ' x'+r.qty : '';
        var rareUnit = (r.currency||'zeny')==='baht' ? 'บ' : 'z';
        return r.price
          ? '<span class="farm-rare-tag sold">🎁 '+escapeHtml(r.name)+qtySuffix+' +'+fmtNum(r.price*r.qty)+' '+rareUnit+'</span>'
          : '<span class="farm-rare-tag pending">🎁 '+escapeHtml(r.name)+qtySuffix+' (รอขาย)</span>';
      }).join('');
      return '<div class="mr-entry farm-history-entry farm-history-alt-'+(displayIndex%2===0?'odd':'even')+(e.id===editingFarmId?' editing':'')+'" data-farm-entry-id="'+e.id+'">'+
        '<div class="farm-history-entry-head"><div class="farm-history-meta"><span class="farm-history-time">'+fmtTimeShort(e.ts)+'</span>'+(e.id===farmNewEntryId ? '<span class="mr-tx-new-badge farm-history-new-badge">ล่าสุด</span>' : '')+'<span class="farm-history-chip farm-history-count">'+count+' กั้ม</span>'+mapChip+'</div>'+
          '<span class="mr-entry-actions farm-history-actions">'+
            '<button type="button" class="mr-edit" data-farm-edit="'+e.id+'" title="แก้ไข">✎</button>'+
            '<button type="button" class="mr-del" data-farm-del="'+e.id+'" title="ลบ">🗑</button>'+
          '</span></div>'+
        '<div class="farm-history-metrics">'+
          '<div class="farm-history-metric farm-history-revenue"><span>รายได้</span><b class="farm-income-hover" data-farm-income-id="'+e.id+'">'+fmtNum(e.earned)+' z</b><small>'+earnedBahtText+'</small></div>'+
          '<div class="farm-history-metric farm-history-cost"><span>ต้นทุน</span><b class="farm-cost-hover" style="color:var(--danger)" data-farm-cost-id="'+e.id+'">'+fmtNum(e.cost)+' z</b><small style="color:var(--danger)">'+costBahtText+'</small></div>'+
          '<div class="farm-history-metric '+(pos?'farm-profit-pos':'farm-profit-neg')+'"><span>กำไร</span><b class="farm-profit-hover" data-farm-profit-id="'+e.id+'">'+(pos?'+':'')+fmtNum(e.profit)+' z</b><small style="color:#f3d48e">'+profitBahtText+'</small></div>'+
        '</div>'+
        '<div class="farm-history-earned"><span>เฉลี่ย 1 กั้ม</span><b style="color:var(--'+(pos?'success':'danger')+')">'+(pos?'+':'')+fmtNum(avgProfit)+' z</b><small style="color:#f3d48e">'+avgProfitBahtText+'</small></div>'+
        (rareTag ? '<div class="farm-history-rares"><span>ไอเทม</span><div>'+rareTag+'</div></div>' : '')+
      '</div>';
    }

    list.innerHTML = pageDayKeys.map(function(dk, dayIndexInPage){
      var grp = allDayGroups[dk];
      var globalDayIndex = farmHistoryPage*FARM_HISTORY_PAGE_SIZE + dayIndexInPage;
      var dayGamCount = grp.rows.reduce(function(s,e){ return s+(e.count||1); }, 0);
      var dayProfit = grp.rows.reduce(function(s,e){ return s+e.profit; }, 0);
      var dayHasRate = grp.rows.some(function(e){ return e.exchangeRate>0; });
      var dayBaht = grp.rows.reduce(function(s,e){ return s+(e.exchangeRate>0 ? farmZenyToBaht(e.profit, e.exchangeRate) : 0); }, 0);
      var dayBahtText = dayHasRate ? ' <small style="color:#f3d48e">= '+(dayProfit>=0?'+':'')+fmtNum(dayBaht)+' บ</small>' : '';
      // สลับสีการ์ดตามวันที่ (ทุกใบในวันเดียวกันใช้สีเดียวกัน) แทนที่จะสลับทีละใบ
      var collapsed = farmHistoryDayCollapsed.hasOwnProperty(dk) ? farmHistoryDayCollapsed[dk] : true;
      var rowsToShow = collapsed ? [grp.rows[0]] : grp.rows;
      var hiddenCount = grp.rows.length - rowsToShow.length;
      var entriesHtml = rowsToShow.map(function(e){
        return farmHistoryEntryHtml(e, globalDayIndex);
      }).join('');
      var toggleBtn = grp.rows.length>1
        ? '<button type="button" class="farm-history-day-toggle" data-farm-day-toggle="'+encodeURIComponent(dk)+'">'+(collapsed?'แสดงทั้งหมด':'ซ่อน')+'</button>'
        : '';
      return '<div class="farm-history-day">'+
        '<div class="farm-history-day-head"><span>'+historyDayLabel(grp.ts)+'</span><span class="farm-history-day-count">'+grp.rows.length+' รายการ</span><span class="farm-history-day-count">'+dayGamCount+' กั้ม</span>'+
        '<span class="farm-history-day-total '+(dayProfit>=0?'farm-profit-pos':'farm-profit-neg')+'">กำไรรวม '+(dayProfit>=0?'+':'')+fmtNum(dayProfit)+' z'+dayBahtText+'</span>'+toggleBtn+
        // ข้อความ "ซ่อนอยู่ N รายการ" อยู่ในแถบหัวของวัน ต่อจากปุ่มแสดงทั้งหมด (ผู้ใช้ขอ 29 ก.ย. — เดิมเป็นบรรทัดแยกใต้แถบหัว)
        (hiddenCount>0 ? '<span class="farm-history-day-hidden-note">ซ่อนอยู่ '+hiddenCount+' รายการ — แสดงเฉพาะรายการล่าสุด</span>' : '')+'</div>'+
        '<div class="farm-history-day-list">'+entriesHtml+'</div>'+
      '</div>';
    }).join('');

    var sizeSelectHtml = '<div class="farm-hist-size"><label for="farmHistPageSize">แสดง</label><select id="farmHistPageSize">'+
      FARM_HISTORY_PAGE_SIZE_OPTIONS.map(function(n){ return '<option value="'+n+'"'+(n===FARM_HISTORY_PAGE_SIZE?' selected':'')+'>'+n+'</option>'; }).join('')+
      '</select><span>วัน</span></div>';

    if(totalPages>1){
      pag.innerHTML = sizeSelectHtml+
        '<div class="farm-hist-nav">'+
        '<button type="button" class="farm-hist-page-btn" id="farmHistPrev"'+(farmHistoryPage===0?' disabled':'')+'>‹ ก่อนหน้า</button>'+
        '<span class="farm-hist-page-info">หน้า '+(farmHistoryPage+1)+' / '+totalPages+'</span>'+
        '<button type="button" class="farm-hist-page-btn" id="farmHistNext"'+(farmHistoryPage>=totalPages-1?' disabled':'')+'>ถัดไป ›</button>'+
        '</div>';
    } else {
      pag.innerHTML = sizeSelectHtml;
    }
  }

  function showFarmCostTooltip(el){
    var id = el.dataset.farmCostId;
    var entry = App.farmLog.filter(function(x){ return x.id===id; })[0];
    var tip = document.getElementById('farmCostTooltip');
    if(!entry || !entry.costItems || !entry.costItems.length){
      tip.innerHTML = '<span class="ct-time">รายการต้นทุนที่ใช้</span><div class="ct-row"><span class="ct-key">ไม่มีข้อมูลรายละเอียด</span></div>';
    } else {
      var count = entry.count || 1;
      var rows = entry.costItems.map(function(it){
        var price = parseFloat(it.price)||0, qty = parseFloat(it.qty)||0;
        var lineTotal = price*qty;
        var isBaht = (it.currency||'zeny')==='baht';
        var valText;
        if(isBaht){
          valText = fmtNum(lineTotal)+' บ';
          if(entry.exchangeRate>0){
            valText += ' = '+fmtNum((lineTotal/entry.exchangeRate)*1000000)+' z';
          }
        } else {
          valText = fmtNum(lineTotal)+' z';
        }
        return '<div class="ct-row"><span class="ct-key">'+escapeHtml(it.name||'-')+'</span><span class="ct-val">'+valText+'</span></div>';
      }).join('');
      if(entry.exchangeRate){
        rows += '<div class="ct-row"><span class="ct-key" style="color:var(--text-dim)">เรทที่ใช้ตอนนั้น</span><span class="ct-val" style="color:var(--text-dim)">1M = '+fmtNum(entry.exchangeRate)+'บ</span></div>';
      }
      rows += '<div class="ct-row" style="border-top:1px dashed var(--border);margin-top:.3rem;padding-top:.3rem"><span class="ct-key">รวม/กั้ม × '+count+'</span><span class="ct-val">'+fmtNum(entry.cost)+' z</span></div>';
      tip.innerHTML = '<span class="ct-time">รายการต้นทุนที่ใช้</span>'+rows;
    }
    var rect = el.getBoundingClientRect();
    tip.hidden = false;
    var left = Math.min(rect.left, window.innerWidth - tip.offsetWidth - 12);
    tip.style.left = Math.max(4, left)+'px';
    tip.style.top = (rect.bottom+6)+'px';
  }

  function showFarmProfitTooltip(el){
    var id = el.dataset.farmProfitId;
    var entry = App.farmLog.filter(function(x){ return x.id===id; })[0];
    var tip = document.getElementById('farmCostTooltip');
    if(!entry){
      tip.innerHTML = '<span class="ct-time">ที่มาของกำไร</span><div class="ct-row"><span class="ct-key">ไม่มีข้อมูลรายละเอียด</span></div>';
    } else {
      var hasRate = entry.exchangeRate>0;
      var earnedBase = entry.earnedBase!=null ? entry.earnedBase : entry.earned;
      function bahtSuffix(z){ return hasRate ? ' (= '+fmtNum(farmZenyToBaht(z, entry.exchangeRate))+' บ)' : ''; }
      var rows = '<div class="ct-row"><span class="ct-key">ฟาร์มได้ (พื้นฐาน)</span><span class="ct-val" style="color:var(--success)">+'+fmtNum(earnedBase)+' z'+bahtSuffix(earnedBase)+'</span></div>';
      (entry.rareItems||[]).filter(function(r){ return r.name && r.price; }).forEach(function(r){
        var rareTotal = r.price*r.qty;
        var isRareBaht = (r.currency||'zeny')==='baht';
        var rareValText = isRareBaht
          ? '+'+fmtNum(rareTotal)+' บ'+(hasRate ? ' (= '+fmtNum(farmBahtToZeny(rareTotal, entry.exchangeRate))+' z)' : '')
          : '+'+fmtNum(rareTotal)+' z'+bahtSuffix(rareTotal);
        rows += '<div class="ct-row"><span class="ct-key">🎁 '+escapeHtml(r.name)+(r.qty>1?' x'+r.qty:'')+'</span><span class="ct-val" style="color:var(--success)">'+rareValText+'</span></div>';
      });
      rows += '<div class="ct-row"><span class="ct-key">ต้นทุน</span><span class="ct-val" style="color:var(--danger)">-'+fmtNum(entry.cost)+' z'+bahtSuffix(entry.cost)+'</span></div>';
      if(hasRate){
        rows += '<div class="ct-row"><span class="ct-key" style="color:var(--text-dim)">เรทที่ใช้ตอนนั้น</span><span class="ct-val" style="color:var(--text-dim)">1M = '+fmtNum(entry.exchangeRate)+'บ</span></div>';
      }
      var pos = entry.profit>=0;
      rows += '<div class="ct-row" style="border-top:1px dashed var(--border);margin-top:.3rem;padding-top:.3rem"><span class="ct-key">กำไรสุทธิ</span><span class="ct-val" style="color:'+(pos?'var(--success)':'var(--danger)')+'">'+(pos?'+':'')+fmtNum(entry.profit)+' z'+bahtSuffix(entry.profit)+'</span></div>';
      tip.innerHTML = '<span class="ct-time">ที่มาของกำไร</span>'+rows;
    }
    var rect = el.getBoundingClientRect();
    tip.hidden = false;
    var left = Math.min(rect.left, window.innerWidth - tip.offsetWidth - 12);
    tip.style.left = Math.max(4, left)+'px';
    tip.style.top = (rect.bottom+6)+'px';
  }

  function showFarmIncomeTooltip(el){
    var id = el.dataset.farmIncomeId;
    var entry = App.farmLog.filter(function(x){ return x.id===id; })[0];
    var tip = document.getElementById('farmCostTooltip');
    if(!entry){
      tip.innerHTML = '<span class="ct-time">ที่มาของรายได้</span><div class="ct-row"><span class="ct-key">ไม่มีข้อมูลรายละเอียด</span></div>';
    } else {
      var hasRate = entry.exchangeRate>0;
      var earnedBase = entry.earnedBase!=null ? entry.earnedBase : entry.earned;
      function bahtSuffix(z){ return hasRate ? ' (= '+fmtNum(farmZenyToBaht(z, entry.exchangeRate))+' บ)' : ''; }
      var rows = '<div class="ct-row"><span class="ct-key">ฟาร์มได้ (พื้นฐาน)</span><span class="ct-val" style="color:var(--success)">+'+fmtNum(earnedBase)+' z'+bahtSuffix(earnedBase)+'</span></div>';
      (entry.rareItems||[]).filter(function(r){ return r.name && r.price; }).forEach(function(r){
        var rareTotal = r.price*r.qty;
        var isRareBaht = (r.currency||'zeny')==='baht';
        var rareValText = isRareBaht
          ? '+'+fmtNum(rareTotal)+' บ'+(hasRate ? ' (= '+fmtNum(farmBahtToZeny(rareTotal, entry.exchangeRate))+' z)' : '')
          : '+'+fmtNum(rareTotal)+' z'+bahtSuffix(rareTotal);
        rows += '<div class="ct-row"><span class="ct-key">🎁 '+escapeHtml(r.name)+(r.qty>1?' x'+r.qty:'')+'</span><span class="ct-val" style="color:var(--success)">'+rareValText+'</span></div>';
      });
      if(hasRate){
        rows += '<div class="ct-row"><span class="ct-key" style="color:var(--text-dim)">เรทที่ใช้ตอนนั้น</span><span class="ct-val" style="color:var(--text-dim)">1M = '+fmtNum(entry.exchangeRate)+'บ</span></div>';
      }
      rows += '<div class="ct-row" style="border-top:1px dashed var(--border);margin-top:.3rem;padding-top:.3rem"><span class="ct-key">รวมรายได้</span><span class="ct-val" style="color:var(--success)">+'+fmtNum(entry.earned)+' z'+bahtSuffix(entry.earned)+'</span></div>';
      tip.innerHTML = '<span class="ct-time">ที่มาของรายได้</span>'+rows;
    }
    var rect = el.getBoundingClientRect();
    tip.hidden = false;
    var left = Math.min(rect.left, window.innerWidth - tip.offsetWidth - 12);
    tip.style.left = Math.max(4, left)+'px';
    tip.style.top = (rect.bottom+6)+'px';
  }

  function resetFarmEditState(){
    farmOcHintAcknowledged = false;
    editingFarmId = null;
    farmEditCostBackup = null;
    farmEditBaseline = null;
    document.getElementById('farmEditBanner').hidden = true;
    document.getElementById('farmCancelEdit').hidden = true;
    document.getElementById('farmLogConfirm').textContent = 'บันทึก';
    document.querySelector('.panel-farm-cost').classList.remove('mr-entry-editing');
    document.getElementById('farmCountInput').value = '1';
    document.getElementById('farmEarnedInput').value = '';
    updateFarmEarnedHint();
    // จบการแก้รายการเก่า → ฟอร์มไอเทมหายากกลับเป็นรายการที่จำไว้ของเซิร์ฟนี้ (เดิมล้างเป็นแถวว่าง)
    farmRareLoadForServer(App.farmServerId);
    renderFarmRareItems();
    farmOcActive = false;
    document.getElementById('farmOcToggle').classList.remove('active');
  }

  function preserveFarmViewport(x, y){
    window.scrollTo(x, y);
    requestAnimationFrame(function(){ window.scrollTo(x, y); });
  }

  // คืนต้นทุน/เรท/ชื่อแผนที่ "ปัจจุบัน" ที่ถูกแทนด้วยค่าของรายการเก่าตอนกดแก้ไข
  // (ใช้ทั้งตอนยกเลิกและตอนบันทึกการแก้ไข — รายการที่แก้เก็บค่าของตัวเองไว้แล้ว)
  function restoreFarmEditCostBackup(){
    if(!farmEditCostBackup) return;
    App.farmCostItems[farmEditCostBackup.serverId] = farmEditCostBackup.rows;
    App.farmExchangeRates[farmEditCostBackup.serverId] = farmEditCostBackup.exchangeRate;
    App.farmMapNames[farmEditCostBackup.serverId] = farmEditCostBackup.mapName;
    // ระหว่างแก้ ค่าในเครื่อง/คลาวด์ยังเป็นชุดนี้อยู่แล้ว (farmEditSavedMap) — บันทึกซ้ำได้ ไม่เปลี่ยนอะไร
    saveFarmCostItems();
    saveFarmExchangeRates();
    saveFarmMapNames();
    renderFarmCostItems();
    renderFarmExchangeRate();
    renderFarmMapName();
  }

  function cancelFarmEdit(){
    var scrollX = window.scrollX, scrollY = window.scrollY;
    restoreFarmEditCostBackup();
    resetFarmEditState();
    renderFarmHistory();
    renderFarmChart();
    preserveFarmViewport(scrollX, scrollY);
  }

  function startEditFarmEntry(id){
    var scrollX = window.scrollX, scrollY = window.scrollY;
    var entry = App.farmLog.filter(function(e){ return e.id===id; })[0];
    if(!entry) return;
    // กดแก้รายการอื่นระหว่างแก้อยู่ → คืนชุดปัจจุบันก่อน ไม่งั้นตัวสำรองใหม่จะเก็บค่าของรายการแรกแทนชุดปัจจุบัน
    if(editingFarmId && farmEditCostBackup) restoreFarmEditCostBackup();
    farmOcHintAcknowledged = false;
    App.farmServerId = entry.serverId;
    saveFarmServer();
    document.getElementById('farmServerSelect').value = entry.serverId;
    farmEditCostBackup = { serverId: entry.serverId, rows: farmSnapshotCostRows(entry.serverId), exchangeRate: App.farmExchangeRates[entry.serverId], mapName: App.farmMapNames[entry.serverId] };
    editingFarmId = id; // ตั้งก่อนใส่ค่าของรายการลงฟอร์ม — save* ด้านล่างจะไม่บันทึกทับชุดปัจจุบัน
    if(entry.costItems && entry.costItems.length){
      App.farmCostItems[entry.serverId] = entry.costItems.map(function(r){
        return { id: r.id || uid(), name:r.name, price:r.price, qty:r.qty, currency:r.currency||'zeny' };
      });
      saveFarmCostItems();
    }
    if(entry.exchangeRate!=null){
      App.farmExchangeRates[entry.serverId] = entry.exchangeRate;
      saveFarmExchangeRates();
    }
    App.farmMapNames[entry.serverId] = entry.mapName || '';
    saveFarmMapNames();
    renderFarmExchangeRate();
    renderFarmMapName();
    renderFarmCostItems();
    document.getElementById('farmCountInput').value = entry.count || 1;
    document.getElementById('farmEarnedInput').value = fmtNum(entry.earnedBase!=null ? entry.earnedBase : entry.earned);
    updateFarmEarnedHint();
    farmRareItemRows = (entry.rareItems && entry.rareItems.length)
      ? entry.rareItems.map(function(r){ return { id: r.id || uid(), name:r.name, price:r.price, qty:r.qty, currency:r.currency||'zeny' }; })
      : [{ id:uid(), name:'', price:'', qty:'', currency:'zeny' }];
    renderFarmRareItems();
    farmOcActive = !!entry.ocApplied;
    document.getElementById('farmOcToggle').classList.toggle('active', farmOcActive);
    editingFarmId = id;
    document.getElementById('farmCancelEdit').hidden = false;
    document.getElementById('farmLogConfirm').textContent = 'บันทึกการแก้ไข';
    document.querySelector('.panel-farm-cost').classList.add('mr-entry-editing');
    // บอกให้ชัดว่ากำลังแก้รายการไหน (เดิมมีแค่กรอบสีแดง + ชื่อปุ่ม — หลุดโหมดแก้ไขแล้วไม่รู้ตัว)
    var editBanner = document.getElementById('farmEditBanner');
    editBanner.textContent = 'กำลังแก้ไขรายการ ' + fmtNum(entry.count || 1) + ' กั้ม · ' + fmtDateTime(entry.ts) + (entry.mapName ? ' · ' + entry.mapName : '');
    editBanner.hidden = false;
    farmEditBaseline = farmEditFormState();
    renderFarmChart();
    farmHistoryPage = 0;
    renderFarmHistory();
    preserveFarmViewport(scrollX, scrollY);
  }
  // ค่าทุกอย่างที่ "บันทึกการแก้ไข" จะเขียนลงรายการ — ใช้ดูว่าผู้ใช้แก้อะไรไปแล้วหรือยัง
  function farmEditFormState(){
    var sid = App.farmServerId;
    return JSON.stringify({
      c: document.getElementById('farmCountInput').value,
      e: document.getElementById('farmEarnedInput').value,
      oc: !!farmOcActive,
      rare: farmRareItemRows.map(function(r){ return [r.name||'', r.price==null?'':String(r.price), r.qty==null?'':String(r.qty), r.currency||'zeny']; }),
      cost: farmSnapshotCostRows(sid),
      rate: App.farmExchangeRates[sid] == null ? null : App.farmExchangeRates[sid],
      map: App.farmMapNames[sid] || ''
    });
  }

  function renderFarmPage(){
    if(!App.session || !App.session.id) return;
    populateFarmServerSelect();
    renderFarmExchangeRate();
    renderFarmMapName();
    renderFarmCostItems();
    // ไอเทมหายากที่จำไว้ของเซิร์ฟนี้ (รวมค่าที่เพิ่งมาจากเครื่องอื่น) — ระหว่างแก้รายการเก่า ฟอร์มเป็นของรายการนั้น ไม่ทับ
    if(!editingFarmId) farmRareLoadForServer(App.farmServerId);
    renderFarmRareItems();
    renderFarmChart();
    document.getElementById('farmHistoryRange').value = farmHistoryRange;
    document.getElementById('farmTimeframeSelect').value = farmTimeframe;
    renderFarmHistory();
    renderFarmRetiredState();
  }

  // เซิร์ฟที่ไม่ได้อยู่ใน "เซิร์ฟเวอร์ที่เล่น" แล้ว = ดูย้อนหลังได้ แต่กรอก/บันทึกอะไรใหม่ไม่ได้
  // ปิดทุกช่องกรอกในการ์ด "ต้นทุนต่อกั้ม" ทิ้ง แล้วขึ้นป้ายบอกเหตุผล
  // (เรียกท้าย renderFarmPage เสมอ เพราะ renderFarmCostItems วาดปุ่ม/ช่องใหม่ทุกครั้ง)
  function renderFarmRetiredState(){
    var panel = document.querySelector('.panel-farm-cost');
    if(!panel) return;
    var retired = isRetiredServer(App.farmServerId);
    panel.classList.toggle('server-retired', retired);
    panel.querySelectorAll('input, select, textarea, button').forEach(function(el){
      if(retired) el.setAttribute('disabled','');
      else el.removeAttribute('disabled');
    });
    var note = document.getElementById('farmRetiredNote');
    if(note) note.hidden = !retired;
  }

  function renderMrChart(){
    hideMrChartHover();
    // บัญชีฟรี (ไม่มีแพ็กบัญชีนักลงทุน) ดูกราฟได้แค่วันนี้ — กติกาเดียวกับประวัติซื้อ-ขาย (tradeRangeAllowed)
    // แพ็กหมดระหว่างเปิดช่วงกว้างอยู่ = กลับเป็นวันนี้เอง · ตัวเลขสรุป (renderMrKpi) ถูกเรียกจากในนี้ จึงใช้ช่วงเดียวกัน
    var mrChartAllowed = !App.profile || hasTradePlan();
    if(!mrChartAllowed) mrChartTimeframe = 'today';
    lockHistoryRangeSelect(document.getElementById('mrChartTimeframeSelect'), mrChartAllowed, CHART_RANGE_LOCK_TITLE);
    populateMrChartServerSelect();
    var svg = document.getElementById('mrChartSvg');
    var chartType = chartTypeOf('mr');
    syncChartTypeToggle('mrChartTypeToggle', chartType);
    var hourly = chartHourly(mrChartCfg(mrChartTimeframe, mrChartServerId, mrChartCategoryFilter), chartType);
    var buckets = mrChartBuckets(mrChartTimeframe, mrChartServerId, 0, mrChartCategoryFilter, hourly);
    var series = MR_CHART_SERIES_KEYS.filter(function(s){ return !hiddenMrChartSeries[s]; });
    var W=640, H=220, padL=52, padR=8, padT=10, padB=22;
    var plotW = W-padL-padR, plotH = H-padT-padB;
    var n = buckets.length;

    var allVals = [0];
    series.forEach(function(s){ buckets.forEach(function(b){ allVals.push(b[s]); }); });
    var rawMin = Math.min.apply(null, allVals), rawMax = Math.max.apply(null, allVals);
    var step = niceStep((rawMax-rawMin)/4 || rawMax*0.1 || 1);
    var yMin = Math.floor(rawMin/step)*step;
    var yMax = Math.ceil(rawMax/step)*step;
    if(yMax===yMin) yMax = yMin+step;

    var slotW = plotW/n;
    function xSlot(i){ return padL + i*slotW; }
    function yAt(v){ return padT + plotH - ((v-yMin)/(yMax-yMin))*plotH; }
    var y0 = yAt(0);

    var parts = [], lineParts = null;
    var gridCount = (yMax-yMin)/step;
    for(var g=0; g<=gridCount; g++){
      var gv = yMin + g*step, gy = yAt(gv);
      parts.push('<line x1="'+padL+'" y1="'+gy+'" x2="'+(W-padR)+'" y2="'+gy+'" stroke="#262832" stroke-width="1"/>');
      parts.push('<text x="'+(padL-6)+'" y="'+(gy+3)+'" text-anchor="end" font-size="9" fill="#8b8d98">'+fmtNum(gv)+'</text>');
    }
    var everyN = Math.max(1, Math.ceil(n/8));
    for(var i=0;i<n;i+=everyN){
      parts.push('<text x="'+(xSlot(i)+slotW/2)+'" y="'+(H-6)+'" text-anchor="middle" font-size="9" fill="#8b8d98">'+buckets[i].label+'</text>');
    }
    if(!App.merchantLog.some(function(e){ return (mrChartServerId==='all' || e.serverId===mrChartServerId) && (mrChartCategoryFilter==='all' || (e.category||'zeny')===mrChartCategoryFilter); })){
      var chartEmpty = document.querySelector('#view-home .dashboard-chart-empty');
      chartEmpty.hidden = false;
      chartEmpty.innerHTML = '<strong>'+(App.isGuest ? 'เข้าสู่ระบบเพื่อดูกราฟของคุณ' : 'ยังไม่มีข้อมูลสำหรับกราฟนี้')+'</strong><span>'+(App.isGuest ? 'กราฟจะแสดงจากรายการซื้อ–ขายที่บันทึกไว้ในบัญชี' : 'ตรวจสอบเซิร์ฟเวอร์และหมวดหมู่ หรือเริ่มบันทึกในฟอร์มซื้อ–ขาย')+'</span>';
    } else {
      document.querySelector('#view-home .dashboard-chart-empty').hidden = true;
      if(chartType==='line'){
        // วาดหลังเส้นศูนย์ (ด้านล่าง) ให้เส้นอยู่บนสุด
        lineParts = chartLineParts(buckets, series, function(b, s){ return b[s]; }, function(s){ return MR_CHART_SERIES_COLOR[s]; },
          function(i){ return xSlot(i)+slotW/2; }, yAt);
      } else {
        var groupPad = n<=1 ? 0.32 : 0.16;
        var groupW = slotW*(1-groupPad*2);
        var barGap = groupW*0.08;
        var barW = (groupW - barGap*(series.length-1))/Math.max(series.length,1);
        buckets.forEach(function(b,i){
          var groupX = xSlot(i) + slotW*groupPad;
          series.forEach(function(s, si){
            var bx = groupX + si*(barW+barGap);
            var v = b[s];
            var y1 = yAt(v), y2 = y0;
            var top = Math.min(y1,y2), h = Math.max(Math.abs(y1-y2), 1);
            parts.push('<rect x="'+bx.toFixed(1)+'" y="'+top.toFixed(1)+'" width="'+barW.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="'+MR_CHART_SERIES_COLOR[s]+'"/>');
          });
        });
      }
    }
    if(yMin<0){
      parts.push('<line x1="'+padL+'" y1="'+y0.toFixed(1)+'" x2="'+(W-padR)+'" y2="'+y0.toFixed(1)+'" stroke="#3a3c48" stroke-width="1"/>');
    }
    if(lineParts) parts = parts.concat(lineParts);
    parts.push('<g id="mrChartHoverLayer"></g>');
    svg.setAttribute('viewBox','0 0 '+W+' '+H);
    svg.setAttribute('aria-label', chartType==='line' ? 'กราฟเส้นยอดขาย ยอดซื้อ และเงินสุทธิ' : 'กราฟแท่งรายรับ-ขายจากการซื้อขาย');
    svg.innerHTML = parts.join('');

    mrChartGeom = { W:W, H:H, padL:padL, plotW:plotW, padT:padT, n:n, slotW:slotW, xSlot:xSlot, yAt:yAt, buckets:buckets, type:chartType };
    renderMrChartLegend(buckets);
    renderMrSeriesFilter();
    renderMrKpi();
  }

  function renderMrChartLegend(buckets){
    var el = document.getElementById('mrChartLegend');
    var totals = { sell:0, buy:0, profit:0, realized:0 };
    buckets.forEach(function(b){ totals.sell+=b.sell; totals.buy+=b.buy; totals.profit+=b.profit; totals.realized+=b.realized||0; });
    var row = MR_CHART_SERIES_KEYS.map(function(s){
      var off = hiddenMrChartSeries[s];
      return '<button type="button" class="chart-legend-item chart-legend-dir'+(off?' off':'')+'" data-mr-chart-legend="'+s+'">'+
        '<span class="cl-dot" style="background:'+MR_CHART_SERIES_COLOR[s]+'"></span>'+MR_CHART_SERIES_LABEL[s]+
        ' <b style="color:'+MR_CHART_SERIES_COLOR[s]+'">'+fmtNum(totals[s])+' บ</b></button>';
    }).join('');
    el.innerHTML = '<div class="chart-legend-row">'+row+'</div>';
  }

  function renderMrSeriesFilter(){
    var shown = MR_CHART_SERIES_KEYS.filter(function(s){ return !hiddenMrChartSeries[s]; });
    var hidden = MR_CHART_SERIES_KEYS.filter(function(s){ return hiddenMrChartSeries[s]; });
    document.getElementById('mrSeriesChips').innerHTML = shown.map(function(s){
      var color = MR_CHART_SERIES_COLOR[s];
      return '<span class="farm-series-chip" style="background:color-mix(in srgb, '+color+' 20%, transparent)">'+
        '<span class="cl-dot" style="background:'+color+'"></span>'+MR_CHART_SERIES_LABEL[s]+
        '<button type="button" class="farm-series-chip-x" data-mr-legend-remove="'+s+'" aria-label="ซ่อนเส้น '+MR_CHART_SERIES_LABEL[s]+'">✕</button></span>';
    }).join('');
    var dropdownBtn = document.getElementById('mrSeriesDropdownBtn');
    dropdownBtn.hidden = !hidden.length;
    var dropdown = document.getElementById('mrSeriesDropdown');
    dropdown.innerHTML = hidden.map(function(s){
      var color = MR_CHART_SERIES_COLOR[s];
      return '<button type="button" class="farm-series-dropdown-item" data-mr-legend-add="'+s+'"><span class="cl-dot" style="background:'+color+'"></span>'+MR_CHART_SERIES_LABEL[s]+'</button>';
    }).join('') || '<span class="farm-series-dropdown-empty">แสดงครบทุกรายการแล้ว</span>';
  }

  // เลขใหญ่หัวกราฟ = ยอดรวมของเส้นที่เปิดอยู่ พร้อมชื่อกำกับ (ผู้ใช้ขอ 8 ต.ค. 2569 — เดิมโชว์เงินสุทธิเสมอแบบไม่มีชื่อ
  // พอซ่อนเงินสุทธิเหลือเส้นกำไรจากที่ขาย เลขแดงด้านบนเลยขัดกับเส้นในกราฟ) · เปิดหลายเส้น: เงินสุทธิ → กำไรจากที่ขาย → ขาย → ซื้อ
  var MR_KPI_ORDER = ['profit','realized','sell','buy'];
  function mrKpiSeries(){
    for(var i=0;i<MR_KPI_ORDER.length;i++){ if(!hiddenMrChartSeries[MR_KPI_ORDER[i]]) return MR_KPI_ORDER[i]; }
    return 'profit';
  }
  function renderMrKpi(){
    var cfg = mrChartCfg(mrChartTimeframe, mrChartServerId, mrChartCategoryFilter);
    var cur = mrChartBuckets(mrChartTimeframe, mrChartServerId, 0, mrChartCategoryFilter);
    var prev = mrChartBuckets(mrChartTimeframe, mrChartServerId, 1, mrChartCategoryFilter);
    function sum(arr,k){ return arr.reduce(function(s,b){ return s+(b[k]||0); }, 0); }
    var key = mrKpiSeries();
    var signed = key==='profit' || key==='realized';                    // ขาย/ซื้อ เป็นยอดเงินล้วน ไม่ใส่ +
    var curVal = sum(cur,key);
    var prevVal = sum(prev,key);
    document.getElementById('mrKpiLabel').innerHTML = '<span class="cl-dot" style="background:'+MR_CHART_SERIES_COLOR[key]+'"></span>'+MR_CHART_SERIES_LABEL[key];
    var valueEl = document.getElementById('mrKpiValue');
    valueEl.textContent = (curVal<0?'-':(signed&&curVal>0?'+':''))+fmtNum(Math.abs(curVal))+' บ';
    valueEl.style.color = signed && curVal<0 ? MR_LOSS_COLOR : MR_CHART_SERIES_COLOR[key];
    document.getElementById('mrKpiPeriod').textContent = '('+cfg.label+')';
    var deltaEl = document.getElementById('mrKpiDelta');
    if(prevVal!==0){
      var deltaPct = (curVal-prevVal)/Math.abs(prevVal)*100;
      deltaEl.hidden = false;
      deltaEl.className = 'farm-kpi-delta '+(deltaPct>=0?'up':'down');
      deltaEl.textContent = (deltaPct>=0?'▲ ':'▼ ')+Math.abs(deltaPct).toFixed(1)+'%';
    } else {
      deltaEl.hidden = true;
    }
  }

  function handleMrChartHover(evt){
    if(!mrChartGeom) return;
    var g = mrChartGeom;
    var svg = document.getElementById('mrChartSvg');
    var rect = svg.getBoundingClientRect();
    var relX = ((evt.clientX-rect.left)/rect.width)*g.W;
    var idx = Math.floor((relX-g.padL)/g.slotW);
    idx = Math.max(0, Math.min(g.n-1, idx));
    // เส้นรายชั่วโมง: ชั่วโมงที่ยังมาไม่ถึงไม่มีจุด → ชี้ได้ถึงชั่วโมงปัจจุบัน
    while(idx>0 && g.buckets[idx].future) idx--;

    var layer = document.getElementById('mrChartHoverLayer');
    var slotX = g.xSlot(idx);
    var centerX = slotX + g.slotW/2;
    var b = g.buckets[idx];
    var series = MR_CHART_SERIES_KEYS.filter(function(s){ return !hiddenMrChartSeries[s]; });
    var svgBits = g.type==='line'
      ? chartHoverLineParts(b, series, function(bb, s){ return bb[s]; }, function(s){ return MR_CHART_SERIES_COLOR[s]; }, centerX, g.yAt, g.padT, g.H-22)
      : ['<rect x="'+slotX.toFixed(1)+'" y="'+g.padT+'" width="'+g.slotW.toFixed(1)+'" height="'+(g.H-22-g.padT)+'" fill="rgba(255,255,255,0.05)"/>'];
    if(layer) layer.innerHTML = svgBits.join('');

    var rows = series.map(function(s){
      var color = MR_CHART_SERIES_COLOR[s];
      var v = b[s];
      return '<div class="ct-row"><span class="ct-key"><span class="ct-swatch" style="background:'+color+'"></span>'+MR_CHART_SERIES_LABEL[s]+'</span><span class="ct-val" style="color:'+color+'">'+fmtNum(v)+' บ</span></div>';
    });
    var tip = document.getElementById('mrChartTooltip');
    tip.innerHTML = '<span class="ct-time">'+(b.tooltipLabel||b.label)+'</span>'+rows.join('');
    var wrapW = document.getElementById('mrChartWrap').clientWidth;
    var tipLeft = (centerX/g.W)*wrapW + 10;
    if(tipLeft+150>wrapW) tipLeft = (centerX/g.W)*wrapW - 150;
    tip.style.left = Math.max(4, tipLeft)+'px';
    tip.hidden = false;
  }

  function hideMrChartHover(){
    document.getElementById('mrChartTooltip').hidden = true;
    var layer = document.getElementById('mrChartHoverLayer');
    if(layer) layer.innerHTML = '';
  }

  function fmtNum(n){
    return Number(n||0).toLocaleString('th-TH', { maximumFractionDigits:2 });
  }
  // จำนวน M ใส่/โชว์ทศนิยมได้ 4 ตำแหน่ง (0.0001 M = 100 zeny) — ลูกค้าขอ 9 ต.ค. 2569: เซิร์ฟที่ M แพง รับนิดเดียวก็หลายบาท
  // ที่เหลือ (ราคา / ยอดเงิน / จำนวนไอเทมและอื่นๆ) คง 2 ตำแหน่ง · ข้อมูลเก็บเป็น JSON บนคลาวด์ ไม่มีการปัดที่ฐานข้อมูล
  var ZENY_QTY_DECIMALS = 4;
  function qtyDecimals(category){ return category==='zeny' ? ZENY_QTY_DECIMALS : 2; }
  function fmtQty(n, category){
    return Number(n||0).toLocaleString('th-TH', { maximumFractionDigits:qtyDecimals(category) });
  }
  // จำนวน M เป็น zeny เต็ม คั่นหลักพัน (1 M = 1,000,000 zeny) — "คงเหลือตอนนี้: 1.05 M = 1,050,000 zeny" (ลูกค้าขอ 9 ต.ค. 2569)
  function mToZenyText(m){ return Math.round((Number(m)||0)*1000000).toLocaleString('th-TH'); }
  // ตัดเศษทศนิยมลอยของการบวกลบ (เช่น 0.1+0.2 = 0.30000000000000004) ก่อนเทียบ "เหลือ / ขายหมด / ขายเกิน"
  function roundQty(n){ return Math.round(n*1e6)/1e6; }

  function renderMerchantServers(){
    var chips = document.getElementById('mrServerChips');
    chips.innerHTML = App.merchantServers.map(function(id){
      var sv = serverRateById(id);
      var selected = id === App.currentServerId;
      return '<span class="chip chip-server'+(selected?' selected':'')+'" data-select-server="'+id+'">'+(sv?sv.name:id)+'</span>';
    }).join('');
  }

  function selectMerchantServer(id){
    App.currentServerId = id;
    saveCurrentServer();
    renderMerchantServers();
    renderMrExchangeRate();
    // A stock pick belongs to the server it was picked under — drop the picked batch on
    // server switch rather than risk selling something from the wrong server's warehouse.
    // Selling an Item is always "จากคลัง" now, so fromStock itself stays true — only the
    // specific batch selection is cleared, ready to re-pick from the new server's stock.
    [App.zenyRows, App.itemRows, App.otherRows].forEach(function(rows){
      (rows||[]).forEach(function(row){ if(row.stockGroupKey){ row.stockGroupKey = null; row.stockGroup = null; } });
    });
    applyRememberedZenyPrice();
    renderItemRows();
    // ประวัติ / การ์ดสรุป / กราฟ ไม่เปลี่ยนตามเซิร์ฟของฟอร์มแล้ว (ผู้ใช้ขอ 8 ต.ค. 2569) — แต่ละอันเลือกเซิร์ฟเองที่ dropdown ของตัวเอง
    // และจำไว้ในเครื่องนี้ (restoreServerPick / saveServerPick)
  }

  // เปลี่ยน/ลบการ์ดราคาแล้วเซิร์ฟของกล่องซื้อ-ขายถูกสลับให้เอง (syncMerchantServersWithRateSlots) → อัปเดตเรทที่โชว์
  // + ล้างของที่เลือกจากคลังของเซิร์ฟเดิม (เดิมช่องยังโชว์เรทของเซิร์ฟเดิม แต่บันทึกด้วยเรทของเซิร์ฟใหม่
  // และขายของจากคลังเซิร์ฟเดิมโดยไม่ตัดสต็อก) · ไม่ใช้ selectMerchantServer (ตัวนั้นสำหรับกดเลือกเองในฟอร์ม — บันทึกเซิร์ฟ + วาดชิปใหม่)
  function refreshMerchantFormAfterServerSwitch(prevServer){
    if(App.currentServerId === prevServer) return;
    renderMrExchangeRate();
    [App.zenyRows, App.itemRows, App.otherRows].forEach(function(rows){
      (rows||[]).forEach(function(row){ if(row.stockGroupKey){ row.stockGroupKey = null; row.stockGroup = null; } });
    });
    applyRememberedZenyPrice();
    renderItemRows();
  }
  function renderMrExchangeRate(){
    var input = document.getElementById('mrExRateInput');
    var v = App.merchantExchangeRates[App.currentServerId];
    input.value = v!=null && v!=='' ? Number(v).toLocaleString('th-TH') : '';
    input.classList.remove('farm-exrate-invalid');
    document.getElementById('mrExRateError').hidden = true;
  }

  function newItemRow(name, price, qty, currency, slots, lineId){
    // fromStock defaults true — selling an Item only ever works "จากคลัง" now (the
    // manual/stock toggle was removed), so a fresh row is always ready to show the
    // เลือกรายการในคลัง dropdown the moment it's a sell-Item row. It's a no-op for any
    // other type/category, since only sellFromStockAvailable (sell + item) reads it.
    return { rid: uid(), lineId: lineId||null, name: name||'', price: price!=null?price:'', qty: qty!=null?qty:'', currency: currency==='zeny'?'zeny':'baht', slots: slots||[],
      fromStock:true, stockGroupKey:null, stockGroup:null };
  }

  // maxDec = ทศนิยมสูงสุด (ไม่ส่ง = 2) — จำนวน M ส่ง ZENY_QTY_DECIMALS
  function cleanDecimalInput(value, maxDec){
    var cleaned = value.replace(/[^\d.]/g,'');
    var firstDot = cleaned.indexOf('.');
    if(firstDot!==-1){
      cleaned = cleaned.slice(0,firstDot+1) + cleaned.slice(firstDot+1).replace(/\./g,'').slice(0,maxDec==null?2:maxDec);
    }
    return cleaned;
  }
  function formatDecimalDisplay(raw, maxDec){
    raw = String(raw==null?'':raw);
    if(!raw) return '';
    var hasDot = raw.indexOf('.') !== -1;
    var parts = raw.split('.');
    var intPart = parts[0] || '';
    var decPart = hasDot ? (parts[1]||'').slice(0,maxDec==null?2:maxDec) : '';
    var intFormatted = intPart ? Number(intPart).toLocaleString('th-TH') : (hasDot ? '0' : '');
    return intFormatted + (hasDot ? '.'+decPart : '');
  }

  function defaultRowCurrency(){ return 'baht'; }
  // A fresh M row always carries the fixed, locked name — never blank, never user-typed.
  // `price` is optional — passed in when carrying the last-used ราคา (เรท) forward after a save.
  function newZenyRow(price){ return newItemRow(ZENY_LABEL, price!=null&&price!=='' ? price : null, null, 'baht'); }
  // ราคา M จำแยกต่อเซิร์ฟ + ซื้อ/ขาย (พิมพ์แล้วจำทันที · ซิงก์ข้ามเครื่อง) — สลับเซิร์ฟ/ซื้อ-ขายแล้วช่องราคาเปลี่ยนตาม
  function rememberedZenyPrice(serverId, type){
    var m = serverId && App.merchantZenyPrices ? App.merchantZenyPrices[serverId] : null;
    var v = m ? m[type==='sell' ? 'sell' : 'buy'] : null;
    return v!=null && v!=='' ? String(v) : '';
  }
  function rememberZenyPrice(serverId, type, price){
    if(!serverId) return;
    var key = type==='sell' ? 'sell' : 'buy';
    var v = price!=null ? String(price) : '';
    var m = App.merchantZenyPrices[serverId] || {};
    if((m[key] || '') === v) return;
    if(v) m[key] = v; else delete m[key];
    if(Object.keys(m).length) App.merchantZenyPrices[serverId] = m; else delete App.merchantZenyPrices[serverId];
    persist(App.keys.merchantZenyPrice, App.merchantZenyPrices);
    cloudQueueKV('merchantZenyPrice');
  }
  function applyRememberedZenyPrice(){
    var row = App.zenyRows && App.zenyRows[0];
    if(row) row.price = rememberedZenyPrice(App.currentServerId, App.merchantType);
  }

  // How much M is currently on hand for this server — ซื้อมาทั้งหมด minus ขายไปทั้งหมด,
  // across every M entry ever logged (not just what's on screen in ประวัติ). Shown right
  // on the buy-sell form itself so there's no need to go check ประวัติ first to know how
  // much is left before recording a new M trade.
  function computeZenyRemaining(serverId){
    if(!serverId) return 0;
    var buyQty = 0, sellQty = 0;
    App.merchantLog.forEach(function(e){
      if(e.serverId!==serverId || (e.category||'zeny')!=='zeny') return;
      var qty = (e.lines||[]).reduce(function(s,l){ return s+(parseFloat(l.qty)||0); }, 0);
      if(entryType(e)==='buy') buyQty += qty; else sellQty += qty;
    });
    return roundQty(buyQty - sellQty);
  }
  function activeRows(){
    if(App.merchantCategory==='zeny') return App.zenyRows;
    if(App.merchantCategory==='other') return App.otherRows;
    return App.itemRows;
  }
  function setActiveRows(rows){
    if(App.merchantCategory==='zeny') App.zenyRows = rows;
    else if(App.merchantCategory==='other') App.otherRows = rows;
    else App.itemRows = rows;
  }
  function lineCurrency(l){ return l && l.currency==='zeny' ? 'zeny' : 'baht'; }
  var CURRENCY_UNIT_LABEL = { baht:'บ', zeny:'z' };
  // "z"/"(Zeny)" render in the normal text color everywhere, not a highlight color.
  var MR_ZENY_COLOR = 'var(--text)';
  function fmtCurrencyAmount(amount, currency){
    var unit = CURRENCY_UNIT_LABEL[currency==='zeny'?'zeny':'baht'];
    if(currency==='zeny') unit = '<span style="color:'+MR_ZENY_COLOR+'">'+unit+'</span>';
    return fmtNum(amount)+' '+unit;
  }
  // "(Zeny)" tag shown after an item's name wherever it was bought/sold using Zeny as
  // the payment currency (Item/อื่นๆ lines only — M lines already mean Zeny itself).
  function zenyNameTag(){
    return ' <span style="color:'+MR_ZENY_COLOR+'">(Zeny)</span>';
  }
  function entryTotals(e){
    // entries saved before per-line currency existed only ever had baht amounts
    if(e.totalBaht==null && e.totalZeny==null) return { baht: e.total||0, zeny: 0 };
    return { baht: e.totalBaht||0, zeny: e.totalZeny||0 };
  }
  function entryBahtEquivalent(e){
    var t = entryTotals(e);
    if(!t.zeny || !(e.exchangeRate>0)) return null;
    return t.baht + farmZenyToBaht(t.zeny, e.exchangeRate);
  }
  function fmtEntryTotal(e){
    var t = entryTotals(e);
    var parts = [];
    if(t.baht) parts.push(fmtCurrencyAmount(t.baht, 'baht'));
    if(t.zeny) parts.push(fmtCurrencyAmount(t.zeny, 'zeny'));
    var text = parts.length ? parts.join(' + ') : fmtNum(0);
    var bahtEq = entryBahtEquivalent(e);
    if(bahtEq!=null) text += ' = <span class="mr-rate-hover">'+fmtCurrencyAmount(bahtEq, 'baht')+'</span>';
    return text;
  }

  function itemNameChoices(){
    if(App.merchantCategory==='zeny') return []; // M's name is fixed — no suggestions to offer
    return App.merchantItems[App.merchantCategory] || [];
  }

  function itemNameWithSlots(name, slots){
    var hasSlots = slots && slots.length;
    var safeName = escapeHtml(name);
    if(!hasSlots) return '<span class="mr-item-name">'+safeName+'</span>';
    var parts = [];
    slots.forEach(function(s){
      String(s).split(',').forEach(function(p){
        p = p.trim();
        if(p) parts.push(escapeHtml(p));
      });
    });
    if(!parts.length) return '<span class="mr-item-name">'+safeName+'</span>';
    var slotStr = '| '+parts.join(' | ')+' |';
    return '<span class="mr-item-name-slots"><span class="mr-item-name">'+safeName+'</span><span class="mr-item-slots-inline"> : '+slotStr+'</span></span>';
  }

  function renderItemRows(){
    var root = document.getElementById('mrItemRows');
    var rows = activeRows();
    var isZenyTab = App.merchantCategory === 'zeny';
    // M trades are always priced in real baht — normalize away any stale zeny-currency row.
    if(isZenyTab) rows.forEach(function(row){ row.currency = 'baht'; });
    var removable = rows.length > 1;
    var showSlots = App.merchantCategory === 'item';
    var sellFromStockAvailable = App.merchantType==='sell' && App.merchantCategory==='item' && App.currentServerId;
    var stockGroups = sellFromStockAvailable ? sellableGroupsFor(App.currentServerId, App.merchantCategory) : [];
    root.innerHTML = rows.map(function(row, rowIdx){
      var slots = row.slots || [];
      var fromStock = sellFromStockAvailable; // selling an Item is always "จากคลัง" — no manual/stock toggle to choose between
      var lockFields = fromStock && row.stockGroupKey;
      var slotsHtml = '';
      if(showSlots && !lockFields){
        slotsHtml = '<div class="mr-slot-section">'+
          slots.map(function(slot, idx){
            return '<div class="mr-slot-row">'+
              '<input type="text" class="mr-slot-input" maxlength="120" data-slot-idx="'+idx+'" placeholder="เช่น : C.ไข่หมุน, Aspd+1, Dex+5, โจมไกล5%" value="'+String(slot||'').replace(/"/g,'&quot;')+'">'+
              '<button type="button" class="mr-slot-remove" data-remove-slot="'+idx+'" title="ลบ Slot">✕</button>'+
            '</div>';
          }).join('')+
          '<button type="button" class="mr-slot-add">+ เพิ่ม Slot</button>'+
        '</div>';
      } else if(lockFields && slots.length){
        var lockedSlotParts = [];
        slots.forEach(function(s){ String(s).split(',').forEach(function(p){ p=p.trim(); if(p) lockedSlotParts.push(p); }); });
        slotsHtml = lockedSlotParts.length ? '<div class="mr-slot-section mr-slot-section-locked">Slot: '+escapeHtml(lockedSlotParts.join(' | '))+'</div>' : '';
      }
      var currencyOptionsHtml = isZenyTab
        ? '<option value="baht" selected>บาท</option>'
        : '<option value="baht"'+(row.currency!=='zeny'?' selected':'')+'>บาท</option>'+
          '<option value="zeny"'+(row.currency==='zeny'?' selected':'')+'>Zeny</option>';
      var sellSourceHtml = '';
      if(sellFromStockAvailable){
        // No more manual-vs-stock toggle — selling an Item always means picking a batch
        // from the warehouse, so the dropdown is the only thing here now.
        var opts = '<option value="">— เลือกรายการในคลัง —</option>'+stockGroups.map(function(g){
          var unit = g.currency==='zeny' ? 'z' : 'บ';
          var label = '['+itemTierLabel(g.tier)+'] ' + g.name + (g.slots&&g.slots.length ? ' : '+g.slots.join(' | ') : '') + ' — คงเหลือ '+fmtNum(g.qty)+' ชิ้น (ราคาซื้อ '+fmtNum(g.price)+' '+unit+')';
          return '<option value="'+escapeHtml(g.key)+'"'+(row.stockGroupKey===g.key?' selected':'')+'>'+escapeHtml(label)+'</option>';
        }).join('');
        sellSourceHtml = '<div class="mr-sell-source">'+
          '<label class="mr-entry-field">เลือกไอเทมจากคลัง<select class="mr-stock-select" data-row-id="'+row.rid+'">'+opts+'</select></label>';
        if(row.stockGroupKey){
          // Read the live group (not the row's own cached snapshot) so a restore/undo
          // elsewhere that touches this same batch shows up here immediately.
          var liveItemGroup = stockGroups.filter(function(g){ return g.key===row.stockGroupKey; })[0];
          if(liveItemGroup) sellSourceHtml += '<div class="mr-stock-info">คงเหลือในคลัง: '+fmtNum(liveItemGroup.qty)+' ชิ้น</div>';
        }
        sellSourceHtml += '</div>';
      }
      // M has no warehouse card of its own — show "คงเหลือ" (bought minus sold so far,
      // this server) right on the row instead, so it's visible before recording a trade
      // without having to go check ประวัติ first.
      var zenyRemainingHtml = '';
      if(isZenyTab && App.currentServerId){
        var remaining = computeZenyRemaining(App.currentServerId);
        zenyRemainingHtml = remaining>=0
          ? '<div class="mr-stock-info">คงเหลือตอนนี้: <strong>'+fmtQty(remaining, 'zeny')+' M</strong> = '+mToZenyText(remaining)+' zeny</div>'
          : '<div class="mr-stock-info mr-stock-info-warn">ขายเกินที่มี: '+fmtQty(-remaining, 'zeny')+' M = '+mToZenyText(-remaining)+' zeny</div>';
      }
      return '<div class="mr-item-row" data-row-id="'+row.rid+'">'+
        sellSourceHtml+
        '<div class="mr-item-row-main">'+
          '<label class="mr-entry-field mr-entry-name"><span>'+(App.merchantCategory==='other'?'รายละเอียดรายการ':'ชื่อไอเทม')+'</span><div class="mr-name-wrap">'+
            '<span class="mr-row-index">'+(rowIdx+1)+'.</span>'+
            (isZenyTab
              ? '<input type="text" class="mr-row-name" autocomplete="off" readonly value="'+ZENY_LABEL+'">'
              : '<input type="text" class="mr-row-name" autocomplete="off" maxlength="120" placeholder="'+(App.merchantCategory==='other'?'เช่น : AirTime, จ้างปั้นตัว, อื่นๆ':'เช่น : +5 บูท (ถ้ามีออฟ+เพิ่มSlot), Card, ปีกทอง, อื่นๆ')+'" value="'+row.name.replace(/"/g,'&quot;')+'">'+
                '<div class="mr-item-suggest" hidden></div>')+
          '</div></label>'+
          '<label class="mr-entry-field mr-entry-qty">'+(isZenyTab?'จำนวน M':showSlots?'จำนวน (ชิ้น)':'จำนวน')+
            '<input type="text" inputmode="decimal" class="mr-row-qty" placeholder="จำนวน" value="'+formatDecimalDisplay(row.qty, isZenyTab ? ZENY_QTY_DECIMALS : 2)+'"></label>'+
          '<label class="mr-entry-field mr-entry-price">'+(isZenyTab?'ราคา / 1 M (บาท)':showSlots?'ราคาต่อชิ้น':'ราคาต่อหน่วย')+
            '<input type="text" inputmode="decimal" class="mr-row-price" placeholder="ราคา" value="'+formatDecimalDisplay(row.price)+'"></label>'+
          // สกุลเงินตอนขาย "ไม่ล็อก" ตามล็อตในคลังอีกต่อไป (เดิมล็อกตามตอนซื้อ) เพราะขายได้จริง
          // อาจได้เป็นคนละสกุลเงินกับตอนซื้อ (เช่น ซื้อด้วย Zeny แต่ขายได้เป็นบาท) — กำไร/ขาดทุน
          // ยังคำนวณถูกต้อง เพราะต้นทุนฝั่งซื้อกับยอดฝั่งขายแปลงเป็นบาทแยกอิสระจากกันอยู่แล้ว
          // (ราคาก็แก้ได้อิสระอยู่แล้วเช่นกัน — ล็อกไว้แค่ชื่อ/Slot เพื่อไม่ให้สับสนว่าขายล็อตไหน)
          '<label class="mr-entry-field mr-entry-currency">สกุลเงิน<select class="mr-row-currency">'+currencyOptionsHtml+'</select></label>'+
          '<button type="button" class="mr-row-remove" aria-label="ลบรายการ" data-remove-row="'+row.rid+'" '+(removable?'':'disabled')+'>✕</button>'+
        '</div>'+
        zenyRemainingHtml+
        '<div class="mr-entry-details"><p class="mr-entry-section-label">'+(showSlots?'รูปภาพ / Slot':'รูปภาพ')+'</p>'+
          '<div class="mr-entry-image">'+rowImageButtonHtml(row, stockGroups)+'<span>ลากรูปภาพไอเทมมาใส่ (ไม่บังคับ)</span></div>'+slotsHtml+'</div>'+
      '</div>';
    }).join('');
    hydrateItemThumbs(root);
    updateMerchantTotal();
    syncMerchantEntryPresentation();
  }

  // Display-only state: never changes row values, totals, validation or persistence.
  function syncMerchantEntryPresentation(){
    var panel = document.getElementById('mrEntryPanel');
    var isM = !!panel.querySelector('#mrCategoryToggle [data-category="zeny"].active');
    var hasZenyCurrency = Array.from(panel.querySelectorAll('.mr-row-currency')).some(function(el){ return el.value==='zeny'; });
    document.getElementById('mrExRateField').hidden = isM || !hasZenyCurrency;
    panel.querySelectorAll('#mrTypeToggle button, #mrCategoryToggle button').forEach(function(button){
      button.setAttribute('aria-pressed', String(button.classList.contains('active')));
    });
  }
  document.getElementById('mrItemRows').addEventListener('change', syncMerchantEntryPresentation);

  // ---------- รูปไอเทม (แนบได้แถวละ 1 รูป ในรายการซื้อ-ขาย) ----------
  // ไฟล์รูปเก็บใน Supabase Storage (bucket ส่วนตัว โฟลเดอร์ = user id) ในประวัติเก็บแค่ path ไว้ที่
  // line.image — ห้ามยัดรูปลง localStorage: จุได้ราว 5MB เต็มเร็ว แล้วประวัติทั้งก้อนจะบันทึกไม่ลงแบบเงียบๆ
  // ขายจากคลังไม่มีรูปของตัวเอง → ยืมรูปของรายการซื้อต้นทางผ่าน warehouseSale.sourceLines ตอนแสดงผล
  var ITEM_IMAGE_BUCKET = 'item-images';
  var ITEM_IMAGE_MAX_SIDE = 1024;                 // ด้านยาวสุดหลังย่อ
  var ITEM_IMAGE_KEEP_ORIGINAL_BYTES = 250*1024;  // รูปเล็กอยู่แล้ว = เก็บไฟล์เดิม ตัวหนังสือในรูปคมกว่า
  var ITEM_IMAGE_MAX_BYTES = 1024*1024;           // ต้องตรงกับ file_size_limit ของ bucket
  var ITEM_IMAGE_ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
  var itemImageUrlCache = {};   // path -> { url, exp } หรือ { promise } ระหว่างรอลิงก์
  var pendingImageRowId = null; // แถวที่กดปุ่มรูปไว้ รอผู้ใช้เลือกไฟล์

  // ย่อให้ด้านยาวไม่เกิน 1024px แล้วแปลงเป็น WebP (รูป tooltip ในเกมเหลือหลักสิบ KB)
  function prepareItemImage(file){
    return new Promise(function(resolve, reject){
      var src = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function(){
        URL.revokeObjectURL(src);
        var w = img.naturalWidth, h = img.naturalHeight;
        var scale = Math.min(1, ITEM_IMAGE_MAX_SIDE/Math.max(w, h));
        if(scale===1 && file.size<=ITEM_IMAGE_KEEP_ORIGINAL_BYTES && /^image\/(png|jpeg|webp)$/.test(file.type)){
          resolve(file);
          return;
        }
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w*scale));
        canvas.height = Math.max(1, Math.round(h*scale));
        var ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function(blob){
          if(blob && blob.type==='image/webp'){ resolve(blob); return; }
          // เบราว์เซอร์ที่ทำ WebP ไม่ได้จะคืน PNG (ไฟล์ใหญ่) มาแทน — ถอยไปใช้ JPEG
          canvas.toBlob(function(jpg){ if(jpg) resolve(jpg); else reject(new Error('encode')); }, 'image/jpeg', 0.9);
        }, 'image/webp', 0.9);
      };
      img.onerror = function(){ URL.revokeObjectURL(src); reject(new Error('decode')); };
      img.src = src;
    });
  }
  function itemImageExt(type){ return type==='image/png' ? 'png' : (type==='image/jpeg' ? 'jpg' : 'webp'); }

  // ลิงก์ชั่วคราว (1 ชม.) สำหรับเปิดรูปส่วนตัว — จำไว้ใช้ซ้ำ ไม่ขอใหม่ทุกครั้งที่ชี้เมาส์
  function userItemImageUrl(path){
    var c = itemImageUrlCache[path];
    if(c && c.url && c.exp > Date.now()) return Promise.resolve(c.url);
    if(c && c.promise) return c.promise;
    if(!App.session) return Promise.reject(new Error('no-session'));
    var p = supa.storage.from(ITEM_IMAGE_BUCKET).createSignedUrl(path, 3600).then(function(res){
      if(res.error || !res.data || !res.data.signedUrl) throw (res.error || new Error('no-url'));
      itemImageUrlCache[path] = { url: res.data.signedUrl, exp: Date.now() + 50*60000 };
      return res.data.signedUrl;
    });
    itemImageUrlCache[path] = { promise: p };
    p.catch(function(){ delete itemImageUrlCache[path]; });
    return p;
  }
  function hydrateItemThumbs(root){
    (root || document).querySelectorAll('img[data-thumb-path]:not([src])').forEach(function(img){
      userItemImageUrl(img.dataset.thumbPath).then(function(url){ if(img.isConnected) img.src = url; }, function(){});
    });
  }
  function removeItemImages(paths){
    paths = (paths || []).filter(function(p){ return p; });
    if(!paths.length || !App.session) return;
    paths.forEach(function(p){ delete itemImageUrlCache[p]; });
    supa.storage.from(ITEM_IMAGE_BUCKET).remove(paths).then(function(res){
      if(res.error) console.warn('removeItemImages', res.error);
    }, function(err){ console.warn('removeItemImages', err); });
  }
  function uploadRowImages(rows){
    var paths = {}, failed = [];
    return Promise.all(rows.map(function(r){
      var blob = r.imageBlob;
      var path = App.session.id+'/'+uid()+'.'+itemImageExt(blob.type);
      return supa.storage.from(ITEM_IMAGE_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false })
        .then(function(res){ if(res.error) throw res.error; paths[r.rid] = path; })
        .catch(function(err){ console.warn('upload item image', err); failed.push(r.rid); });
    })).then(function(){ return { paths: paths, failed: failed }; });
  }

  // รูปของบรรทัดในประวัติ: รูปที่แนบเอง > รูปของรายการซื้อต้นทาง (กรณีขายจากคลัง)
  function lineImagePath(line){
    if(!line) return null;
    if(line.image) return line.image;
    var sources = line.warehouseSale && line.warehouseSale.sourceLines;
    if(sources){
      for(var i=0;i<sources.length;i++){
        var src = sources[i].lineId ? findMerchantLineById(sources[i].lineId) : null;
        if(src && src.line.image) return src.line.image;
      }
    }
    return null;
  }
  function lineImagePathById(lineId){
    var found = lineId ? findMerchantLineById(lineId) : null;
    return found ? lineImagePath(found.line) : null;
  }
  function historyGroupImagePath(g){
    // ดูทั้งประวัติ (allTx) — tx มีแค่รายการในช่วงที่เลือก รูปอาจอยู่ในรายการเก่ากว่านั้น · เรียงใหม่สุดก่อน
    var all = g.allTx || g.tx;
    for(var i=0;i<all.length;i++){ var p = lineImagePath(all[i].line); if(p) return p; }
    return null;
  }
  // ล็อตในคลังที่จะถูกขายออกก่อน (เก่าสุด) มีรูปตอนซื้อไหม
  function stockGroupImagePath(g){
    if(!g || !g.records) return null;
    for(var i=0;i<g.records.length;i++){
      var p = lineImagePathById(g.records[i].lineId);
      if(p) return p;
    }
    return null;
  }
  function rowInheritedImagePath(row, stockGroups){
    if(!row.stockGroupKey || !(App.merchantType==='sell' && App.merchantCategory==='item')) return null;
    var g = stockGroups
      ? stockGroups.filter(function(x){ return x.key===row.stockGroupKey; })[0]
      : findSellableGroup(App.currentServerId, App.merchantCategory, row.stockGroupKey);
    return stockGroupImagePath(g || row.stockGroup);
  }
  function rowAcceptsImage(row){ return !row.imageBlob && !row.imageLoading && !rowInheritedImagePath(row); }

  // ไอคอนรูป + พื้นที่ชี้เมาส์ดูรูป ครอบชื่อไอเทม (ไม่มีรูป = คืนชื่อเดิมตามปกติ)
  function itemImageNameHtml(path, nameHtml, plainName){
    if(!path) return nameHtml;
    return '<span class="item-img-hover" data-img-path="'+escapeHtml(path)+'">'+
      '<span class="item-img-ico" data-img-view="'+escapeHtml(path)+'" data-img-name="'+escapeHtml(plainName||'')+'" title="ดูรูปไอเทม">'+ITEM_IMAGE_ICON+'</span>'+
      nameHtml+
    '</span>';
  }

  function rowImageButtonHtml(row, stockGroups){
    if(row.imageLoading) return '<span class="mr-row-img loading" aria-label="กำลังเตรียมรูป"></span>';
    if(row.imagePreviewUrl){
      return '<button type="button" class="mr-row-img has-img" data-row-img="'+row.rid+'" data-img-row="'+row.rid+'" title="ดูรูป / เปลี่ยนรูป" aria-label="ดูรูปที่แนบ"><img src="'+row.imagePreviewUrl+'" alt=""></button>';
    }
    var inherited = rowInheritedImagePath(row, stockGroups);
    if(inherited){
      return '<button type="button" class="mr-row-img has-img inherited" data-row-img="'+row.rid+'" data-img-path="'+escapeHtml(inherited)+'" title="รูปจากตอนบันทึกซื้อ" aria-label="ดูรูปจากตอนบันทึกซื้อ"><img data-thumb-path="'+escapeHtml(inherited)+'" alt=""></button>';
    }
    return '<button type="button" class="mr-row-img empty" data-row-img="'+row.rid+'" title="แนบรูปไอเทมให้แถวนี้" aria-label="แนบรูปไอเทมให้แถวนี้">'+ITEM_IMAGE_ICON+'</button>';
  }

  // ไฟล์แรกไปที่แถวที่ระบุ (ถ้ามี) ที่เหลือไล่ใส่แถวที่ยังไม่มีรูป เต็มแล้วเพิ่มแถวใหม่ให้
  function attachImageFiles(files, targetRowId){
    files = (files || []).filter(function(f){ return f && f.type && f.type.indexOf('image/')===0; });
    if(!files.length){ toast('รองรับเฉพาะไฟล์รูปภาพ'); return; }
    // M มีแถวเดียวตายตัว (ไม่มีปุ่ม +เพิ่มรายการ) — แนบได้แค่ 1 รูป ไม่สร้างแถวใหม่ให้
    if(App.merchantCategory==='zeny') files = files.slice(0, 1);
    var rows = activeRows();
    var targets = [];
    var addedRow = false;
    files.forEach(function(file, i){
      var row = null;
      if(i===0 && targetRowId) row = rows.filter(function(r){ return r.rid===targetRowId; })[0] || null;
      if(!row) row = rows.filter(function(r){ return rowAcceptsImage(r) && targets.indexOf(r)===-1; })[0] || null;
      if(!row){
        if(App.merchantCategory==='zeny') return;
        row = newItemRow(null, null, null, defaultRowCurrency()); rows.push(row); addedRow = true;
      }
      row.imageLoading = true;
      targets.push(row);
      prepareItemImage(file).then(function(blob){
        if(blob.size > ITEM_IMAGE_MAX_BYTES) throw new Error('too-big');
        if(row.imagePreviewUrl) URL.revokeObjectURL(row.imagePreviewUrl);
        row.imageBlob = blob;
        row.imagePreviewUrl = URL.createObjectURL(blob);
      }).catch(function(err){
        toast(err && err.message==='too-big' ? 'รูปใหญ่เกิน 1MB แม้ย่อแล้ว — ลองครอปให้เหลือเฉพาะกรอบไอเทม' : 'เปิดไฟล์รูปนี้ไม่ได้');
      }).then(function(){
        row.imageLoading = false;
        refreshRowImageButton(row);
      });
    });
    if(addedRow) renderItemRows();
    else targets.forEach(refreshRowImageButton);
  }
  // เปลี่ยนแค่ปุ่มรูปของแถวนั้น ไม่วาดทั้งฟอร์มใหม่ (กันเคอร์เซอร์หลุดจากช่องที่กำลังพิมพ์)
  function refreshRowImageButton(row){
    var rowEl = document.querySelector('#mrItemRows .mr-item-row[data-row-id="'+row.rid+'"]');
    var old = rowEl && rowEl.querySelector('.mr-row-img');
    if(!old) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = rowImageButtonHtml(row);
    if(tmp.firstChild) old.parentNode.replaceChild(tmp.firstChild, old);
    hydrateItemThumbs(rowEl);
    syncMerchantEntryPresentation();
  }

  // ---- กล่องรูปที่เด้งตอนชี้เมาส์ ----
  var itemImagePopToken = 0;
  var itemImagePopAnchor = null;
  function itemImageSourceFor(el){
    if(el.dataset.imgRow){
      var row = activeRows().filter(function(r){ return r.rid===el.dataset.imgRow; })[0];
      return row && row.imagePreviewUrl ? Promise.resolve(row.imagePreviewUrl) : Promise.reject(new Error('no-row'));
    }
    return userItemImageUrl(el.dataset.imgPath);
  }
  function positionItemImagePop(anchor){
    var pop = document.getElementById('itemImagePop');
    var r = anchor.getBoundingClientRect();
    var pw = pop.offsetWidth, ph = pop.offsetHeight, gap = 12, m = 8;
    var vw = window.innerWidth, vh = window.innerHeight;
    var left = r.right + gap;
    if(left + pw > vw - m) left = r.left - pw - gap;
    if(left < m) left = Math.max(m, Math.min(vw - pw - m, r.left));
    var top = Math.max(m, Math.min(vh - ph - m, r.top + r.height/2 - ph/2));
    pop.style.left = Math.round(left)+'px';
    pop.style.top = Math.round(top)+'px';
  }
  function showItemImagePop(anchor){
    var pop = document.getElementById('itemImagePop');
    var img = pop.querySelector('img');
    var status = pop.querySelector('.item-img-status');
    var token = ++itemImagePopToken;
    img.hidden = true;
    img.removeAttribute('src');
    status.textContent = 'กำลังโหลดรูป...';
    status.hidden = false;
    pop.hidden = false;
    positionItemImagePop(anchor);
    itemImageSourceFor(anchor).then(function(url){
      if(token!==itemImagePopToken) return;
      img.onload = function(){
        if(token!==itemImagePopToken) return;
        status.hidden = true;
        img.hidden = false;
        positionItemImagePop(anchor);
      };
      img.onerror = function(){ if(token===itemImagePopToken){ status.textContent = 'โหลดรูปไม่ได้'; positionItemImagePop(anchor); } };
      img.src = url;
    }).catch(function(){
      if(token===itemImagePopToken){ status.textContent = 'โหลดรูปไม่ได้'; positionItemImagePop(anchor); }
    });
  }
  function hideItemImagePop(){
    itemImagePopToken++;
    itemImagePopAnchor = null;
    document.getElementById('itemImagePop').hidden = true;
  }

  // ---- หน้าต่างดูรูปใหญ่ (กดไอคอนรูป / กดรูปย่อในฟอร์ม — ทางหลักบนมือถือที่ไม่มีเมาส์) ----
  var itemImageLightboxToken = 0;
  var itemImageLightboxRowId = null;
  function openItemImageLightbox(opts){
    hideItemImagePop();
    var box = document.getElementById('itemImageLightbox');
    var img = document.getElementById('itemImageLightboxImg');
    var status = document.getElementById('itemImageLightboxStatus');
    var caption = document.getElementById('itemImageLightboxCaption');
    var token = ++itemImageLightboxToken;
    itemImageLightboxRowId = opts.rowId || null;
    document.getElementById('itemImageLightboxActions').hidden = !opts.rowId;
    caption.textContent = opts.caption || '';
    caption.hidden = !opts.caption;
    img.hidden = true;
    img.removeAttribute('src');
    status.textContent = 'กำลังโหลดรูป...';
    status.hidden = false;
    box.hidden = false;
    (opts.url ? Promise.resolve(opts.url) : userItemImageUrl(opts.path)).then(function(url){
      if(token!==itemImageLightboxToken) return;
      img.onload = function(){ if(token===itemImageLightboxToken){ status.hidden = true; img.hidden = false; } };
      img.onerror = function(){ if(token===itemImageLightboxToken) status.textContent = 'โหลดรูปไม่ได้'; };
      img.src = url;
    }).catch(function(){
      if(token===itemImageLightboxToken) status.textContent = 'โหลดรูปไม่ได้ (รูปอาจถูกลบไปแล้ว)';
    });
    document.getElementById('itemImageLightboxClose').focus();
  }
  function closeItemImageLightbox(){
    itemImageLightboxToken++;
    itemImageLightboxRowId = null;
    document.getElementById('itemImageLightbox').hidden = true;
  }

  function renderNameSuggest(rowEl){
    var input = rowEl.querySelector('.mr-row-name');
    var box = rowEl.querySelector('.mr-item-suggest');
    var q = input.value.trim().toLowerCase();
    var matches = itemNameChoices().filter(function(n){ return !q || n.toLowerCase().indexOf(q)!==-1; });
    if(!matches.length){
      box.innerHTML = '<p class="mr-suggest-empty">ไม่มีชื่อที่บันทึกไว้</p>';
    } else {
      box.innerHTML = matches.map(function(n){
        // escapeHtml ทุกจุด (ชื่อที่บันทึกไว้เป็นข้อความที่ผู้ใช้พิมพ์เอง) — dataset อ่านกลับได้ชื่อเดิมเป๊ะ
        return '<div class="mr-suggest-row" data-pick="'+escapeHtml(n)+'"><span>'+escapeHtml(n)+'</span>'+
          '<button type="button" class="chip-x" data-remove-name="'+escapeHtml(n)+'">✕</button>'+
        '</div>';
      }).join('');
    }
    box.hidden = false;
  }

  function hideAllSuggests(){
    document.querySelectorAll('.mr-item-suggest').forEach(function(b){ b.hidden = true; });
  }

  function updateMerchantTotal(){
    var totalBaht = 0, totalZeny = 0;
    activeRows().forEach(function(row){
      var amount = (parseFloat(row.price)||0) * (parseFloat(row.qty)||0);
      if(row.currency==='zeny') totalZeny += amount; else totalBaht += amount;
    });
    var hasZeny = totalZeny > 0;
    document.getElementById('mrTotalBaht').textContent = fmtNum(totalBaht);
    document.getElementById('mrTotalZenyRow').hidden = !hasZeny;
    if(hasZeny) document.getElementById('mrTotalZeny').textContent = fmtNum(totalZeny);
  }

  function setMerchantCategory(cat){
    App.merchantCategory = cat;
    document.querySelectorAll('#mrCategoryToggle .seg-btn').forEach(function(b){
      b.classList.toggle('active', b.dataset.category===cat);
    });
    document.getElementById('mrImageField').hidden = cat==='zeny';
    document.getElementById('mrExRateField').hidden = cat==='zeny';
    // M is always exactly one fixed row — no "+เพิ่มรายการ" to add more of it.
    document.getElementById('mrAddRowBtn').hidden = cat==='zeny';
    renderItemRows();
  }

  var MR_TYPE_LABEL = { buy:'ซื้อ', sell:'ขาย' };
  function entryType(e){ return e.type === 'sell' ? 'sell' : 'buy'; }

  // category: กรองหมวดหมู่ (all/zeny/item/other) — แทนที่ view เดิม ('item'/'day') ที่ถูกตัด "ตามวัน" ออกแล้ว
  var historyState = { serverId:'all', userChangedServer:false, category:'all', range:'today', search:'', expanded:{}, expandedDays:{}, soldOutOpen:null };
  // ป้าย "New" 2 ชั้น ไม่ auto-เปิดการ์ดให้อีกต่อไป (การ์ดเริ่มปิดเสมอ) ป้ายเป็นตัวดึงความสนใจแทน:
  // ชั้น 1 (recentNewGroupIds) = จุดบนสุดที่หัวการ์ดไอเทม หายเมื่อกดเปิดการ์ดนั้น
  // ชั้น 2 (recentNewTxIds) = จุดที่หัวกลุ่มวันที่ข้างในการ์ด หายเมื่อกดเปิดกลุ่มวันที่นั้นดูรายการจริง
  // เก็บลง localStorage ทั้งคู่ ให้อยู่ข้ามการรีเฟรชหน้า จนกว่าจะกดเปิดดูจริงตามลำดับชั้น
  var recentNewGroupIds = {};
  var recentNewTxIds = {};
  // Acknowledging the sold-out header must not mark its child cards/days as read.
  var soldNewSeen = {};
  function saveSoldNewSeen(){ if(App.keys) persist(App.keys.soldNewSeen, soldNewSeen); }
  function saveRecentNewGroupIds(){ if(App.keys) persist(App.keys.recentNewGroup, recentNewGroupIds); }
  function saveRecentNewTxIds(){ if(App.keys) persist(App.keys.recentNewTx, recentNewTxIds); }
  // ดัชนี id ของ tx ที่อยู่ในแต่ละกลุ่มวันที่ — สร้างใหม่ทุกครั้งที่ render เพื่อรู้ว่า
  // ตอนกดเปิดกลุ่มวันที่ไหน ควรเคลียร์ป้าย New ของ id ไหนบ้าง (ไม่ใช่เคลียร์รวมทุกกลุ่ม)
  var historyDayTxIds = {};
  // ค่าเริ่มต้นของตัวกรองเซิร์ฟเวอร์ (ประวัติ+กราฟ) = เซิร์ฟแรกที่ตั้งค่าไว้ในบัญชี ถ้ามีข้อมูล/เลือกได้จริง
  // ไม่งั้น fallback ไปตัวแรกในลิสต์ที่มีให้เลือก กันกรณีเซิร์ฟแรกของบัญชียังไม่เคยมีประวัติเลย
  // (userChangedServer กันไว้ไม่ให้ค่าเริ่มต้นทับสิ่งที่ผู้ใช้เลือกเองไปแล้ว เช่นกด "ทั้งหมด")
  function firstMyServerIn(ids){
    var firstMine = myServerIds()[0];
    return (firstMine && ids.indexOf(firstMine)!==-1) ? firstMine : (ids[0] || null);
  }

  function mrDateStr(d){ return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); }

  // ไม่กรองเซิร์ฟพักที่ซ่อนไว้ — ใช้สำหรับหน้าตั้งค่า (ต้องเห็นทุกเซิร์ฟที่เคยมีประวัติ ถึงจะติ๊กเปิดกลับได้)
  function rawHistoryServerIds(){
    var ids = [];
    App.merchantLog.forEach(function(e){ if(ids.indexOf(e.serverId)===-1) ids.push(e.serverId); });
    return ids;
  }
  // รายชื่อเซิร์ฟใน dropdown ของ "ประวัติซื้อ-ขาย" กับกราฟกำไร — ตัดเซิร์ฟพักที่ผู้ใช้ซ่อนไว้ออก
  // (ดู isHistoryServerShown / การ์ด "เซิร์ฟเวอร์เก่า (พัก) ที่มีประวัติ" ในหน้าตั้งค่า)
  function historyServerIds(){
    return rawHistoryServerIds().filter(isHistoryServerShown);
  }
  // รายชื่อเซิร์ฟใน dropdown ของ "ประวัติ" กับกราฟกำไร = เซิร์ฟที่มีข้อมูลบันทึกไว้
  // บวกทุกเซิร์ฟในกล่องซื้อ-ขาย (ยังไม่มีข้อมูลก็เลือกดูได้) — ไม่ขึ้นกับว่าฟอร์มกำลังเลือกเซิร์ฟไหน
  // ไม่งั้นเซิร์ฟที่เลือกค้างไว้ (ยังไม่มีข้อมูล) จะหลุดจากรายชื่อแล้วเด้งไปเซิร์ฟแรกตอนสลับเซิร์ฟในฟอร์ม
  function historyPickerServerIds(){
    var ids = historyServerIds();
    (App.merchantServers || []).concat(App.currentServerId ? [App.currentServerId] : []).forEach(function(id){
      if(id && ids.indexOf(id)===-1) ids.push(id);
    });
    return ids;
  }
  // เซิร์ฟที่เลือกค้างไว้ใน dropdown ประวัติ / กราฟ — จำแยกกัน ในเครื่องนี้ต่อบัญชี (ผู้ใช้เลือก 8 ต.ค. 2569 · ไม่ซิงก์คลาวด์)
  // ยังไม่เคยเลือก = null → ใช้ค่าเริ่มต้นเดิม (เซิร์ฟแรกของบัญชี) · เซิร์ฟที่จำไว้หายจากรายชื่อ → populate* กลับไปเซิร์ฟแรกเอง
  function restoreServerPick(keys){
    if(!historyState || !keys) return;
    var pick = store(keys.historyServerPick, null) || {};
    historyState.serverId = pick.history || 'all';
    historyState.userChangedServer = !!pick.history;
    mrChartServerId = pick.chart || null;
    mrChartServerUserChanged = !!pick.chart;
  }
  function saveServerPick(){
    if(!App.keys) return;
    persist(App.keys.historyServerPick, {
      history: historyState.userChangedServer ? historyState.serverId : null,
      chart: mrChartServerUserChanged ? mrChartServerId : null
    });
  }
  // ช่วงเวลา (TF) ที่เลือกค้างไว้ — ประวัติ/กราฟ บัญชีนักลงทุน + ประวัติ/กราฟ ยอดนักฟาร์ม จำแยกกัน ในเครื่องนี้ต่อบัญชี
  // (ผู้ใช้ขอ 9 ต.ค. 2569: ค้างค่าจนกว่าจะเปลี่ยนเอง — สลับหน้า / เปลี่ยนเซิร์ฟ / รีเฟรช ไม่รีเซ็ตกลับ "วันนี้" · ไม่ซิงก์คลาวด์)
  // ยังไม่เคยเลือก หรือค่าที่จำไว้ไม่มีในตัวเลือกแล้ว = "วันนี้" · บัญชีฟรีถูกบังคับเป็น "วันนี้" ตอนวาด (ค่าที่จำไว้ไม่ถูกทับ
  // เพราะบันทึกเฉพาะตอนผู้ใช้เปลี่ยนเอง ทีละช่อง) · ผู้เยี่ยมชมไม่บันทึก
  var TF_PICK_SELECTS = { mrHistory:'mrHistoryRange', mrChart:'mrChartTimeframeSelect', farmHistory:'farmHistoryRange', farmChart:'farmTimeframeSelect' };
  function restoreTfPick(keys){
    if(!historyState || !keys) return;
    var pick = store(keys.tfPick, null) || {};
    var val = {};
    Object.keys(TF_PICK_SELECTS).forEach(function(name){
      var sel = document.getElementById(TF_PICK_SELECTS[name]);
      var v = pick[name];
      var ok = sel && typeof v === 'string' && Array.prototype.some.call(sel.options, function(o){ return o.value === v; });
      val[name] = ok ? v : 'today';
      if(sel) sel.value = val[name];
    });
    historyState.range = val.mrHistory;
    mrChartTimeframe = val.mrChart;
    farmHistoryRange = val.farmHistory;
    farmTimeframe = val.farmChart;
  }
  function saveTfPick(name, value){
    if(!App.keys || App.isGuest) return;
    var pick = store(App.keys.tfPick, null) || {};
    pick[name] = value;
    persist(App.keys.tfPick, pick);
  }

  var lastHistoryServerIdsKey = null;
  function populateHistoryServerFilter(){
    var sel = document.getElementById('historyServerFilter');
    var ids = historyPickerServerIds();
    var invalid = historyState.serverId!=='all' && ids.indexOf(historyState.serverId)===-1;
    if(!historyState.userChangedServer || invalid) historyState.serverId = firstMyServerIn(ids) || 'all';
    // ใส่สถานะพัก/ไม่พักลงไปในคีย์ด้วย ไม่งั้นถ้า labels เปลี่ยน (เช่นโปรไฟล์เพิ่งโหลดเสร็จ)
    // แต่ ids ชุดเดิม จะไม่รีเฟรช dropdown ให้ ป้าย "(พัก)" จะค้างผิดอยู่แบบนั้นตลอด
    var key = ids.map(function(id){ return id+(isRetiredServer(id)?'1':'0'); }).join('|');
    if(key !== lastHistoryServerIdsKey){
      lastHistoryServerIdsKey = key;
      sel.innerHTML = ids.map(function(id){
        return '<option value="'+id+'">'+serverLabel(id)+'</option>';
      }).join('')+'<option value="all">ทั้งหมด</option>';
    }
    sel.value = historyState.serverId;

    var tag = document.getElementById('mrHistoryServerTag');
    var tagNames = historyState.serverId==='all'
      ? ids.map(function(id){ var sv = serverRateById(id); return sv?sv.name:id; })
      : [(function(){ var sv = serverRateById(historyState.serverId); return sv ? sv.name : (historyState.serverId||''); })()];
    tag.innerHTML = tagNames.map(function(n){ return '<span class="farm-revenue-server">'+n+'</span>'; }).join('');
  }

  // Single source of truth for "which entries match the history panel's active filters"
  // (server + ช่วงเวลา + ค้นหา). Both views and the summary tiles are built from this, so
  // the tiles always total exactly what's on screen.
  function historyRangeStartTs(){
    return capStartTsForPlan(tfRangeStartTs(historyState.range), hasTradePlan());
  }
  function historyLineMatches(l){
    if(!historyState.search) return true;
    return String(l && l.name || '').toLowerCase().indexOf(historyState.search)!==-1;
  }
  // `opts.ignoreRange` skips the ช่วงเวลา filter (server + ค้นหา still apply) — used to
  // pull an item's full buy/sell history for accurate cost/remaining math even when only
  // one side of a trade (say, a sale made today of stock bought last week) falls inside
  // the currently selected range.
  function filteredMerchantEntries(opts){
    opts = opts || {};
    var entries = App.merchantLog.slice();
    if(historyState.serverId!=='all') entries = entries.filter(function(e){ return e.serverId===historyState.serverId; });
    if(historyState.category!=='all') entries = entries.filter(function(e){ return (e.category||'zeny')===historyState.category; });
    // ignoreRange ข้ามแค่ช่วงเวลาที่เลือก — เพดานของแพ็กฟรี (ดูได้แค่วันนี้) ยังบังคับเสมอ
    // (เดิมการ์ดไอเทม/M ที่มีรายการวันนี้ ดึงประวัติเก่าทั้งหมดมาโชว์ บัญชีฟรีเลยเห็นประวัติย้อนหลังได้ครบ)
    // แพ็กที่ปลดลิมิต: capStartTsForPlan(null, true) = null → เหมือนเดิม
    var startTs = opts.ignoreRange ? capStartTsForPlan(null, hasTradePlan()) : historyRangeStartTs();
    if(startTs!=null) entries = entries.filter(function(e){ return e.ts>=startTs; });
    if(historyState.search) entries = entries.filter(function(e){ return (e.lines||[]).some(historyLineMatches); });
    return entries;
  }
  // Every (entry, line) pair that passes the filters, newest first — the unit both
  // views render. A record saved with several lines shows as one row per line.
  function historyScopedLines(opts){
    var out = [];
    filteredMerchantEntries(opts).forEach(function(e){
      var t = entryType(e);
      (e.lines||[]).forEach(function(l){ if(historyLineMatches(l)) out.push({ entry:e, line:l, type:t }); });
    });
    out.sort(function(a,b){ return b.entry.ts-a.entry.ts; });
    return out;
  }
  function lineBahtValue(e, l){
    var total = parseFloat(l.total)||0;
    if(lineCurrency(l)!=='zeny') return total;
    return e.exchangeRate>0 ? farmZenyToBaht(total, e.exchangeRate) : 0;
  }
  var MR_CATEGORY_LABEL = { zeny:'M', item:'Item', other:'อื่นๆ' };
  function historyCategoryTag(cat){ return '<span class="mr-cat-tag">'+(MR_CATEGORY_LABEL[cat]||MR_CATEGORY_LABEL.zeny)+'</span>'; }
  function historyServerTag(serverId){ var sv = serverRateById(serverId); return '<span class="mr-cat-tag">'+(sv?sv.name:serverId)+'</span>'; }
  function historyEscape(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function fmtTimeShort(ts){ return new Date(ts).toLocaleTimeString('th-TH', {hour:'2-digit',minute:'2-digit'}); }
  function historyDayLabel(ts){
    var d = new Date(ts);
    var today = new Date(); today.setHours(0,0,0,0);
    var day = new Date(d); day.setHours(0,0,0,0);
    var diff = Math.round((today-day)/86400000);
    var text = d.toLocaleDateString('th-TH', {day:'numeric',month:'short',year:'numeric'});
    if(diff===0) return 'วันนี้ · '+text;
    if(diff===1) return 'เมื่อวาน · '+text;
    return text;
  }
  function historyEmptyHtml(){
    if(!App.merchantLog.length) return '<p class="mr-empty"><span class="dashboard-empty-title">'+(App.isGuest ? 'ประวัติซื้อ–ขายของคุณอยู่ที่นี่' : 'เริ่มต้นด้วยรายการแรกของคุณ')+'</span><span class="dashboard-empty-detail">'+(App.isGuest ? 'เข้าสู่ระบบด้วยปุ่มด้านบนเพื่อดูข้อมูลของคุณ หรือสมัครสมาชิกหากยังไม่มีบัญชี ตัวเลข 0 ในหน้านี้ยังไม่ใช่ข้อมูลบัญชีของคุณ' : 'ใช้ปุ่ม "ไปฟอร์มซื้อ–ขาย" ด้านบนเพื่อบันทึกรายการ เมื่อบันทึกแล้วจะดูประวัติและยอดสรุปได้ที่นี่')+'</span></p>';
    if(historyState.search) return '<p class="mr-empty"><span class="dashboard-empty-title">ไม่พบไอเทมชื่อ "'+historyEscape(historyState.search)+'"</span><span class="dashboard-empty-detail">ลองเปลี่ยนคำค้น หรือตรวจสอบหมวดหมู่ เซิร์ฟเวอร์ และช่วงเวลาที่เลือกด้านบน</span></p>';
    return '<p class="mr-empty"><span class="dashboard-empty-title">ไม่มีรายการในช่วงเวลานี้</span><span class="dashboard-empty-detail">ลองเลือกช่วงเวลาที่กว้างขึ้น หรือตรวจสอบหมวดหมู่และเซิร์ฟเวอร์ในตัวกรองด้านบน</span></p>';
  }

  // Groups the filtered lines by server+category+item name(+slots) so "ซื้อมาเท่าไหร่,
  // ขายไปเท่าไหร่, เหลือกี่อัน, กำไรเท่าไหร่" reads at a glance instead of having to
  // mentally match up separate buy/sell rows. Cost of goods sold is FIFO (see below), so
  // profit reflects only what was actually sold — unsold stock is never counted as a
  // "loss". Each group also carries its own transaction rows (tx).
  //
  // The ช่วงเวลา filter decides which items are LISTED (touched at all within the range)
  // AND, since 9 ต.ค. 2569 (ลูกค้าขอ — เลือก "วันนี้" แล้วกำไรบนการ์ดยังเป็นยอดสะสมทั้งหมด), the card's
  // ซื้อมา / ขายไป / กำไร and its tx list cover only the range:
  //   กำไร = sales in the range − FIFO cost of the units sold, where the cost comes from the item's
  //   WHOLE history (bought last week, sold today = real cost, not "bought from nowhere") — the same
  //   realizedSales() the summary tile "กำไรจากที่ขายแล้ว" uses, so the two always add up.
  //   เหลือ / ทุนค้าง / ขายเกินที่ซื้อ / ขายหมดแล้ว = stock on hand NOW, always from the whole history
  //   (a range-only count would show "ขายเกินที่ซื้อ" for stock bought before the range).
  // ช่วง "ทั้งหมด" = ตัวเลขเหมือนเดิมทุกอย่าง
  function computeHistoryItemGroups(){
    var activeKeys = {};
    historyScopedLines().forEach(function(t){
      var e = t.entry, l = t.line;
      activeKeys[e.serverId+'|'+(e.category||'zeny')+'|'+l.name+'|'+JSON.stringify(l.slots||[])] = true;
    });
    var startTs = historyRangeStartTs();
    var inRange = function(ts){ return startTs==null || ts>=startTs; };
    var groups = {}, order = [];
    historyScopedLines({ ignoreRange:true }).forEach(function(t){
      var e = t.entry, l = t.line;
      var slots = l.slots || [];
      var key = e.serverId+'|'+(e.category||'zeny')+'|'+l.name+'|'+JSON.stringify(slots);
      if(!activeKeys[key]) return; // not touched within the selected range — don't list it
      if(!groups[key]){
        groups[key] = { key:key, name:l.name, slots:slots, category:e.category||'zeny', serverId:e.serverId,
                        buyQty:0, buyBaht:0, sellQty:0, sellBaht:0, buyQtyAll:0, sellQtyAll:0, lastTs:0, tx:[], allTx:[] };
        order.push(key);
      }
      var g = groups[key];
      var qty = parseFloat(l.qty)||0, baht = lineBahtValue(e, l);
      if(t.type==='buy') g.buyQtyAll += qty; else g.sellQtyAll += qty;
      g.allTx.push(t);
      if(!inRange(e.ts)) return;   // นอกช่วง: นับแค่ยอดคงเหลือ/ต้นทุน ไม่โชว์ในการ์ด
      if(t.type==='buy'){ g.buyQty += qty; g.buyBaht += baht; }
      else { g.sellQty += qty; g.sellBaht += baht; }
      if(e.ts>g.lastTs) g.lastTs = e.ts;
      g.tx.push(t);
    });
    return order.map(function(key){
      var g = groups[key];
      // FIFO (ซื้อก่อน-ขายก่อน) over the whole history: each sale consumes the oldest unsold
      // lots, so what's left on hand is the most recently bought stock at its own price — not an
      // average blended with lots that were already sold. A sale made before its purchase was
      // logged runs a deficit that the next purchase covers first, keeping เหลือ = ซื้อมา − ขายไป.
      var lots = [], deficit = 0;
      g.allTx.slice().reverse().forEach(function(t){          // allTx is newest-first
        var qty = parseFloat(t.line.qty)||0;
        if(qty<=0) return;
        if(t.type==='buy'){
          if(deficit>0){ var cover = Math.min(qty, deficit); deficit -= cover; qty -= cover; }
          if(qty>0) lots.push({ qty:qty, unitCost:lineBahtValue(t.entry, t.line)/(parseFloat(t.line.qty)||1) });
        } else {
          var need = qty;
          while(need>0 && lots.length){
            var lot = lots[0];
            var take = Math.min(need, lot.qty);
            lot.qty -= take; need -= take;
            if(lot.qty<=0) lots.shift();
          }
          deficit += need;
        }
      });
      g.remaining = roundQty(g.buyQtyAll - g.sellQtyAll);
      g.leftCost = lots.reduce(function(s,lot){ return s+lot.qty*lot.unitCost; }, 0);
      g.profit = realizedSales(g.allTx).reduce(function(s,x){ return inRange(x.ts) ? s+x.profit : s; }, 0);
      return g;
    }).sort(function(a,b){ return b.lastTs-a.lastTs; });
  }

  // One transaction row. opts.showName → item name in the main cell (ตามวัน view);
  // otherwise the date goes there (ตามไอเทม view, where the card already names the item).
  function historyTxRowHtml(t, opts){
    var e = t.entry, l = t.line;
    var cat = e.category || 'zeny';
    var isZeny = lineCurrency(l)==='zeny';
    var showZenyTag = (cat==='item' || cat==='other') && isZeny;
    var edited = (e.editHistory && e.editHistory.length) ? ' mr-edited-hover' : '';
    var serverTag = opts.showServer ? ' '+historyServerTag(e.serverId) : '';
    var imgPath = lineImagePath(l);
    // ป้าย "ล่าสุด" ที่แถว: ผู้เรียก (historyTxGroupedByDayHtml) ชี้ให้เฉพาะรายการใหม่ล่าสุดของวันนั้นแถวเดียว
    var newBadge = opts.latest ? '<span class="mr-tx-new-badge">ล่าสุด</span>' : '';
    var main = opts.showName
      ? itemImageNameHtml(imgPath, itemNameWithSlots(l.name||'', l.slots), l.name)+(showZenyTag?zenyNameTag():'')+serverTag
      : itemImageNameHtml(imgPath, '', l.name)+'<span class="'+edited.trim()+'">'+(opts.timeOnly?fmtTimeShort(e.ts):fmtDateTime(e.ts))+newBadge+'</span>'+serverTag;
    var totalHtml = fmtCurrencyAmount(l.total, lineCurrency(l));
    if(isZeny && e.exchangeRate>0) totalHtml += ' <small class="mr-rate-hover">≈ '+fmtNum(farmZenyToBaht(parseFloat(l.total)||0, e.exchangeRate))+' บ</small>';
    // ขายไอเทมโดยไม่ได้เลือกจากคลัง (กรอกเองตรงๆ) = ไม่มีต้นทุนที่รู้ที่มาผูกไว้เลย เตือนให้เห็นชัด
    // กันเข้าใจผิดว่ายอดกำไรที่ขึ้นคือกำไรจริงหลังหักต้นทุนแล้ว — วางต่อท้ายเวลา/ชื่อในบรรทัดเดียวกันเลย
    var hasNoStockWarning = t.type==='sell' && cat==='item' && !l.warehouseSale;
    if(hasNoStockWarning) main += '<span class="mr-tx-nostock-warn">⚠ ไม่ได้เลือกจากคลัง ไม่ได้ลบต้นทุน</span>';
    return '<div class="mr-tx type-'+t.type+'" data-entry-id="'+e.id+'">'+
      '<span class="mr-type-badge '+t.type+'">'+MR_TYPE_LABEL[t.type]+'</span>'+
      '<span class="mr-tx-main'+(hasNoStockWarning?' has-warn':'')+'">'+main+'</span>'+
      '<span class="mr-tx-calc">'+fmtQty(l.qty, cat)+' × '+fmtNum(l.rate)+'</span>'+
      '<span class="mr-tx-total">'+totalHtml+'</span>'+
      (opts.showTime ? '<span class="mr-tx-time'+edited+'">'+fmtTimeShort(e.ts)+newBadge+'</span>' : '')+
      '<button type="button" class="mr-del" data-del="'+e.id+'" title="ลบรายการนี้">🗑</button>'+
    '</div>';
  }

  // The tx list inside an expanded item card is grouped by day (its own mini "ตามวัน"),
  // each day collapsible — an item like M can span dozens of transactions over weeks, and
  // a flat list of all of them makes the card unreadably long. Days start collapsed
  // and retain the open/closed state explicitly chosen by the user.
  function historyTxGroupedByDayHtml(g){
    var order = [], byDay = {};
    g.tx.forEach(function(t){
      var k = mrDateStr(new Date(t.entry.ts));
      if(!byDay[k]){ byDay[k] = { ts:t.entry.ts, rows:[], buy:0, sell:0 }; order.push(k); }
      byDay[k].rows.push(t);
      byDay[k][t.type] += lineBahtValue(t.entry, t.line);
    });
    return order.map(function(dayKey, idx){
      var d = byDay[dayKey];
      var dayGroupKey = g.key+'|'+dayKey;
      historyDayTxIds[dayGroupKey] = d.rows.map(function(t){ return t.entry.id; });
      var open = historyState.expandedDays[dayGroupKey];
      if(open===undefined) open = false; // only a user click opens a day
      var tot = [];
      if(d.sell) tot.push('<span class="sell">ขาย '+fmtNum(d.sell)+' บ</span>');
      if(d.buy) tot.push('<span class="buy">ซื้อ '+fmtNum(d.buy)+' บ</span>');
      var dayHasNew = d.rows.some(function(t){ return recentNewTxIds[t.entry.id]; });
      // ป้ายต่อเป็นทอด การ์ด → กลุ่มวันที่ → แถวรายการล่าสุดข้างใน: แถวที่ได้ป้ายคือรายการใหม่ที่เวลาล่าสุดของวันนั้น
      // (ยังไม่เปิดดู หรือเพิ่งเปิดกลุ่มวันนี้ดูในรอบนี้ — historySeenNewTxIds) ใช้เหมือนกันทุกหมวด Zeny / ไอเทม / อื่นๆ
      var seenNew = (typeof historySeenNewTxIds !== 'undefined' && historySeenNewTxIds) || {};
      var latestNewId = null, latestNewTs = -Infinity;
      d.rows.forEach(function(t){
        var id = t.entry.id;
        if((recentNewTxIds[id] || seenNew[id]) && t.entry.ts > latestNewTs){ latestNewTs = t.entry.ts; latestNewId = id; }
      });
      return '<div class="mr-ic-day'+(open?' open':'')+'" data-day-key="'+encodeURIComponent(dayGroupKey)+'">'+
        '<button type="button" class="mr-ic-day-head" aria-expanded="'+(open?'true':'false')+'">'+
          (dayHasNew ? '<span class="mr-ic-new-badge">ล่าสุด</span>' : '')+
          '<span class="mr-ic-chev">▸</span>'+
          '<span>'+historyDayLabel(d.ts)+'</span>'+
          '<span class="mr-ic-day-count">'+d.rows.length+' รายการ</span>'+
          '<span class="mr-ic-day-tot">'+tot.join(' · ')+'</span>'+
        '</button>'+
        '<div class="mr-tx-list"'+(open?'':' hidden')+'>'+
          d.rows.map(function(t){ return historyTxRowHtml(t, { showName:false, showTime:false, showServer:false, timeOnly:true, latest:t.entry.id===latestNewId }); }).join('')+
        '</div>'+
      '</div>';
    }).join('');
  }

  function historyItemRowHtml(g, showServer, displayIndex){
    // หน่วย: หมวด M นับเป็น "M", ที่เหลือนับเป็น "ชิ้น"
    var unit = g.category==='zeny' ? 'M' : 'ชิ้น';
    var over = g.remaining<0 ? -g.remaining : 0;        // ขายเกินกว่าที่บันทึกซื้อไว้
    var left = g.remaining>0 ? g.remaining : 0;
    var open = !!historyState.expanded[g.key];
    var leftSub = over>0 ? 'ขายเกินที่ซื้อ '+fmtQty(over, g.category)+' '+unit
                : (left>0 ? 'ทุนค้าง ~'+fmtNum(Math.round(g.leftCost))+' บ' : (g.buyQtyAll>0 ? 'ขายหมดแล้ว' : '—'));
    // "เฉลี่ย X บ/หน่วย" under a cell — lets ซื้อมา vs ขายไป price-per-unit be compared at a glance.
    var avgLine = function(baht, qty, u){
      return qty>0 ? '<small class="mr-it-avg" title="เฉลี่ย '+fmtNum(baht/qty)+' บ/'+u+'">เฉลี่ย '+fmtNum(Math.round(baht/qty))+'บ/'+u+'</small>' : '';
    };
    var buyDisplay = function(value){
      return value ? '-'+fmtNum(Math.abs(value)) : fmtNum(0);
    };
    var buyAvgLine = avgLine(g.buyBaht, g.buyQty, unit);
    var groupHasNew = !!recentNewGroupIds[g.key];
    var profitCell = g.sellQty<=0
      ? '<span class="mr-it-cell profit none"><i>กำไร</i><b>—</b><small>'+(g.sellQtyAll>0 ? 'ไม่มีขายในช่วงนี้' : 'ยังไม่ได้ขาย')+'</small></span>'
      : '<span class="mr-it-cell profit"><i>กำไร</i><b class="'+(g.profit>=0?'profit-pos':'profit-neg')+'">'+(g.profit>=0?'+':'')+fmtNum(g.profit)+' บ</b>'+
        '<small class="mr-profit-sale-note">ขายไป '+fmtQty(g.sellQty, g.category)+' '+unit+'</small></span>';
    var category = g.category==='zeny' ? 'zeny' : (g.category==='item' ? 'item' : 'other');
    var imagePath = historyGroupImagePath(g);
    var nameHtml = itemImageNameHtml(category==='zeny'?'':imagePath, itemNameWithSlots(g.name, g.slots), g.name);
    if(imagePath && category!=='zeny') nameHtml = nameHtml.replace(ITEM_IMAGE_ICON, ITEM_IMAGE_ICON+'<img class="mr-history-thumb" data-thumb-path="'+escapeHtml(imagePath)+'" alt="" loading="lazy">');
    return '<div class="mr-it-row mr-ic mr-history-'+category+' history-alt-'+(displayIndex%2===0?'odd':'even')+(open?' open':'')+'" data-key="'+encodeURIComponent(g.key)+'">'+
      '<button type="button" class="mr-ic-head" aria-expanded="'+(open?'true':'false')+'" title="กดเพื่อดูรายการซื้อ-ขายของไอเทมนี้">'+
        '<span class="mr-ic-chev">▸</span>'+
        '<span class="mr-it-namewrap">'+
          '<span class="mr-it-name">'+(!imagePath || category==='zeny' ? historyCategoryIcon(category, true) : '')+nameHtml+'</span>'+
          '<span class="mr-it-tags"'+(category==='item'?' hidden':'')+'>'+(category==='zeny'?'<span class="chip">M</span>':category==='item'?'':historyCategoryTag(g.category))+'</span>'+
          // ป้าย "ล่าสุด" อยู่ต่อท้ายชื่อในบรรทัดเดียวกัน (ชื่อ → ป้ายหมวด เช่น M → ล่าสุด) ก่อนชื่อเซิร์ฟเวอร์
          (groupHasNew ? '<span class="mr-ic-new-badge">ล่าสุด</span>' : '')+
          (showServer?'<span class="mr-history-server">'+historyServerTag(g.serverId)+'</span>':'')+
        '</span>'+
        (category!=='zeny' ? '<span class="mr-compact-metrics"><span class="mr-compact-remaining"><span>คงเหลือ</span> <b>'+fmtNum(left)+' '+unit+'</b></span><span class="mr-compact-profit"><span>กำไร</span> <b class="'+(g.sellQty<=0?'':g.profit>=0?'profit-pos':'profit-neg')+'">'+(g.sellQty<=0?'—':(g.profit>=0?'+':'')+fmtNum(g.profit)+' บ')+'</b></span>'+(over>0?'<span class="mr-compact-warning">ขายเกินที่ซื้อ '+fmtNum(over)+' '+unit+'</span>':'')+'</span>' : '')+
      '</button>'+
      '<span class="mr-it-cell buy"><i>ซื้อมา</i><b>'+fmtQty(g.buyQty, g.category)+' '+unit+'</b><small>'+buyDisplay(g.buyBaht)+' บ</small>'+buyAvgLine+'</span>'+
      '<span class="mr-it-cell sell"><i>ขายไป</i><b>'+fmtQty(g.sellQty, g.category)+' '+unit+'</b><small>'+fmtNum(g.sellBaht)+' บ</small>'+avgLine(g.sellBaht, g.sellQty, unit)+'</span>'+
      '<span class="mr-it-cell left'+(left>0?'':' zero')+'"><i>เหลือ</i><b>'+fmtQty(left, g.category)+' '+unit+'</b><small>'+leftSub+'</small>'+(left>0?avgLine(g.leftCost, left, unit):'')+'</span>'+
      profitCell+
      '<div class="mr-ic-body"'+(open?'':' hidden')+'>'+historyTxGroupedByDayHtml(g)+'</div>'+
    '</div>';
  }

  // Presentation only: keep cards as direct children for existing event/CSS hooks.
  function historyCategoryIcon(category, onCard){
    // การ์ด M ใช้รูปเหรียญ (assets/zeny-coin.webp) · หัวหมวด "Zeny" ยังเป็นไอคอน Z แบบเส้นเหมือนเดิม (ผู้ใช้ขอไว้) · ไอเทม/อื่น ๆ ไม่เปลี่ยน
    if(category==='zeny' && onCard) return '<span class="mr-history-icon mr-history-icon-coin" aria-hidden="true"><img src="assets/zeny-coin.webp" alt="" width="32" height="32" decoding="async"></span>';
    var shape = category==='zeny'
      ? '<circle cx="12" cy="12" r="8"/><path d="M9 8h6l-6 8h6"/>'
      : category==='item' ? '<path d="m12 3 8 5v8l-8 5-8-5V8l8-5Zm-8 5 8 5 8-5M12 13v8"/>'
      : '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>';
    return '<span class="mr-history-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">'+shape+'</svg></span>';
  }

  // UI-only pagination. Filter the full history first; never paginate accounting inputs.
  var historyPaging = { filters:null, pages:{}, sizes:{} };
  function resetHistoryPagingForFilters(){
    var filters = JSON.stringify([App.keys && App.keys.merchantLog, historyState.serverId, historyState.category, historyState.range, historyState.search]);
    if(historyPaging.filters!==filters){ historyPaging.filters=filters; historyPaging.pages={}; }
  }
  function historyPageWindow(rows, key){
    var size = historyPaging.sizes[key] || 10;
    var pages = Math.max(1, Math.ceil(rows.length/size));
    var page = Math.max(1, Math.min(historyPaging.pages[key] || 1, pages));
    historyPaging.pages[key]=page;
    return { size:size, page:page, pages:pages, start:(page-1)*size, rows:rows.slice((page-1)*size,page*size) };
  }
  function historyPagerHtml(window, total, key, label){
    return '<div class="mr-history-pager" data-pager="'+key+'" role="group" aria-label="แบ่งหน้า '+label+'">'+
      '<span class="mr-page-status" aria-live="polite">'+(window.start+1)+'–'+Math.min(window.start+window.size,total)+' จาก '+total+' รายการ</span>'+
      '<label>ต่อหน้า <select data-history-size="'+key+'" aria-label="จำนวนรายการต่อหน้า '+label+'">'+[10,20,50].map(function(size){ return '<option'+(size===window.size?' selected':'')+'>'+size+'</option>'; }).join('')+'</select></label>'+
      '<span class="mr-page-actions"><button type="button" data-history-page="'+key+'" data-page="'+(window.page-1)+'"'+(window.page===1?' disabled':'')+'>ก่อนหน้า</button><span>'+window.page+' / '+window.pages+'</span><button type="button" data-history-page="'+key+'" data-page="'+(window.page+1)+'"'+(window.page===window.pages?' disabled':'')+'>ถัดไป</button></span></div>';
  }
  function historyCategoryRowsHtml(groups, showServer, scope){
    return ['zeny','item','other'].map(function(category){
      var rows = groups.filter(function(g){ return (g.category||'zeny')===category; });
      if(!rows.length) return '';
      var label = category==='zeny' ? 'Zeny' : (category==='item' ? 'ไอเทม' : 'อื่น ๆ');
      var key = (scope || 'active')+'-'+category;
      var window = category==='zeny' ? null : historyPageWindow(rows,key);
      return '<h3 class="mr-history-section mr-history-'+category+'" data-history-section="'+key+'" tabindex="-1">'+historyCategoryIcon(category)+
        '<span>'+label+'</span><span class="mr-history-count">'+rows.length+' รายการ</span></h3>'+
        (window?window.rows:rows).map(function(g, idx){ return historyItemRowHtml(g, showServer, idx); }).join('')+
        (window ? historyPagerHtml(window,rows.length,key,label) : '');
    }).join('');
  }

  function renderHistoryItemView(list){
    resetHistoryPagingForFilters();
    var groups = computeHistoryItemGroups();
    if(!groups.length){ list.innerHTML = historyEmptyHtml(); return; }
    var showServer = historyState.serverId==='all';
    // Items still on hand (or never sold) come first; fully sold-out ones fold into a
    // group underneath so a long history doesn't bury what still needs selling.
    var isSoldOut = function(g){ return g.sellQtyAll>0 && g.remaining<=0; }; // ขายหมดของจริง (ทั้งประวัติ) ไม่ใช่แค่ในช่วง
    var active = groups.filter(function(g){ return !isSoldOut(g); });
    var soldOut = groups.filter(isSoldOut);
    var html = '<div class="mr-it">'+
      historyCategoryRowsHtml(active, showServer);
    if(soldOut.length){
      var soldOpen = historyState.soldOutOpen==null ? !active.length : historyState.soldOutOpen;
      var soldProfit = soldOut.reduce(function(s,g){ return s+g.profit; }, 0);
      var soldHasNew = soldOut.some(function(g){ return recentNewGroupIds[g.key] && !soldNewSeen[g.key]; });
      html += '<div class="mr-it-group-wrap">'+
        '<button type="button" class="mr-it-group'+(soldOpen?' open':'')+'" id="mrItSoldToggle" aria-expanded="'+(soldOpen?'true':'false')+'">'+
          (soldHasNew ? '<span class="mr-ic-new-badge">ล่าสุด</span>' : '')+
          '<span class="mr-ic-chev">▸</span>ขายหมดแล้ว '+soldOut.length+' รายการ'+
          '<span class="mr-it-group-profit '+(soldProfit>=0?'profit-pos':'profit-neg')+'">กำไรรวม '+(soldProfit>=0?'+':'')+fmtNum(soldProfit)+' บ</span>'+
        '</button>'+
        '<div class="mr-it" id="mrItSoldList"'+(soldOpen?'':' hidden')+'>'+historyCategoryRowsHtml(soldOut, showServer, 'sold')+'</div>'+
      '</div>';
    }
    list.innerHTML = html+'</div>';
    hydrateItemThumbs(list);
  }

  function renderMerchantHistory(){
    // บัญชีฟรี (ล็อกอินแล้ว): ช่วงเวลาประวัติเลือกได้แค่ "วันนี้"
    var tradeRangeAllowed = !App.profile || hasTradePlan();
    if(!tradeRangeAllowed) historyState.range = 'today';
    lockHistoryRangeSelect(document.getElementById('mrHistoryRange'), tradeRangeAllowed);
    renderFreeQuotaNotes();
    populateHistoryServerFilter();
    renderMerchantSummary();
    var list = document.getElementById('mrHistoryList');
    renderHistoryItemView(list);
  }

  function summaryTilesHtml(buyTotal, sellTotal, unit, realized){
    var profit = sellTotal - buyTotal;
    return '<div class="mr-summary-row">'+
      '<div class="mr-summary-item"><span class="mr-summary-label">ขายทั้งหมด</span><span class="mr-summary-value sell">'+fmtNum(sellTotal)+' '+unit+'</span></div>'+
      '<div class="mr-summary-item"><span class="mr-summary-label">ซื้อทั้งหมด</span><span class="mr-summary-value buy">'+(buyTotal ? '-'+fmtNum(Math.abs(buyTotal)) : fmtNum(0))+' '+unit+'</span></div>'+
      '<div class="mr-summary-item"><span class="mr-summary-label">เงินสุทธิ (ขาย − ซื้อ)</span><span class="mr-summary-value '+(profit>=0?'profit-pos':'profit-neg')+'">'+(profit>=0?'+':'')+fmtNum(profit)+' '+unit+'</span></div>'+
      // กำไรจริงของช่วงที่เลือก (ลูกค้าขอ 8 ต.ค. 2569 — เงินสุทธินับของที่ซื้อมาถือไว้เป็นเงินออก เลยติดลบทั้งที่ขายได้กำไร)
      (realized==null ? '' : '<div class="mr-summary-item mr-summary-realized" title="กำไรจากที่ขายแล้ว = ยอดขาย − ต้นทุนของชิ้นที่ขาย (ซื้อก่อน-ขายก่อน) · ไม่นับต้นทุนค้างของที่ยังไม่ขาย"><span class="mr-summary-label">กำไรจากที่ขายแล้ว</span>'+
        '<span class="mr-summary-value '+(realized>=0?'realized':'realized-neg')+'">'+(realized>=0?'+':'-')+fmtNum(Math.abs(realized))+' '+unit+'</span>'+
        '<span class="mr-summary-note">ไม่นับต้นทุนค้างที่ยังถืออยู่</span></div>')+
    '</div>';
  }

  function renderMerchantSummary(){
    // Summed per line (not per record) so a search that hides some lines of a multi-line
    // record leaves the tiles matching exactly the rows on screen.
    var buyBaht = 0, sellBaht = 0;
    historyScopedLines().forEach(function(t){
      var v = lineBahtValue(t.entry, t.line);
      if(t.type==='buy') buyBaht += v; else sellBaht += v;
    });
    // กำไรจากที่ขาย: ต้นทุนต้องดูประวัติทั้งหมดของไอเทม (ซื้อเมื่อวาน ขายวันนี้) แล้วนับเฉพาะการขายในช่วงที่เลือก
    var startTs = historyRangeStartTs(), realized = 0;
    realizedSales(historyScopedLines({ ignoreRange:true })).forEach(function(x){ if(startTs==null || x.ts>=startTs) realized += x.profit; });
    document.getElementById('mrSummary').innerHTML = summaryTilesHtml(buyBaht, sellBaht, 'บ', realized);
  }

  function mrEntrySummaryHtml(entry){
    var sv = serverRateById(entry.serverId);
    // ชื่อไอเทม = ข้อความที่ผู้ใช้พิมพ์เอง → กรองก่อนใส่ลงหน้าต่างยืนยัน (ใช้ innerHTML)
    var names = (entry.lines||[]).map(function(l){ return escapeHtml(l.name); }).join(', ');
    return escapeHtml(sv?sv.name:entry.serverId)+' · '+names+'<br>'+fmtEntryTotal(entry)+' · '+fmtDateTime(entry.ts);
  }

  // Edit-history notes are typed by the user (not computed), so they must be escaped
  // before going into innerHTML — unlike the old auto-generated diff, which was trusted.
  function escapeHtml(s){
    return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  var MR_EDIT_HISTORY_TOOLTIP_LIMIT = 5;

  function showMrEditedTooltip(el){
    var entryEl = el.closest('[data-entry-id]');
    var entry = entryEl ? App.merchantLog.filter(function(x){ return x.id===entryEl.dataset.entryId; })[0] : null;
    var history = (entry && entry.editHistory ? entry.editHistory.slice() : []).reverse();
    var tip = document.getElementById('mrEditedTooltip');
    if(!history.length){ tip.hidden = true; return; }

    var shown = history.slice(0, MR_EDIT_HISTORY_TOOLTIP_LIMIT);
    var rows = shown.map(function(h, idx){
      var sep = idx>0 ? 'border-top:1px dashed var(--border);margin-top:.35rem;padding-top:.35rem;' : '';
      return '<div style="'+sep+'">'+
        '<span class="ct-time" style="margin-bottom:.15rem">'+fmtDateTime(h.ts)+'</span>'+
        (h.diff ? '<div style="color:var(--text-dim);font-size:.7rem;line-height:1.4">'+h.diff+'</div>' : '')+
      '</div>';
    }).join('');
    if(history.length > shown.length){
      rows += '<div style="border-top:1px dashed var(--border);margin-top:.35rem;padding-top:.35rem;color:var(--text-dim);font-size:.68rem">และอีก '+(history.length-shown.length)+' ครั้งก่อนหน้า</div>';
    }
    tip.innerHTML = '<span class="ct-time">ประวัติการแก้ไข ('+history.length+' ครั้ง)</span>'+rows;

    var rect = el.getBoundingClientRect();
    tip.hidden = false;
    var left = Math.min(rect.left, window.innerWidth - tip.offsetWidth - 12);
    tip.style.left = Math.max(4, left)+'px';
    tip.style.top = (rect.bottom+6)+'px';
  }

  function hideMrEditedTooltip(){
    document.getElementById('mrEditedTooltip').hidden = true;
  }

  function showMrRateTooltip(el){
    var entryEl = el.closest('[data-entry-id]');
    var entry = entryEl ? App.merchantLog.filter(function(x){ return x.id===entryEl.dataset.entryId; })[0] : null;
    var tip = document.getElementById('mrRateTooltip');
    if(!entry || !(entry.exchangeRate>0)){ tip.hidden = true; return; }
    tip.innerHTML = '<span class="ct-time">เรทที่ใช้ตอนนั้น</span>'+
      '<div class="ct-row"><span class="ct-key">1 M</span><span class="ct-val">= '+fmtNum(entry.exchangeRate)+' บ</span></div>';
    var rect = el.getBoundingClientRect();
    tip.hidden = false;
    var left = Math.min(rect.left, window.innerWidth - tip.offsetWidth - 12);
    tip.style.left = Math.max(4, left)+'px';
    tip.style.top = (rect.bottom+6)+'px';
  }

  function hideMrRateTooltip(){
    document.getElementById('mrRateTooltip').hidden = true;
  }

  function setMerchantType(type){
    var changed = App.merchantType !== type;
    App.merchantType = type;
    document.querySelectorAll('.mr-type-btn').forEach(function(b){
      b.classList.toggle('active', b.dataset.type===type);
    });
    if(changed){
      // "จากคลัง" only applies to "ขาย" — switching away from it must drop the picked
      // batch, or a leftover selection would silently cap qty against warehouse stock on
      // a plain "ซื้อ" row where that never applies. fromStock itself stays true; it's
      // simply unused (sellFromStockAvailable is false) outside sell + item.
      [App.zenyRows, App.itemRows, App.otherRows].forEach(function(rows){
        (rows||[]).forEach(function(row){ if(row.stockGroupKey){ row.stockGroupKey = null; row.stockGroup = null; } });
      });
      // ราคา M ซื้อกับขายจำแยกกัน → สลับซื้อ/ขายแล้วช่องราคาเป็นราคาที่จำไว้ของฝั่งนั้น
      applyRememberedZenyPrice();
      renderItemRows();
    }
  }

  function renderAll(){
    if(!App.session || !App.session.id){ renderUser(); return; }
    renderUser(); renderStats(); renderRoster(); renderRateChips(); renderTickerServerChips();
    renderMerchantServers();
    renderMrExchangeRate();
    App.zenyRows = [newZenyRow()];
    App.itemRows = [newItemRow(null, null, null, 'baht')];
    App.otherRows = [newItemRow(null, null, null, 'baht')];
    setMerchantType('buy');
    applyRememberedZenyPrice();
    setMerchantCategory('zeny');
    renderMerchantHistory();
    renderMerchantSummary();
    renderMrChart();
    updateItemsRailBadge();
  }

  function toast(msg, ms){
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function(){ el.classList.remove('show'); }, ms || 2200);
  }

  // A short-lived pill anchored right above `el` — for warnings tied to one specific
  // field (e.g. "มีในคลังแค่ N ชิ้น" on the จำนวน input) where the general centered toast
  // would be too far from what the user is actually looking at.
  function showFieldTip(el, msg){
    var tip = document.getElementById('mrFieldTip');
    tip.textContent = msg;
    tip.hidden = false;
    tip.classList.remove('show');
    var rect = el.getBoundingClientRect();
    requestAnimationFrame(function(){
      var tipRect = tip.getBoundingClientRect();
      var left = rect.left + rect.width/2 - tipRect.width/2;
      left = Math.max(6, Math.min(left, window.innerWidth - tipRect.width - 6));
      tip.style.left = left+'px';
      tip.style.top = Math.max(6, rect.top - tipRect.height - 8)+'px';
      tip.classList.add('show');
    });
    clearTimeout(showFieldTip._t);
    showFieldTip._t = setTimeout(function(){
      tip.classList.remove('show');
      setTimeout(function(){ tip.hidden = true; }, 160);
    }, 1800);
  }

  // onCancel (ไม่บังคับ) = เรียกตอนกด "ยกเลิก" หรือกดพื้นหลังปิด
  // opts (ไม่บังคับ): ok / cancel = ชื่อปุ่มของกล่องนี้ (ไม่ส่ง = ยืนยัน/ยกเลิก) — กล่องปิดแล้วกลับเป็นค่าเริ่มต้นเอง ผู้เรียกไม่ต้องคืนค่า
  //   wait = ข้อความที่เด้งเองเบื้องหลัง (ไม่ได้มาจากการกดของผู้ใช้): มีกล่องเปิดอยู่ → รอคิวจนกล่องนั้นปิดก่อน ไม่แย่งที่
  // เรียกซ้อนตอนกล่องเดิมยังเปิดอยู่ = ปิดกล่องเดิมแบบ "ยกเลิก" (ถอดตัวฟังของกล่องเดิมออกก่อน) แล้วเปิดกล่องใหม่แทน
  // เดิมตัวฟังของกล่องแรกค้างอยู่ กดยืนยันครั้งเดียวรันทั้งสองกล่อง (เช่น ลบรายการที่ยังไม่ได้ยืนยัน / เติม-หักแต้มซ้ำ)
  // และป้ายปุ่มชั่วคราวของกล่องหนึ่ง (ดูแพ็กเกจ/เติมแต้ม/ปิด) ค้างไปโผล่ในกล่องอื่น
  var CONFIRM_OK_TEXT = 'ยืนยัน', CONFIRM_CANCEL_TEXT = 'ยกเลิก';
  var activeConfirm = null;  // { close, onCancel } ของกล่องที่เปิดอยู่
  var confirmQueue = [];     // ข้อความแบบ wait ที่รอกล่องปัจจุบันปิด
  function showConfirm(message, onConfirm, onCancel, opts){
    opts = opts || {};
    if(opts.wait && activeConfirm){ confirmQueue.push([message, onConfirm, onCancel, opts]); return; }
    // กล่องเดิมยังเปิดอยู่: ปิดก่อน (ถอดตัวฟัง) แล้วบอกเจ้าของกล่องเดิมว่าถูกยกเลิก (เช่น ลบรูปที่อัพค้างไว้)
    while(activeConfirm){
      var prev = activeConfirm;
      prev.close();
      if(prev.onCancel){ try{ prev.onCancel(); }catch(err){ console.error('confirm onCancel', err); } }
    }
    var overlay = document.getElementById('confirmOverlay');
    var okBtn = document.getElementById('confirmOkBtn');
    var cancelBtn = document.getElementById('confirmCancelBtn');
    var backdrop = overlay.querySelector('.confirm-backdrop');
    // ปุ่มที่โฟกัสอยู่ก่อนเปิดกล่อง — คืนโฟกัสให้ตอนกล่องปิด (ผู้ใช้คีย์บอร์ดไม่หลุดไปต้นหน้า)
    // กล่องที่มาแทนกล่องเดิม: กล่องเดิมคืนโฟกัสให้ตัวเดิมไปแล้วตอนปิดด้านบน จึงได้ตัวเดียวกันต่อ
    // ไม่คืนให้ช่องกรอก (input/select/textarea): หลายช่องมีงานตอนได้โฟกัส (เปิดรายการชื่อ/หน้าต่างเตือน OC/หน้าล็อกอินของผู้เยี่ยมชม)
    var returnFocus = document.activeElement;
    if(!returnFocus || returnFocus === document.body || overlay.contains(returnFocus) || /^(INPUT|SELECT|TEXTAREA)$/.test(returnFocus.tagName)) returnFocus = null;
    document.getElementById('confirmMessage').innerHTML = message;
    okBtn.textContent = opts.ok || CONFIRM_OK_TEXT;
    cancelBtn.textContent = opts.cancel || CONFIRM_CANCEL_TEXT;
    okBtn.disabled = false; // ปุ่มที่กล่องก่อนปิดไว้ (เช่น รอตรวจโค้ดส่วนลด) ต้องไม่ติดมากล่องนี้
    overlay.hidden = false;
    var me = { close: close, onCancel: onCancel };
    activeConfirm = me;
    function close(noFocus){
      if(activeConfirm !== me) return;
      activeConfirm = null;
      overlay.hidden = true;
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancelClick);
      backdrop.removeEventListener('click', onCancelClick);
      okBtn.textContent = CONFIRM_OK_TEXT;
      cancelBtn.textContent = CONFIRM_CANCEL_TEXT;
      okBtn.disabled = false;
      if(!noFocus && returnFocus && returnFocus.isConnected){ try{ returnFocus.focus({ preventScroll:true }); }catch(e){} }
      setTimeout(confirmShowNext, 0); // มีข้อความแบบ wait รออยู่ → เปิดต่อ (ถ้า callback ไม่ได้เปิดกล่องใหม่เอง)
    }
    function onOk(){ close(); onConfirm(); }
    function onCancelClick(){ close(); if(onCancel) onCancel(); }
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancelClick);
    // opts.keepOnBackdrop = คลิกนอกกล่องไม่ปิด (ต้องกดปุ่มเท่านั้น)
    if(!opts.keepOnBackdrop) backdrop.addEventListener('click', onCancelClick);
    // ย้ายโฟกัสเข้ากล่อง — ไม่งั้นโฟกัสค้างที่ปุ่มในหน้าที่กดเปิดกล่อง กด Enter/Space ซ้ำ = เปิดกล่องซ้อน/รันซ้ำ
    // ตั้งที่ "ยกเลิก" ไม่ใช่ "ยืนยัน": กด Enter พลาดต้องไม่ยืนยันการลบ/หักแต้ม
    // opts.focus:'ok' = กล่องที่ "ยกเลิก/ปิด" ทำให้ข้อมูลหาย (เช่น รหัสชั่วคราวที่ดูได้ครั้งเดียว) → โฟกัสปุ่มยืนยันแทน
    try{ (opts.focus === 'ok' ? okBtn : cancelBtn).focus({ preventScroll:true }); }catch(e){}
  }
  function confirmShowNext(){
    if(activeConfirm || !confirmQueue.length) return;
    var next = confirmQueue.shift();
    showConfirm(next[0], next[1], next[2], next[3]);
  }
  // ปิดกล่องยืนยันที่เปิดค้าง + ทิ้งคิว โดยไม่เรียก onConfirm/onCancel ของกล่องนั้น — ใช้ตอนออกจากระบบ
  function dismissConfirm(){
    confirmQueue.length = 0;
    if(activeConfirm) activeConfirm.close(true); // ไม่คืนโฟกัส — หน้ากำลังสลับเป็นผู้เยี่ยมชม
  }

  function showFarmRateRequiredPopup(){
    var overlay = document.getElementById('farmRateRequiredOverlay');
    overlay.hidden = false;
    var okBtn = document.getElementById('farmRateRequiredOkBtn');
    var backdrop = overlay.querySelector('.confirm-backdrop');
    function close(){
      overlay.hidden = true;
      okBtn.removeEventListener('click', close);
      backdrop.removeEventListener('click', close);
    }
    okBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);
  }

  function showMrRateRequiredPopup(){
    var overlay = document.getElementById('mrRateRequiredOverlay');
    overlay.hidden = false;
    var okBtn = document.getElementById('mrRateRequiredOkBtn');
    var backdrop = overlay.querySelector('.confirm-backdrop');
    function close(){
      overlay.hidden = true;
      okBtn.removeEventListener('click', close);
      backdrop.removeEventListener('click', close);
    }
    okBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);
  }

  // ป็อปอัป "วิธีใช้" แต่ละหน้า — เนื้อหาคนละชุดต่อหน้า {sub:true} = หัวข้อย่อยตัวหนา (สีเดียวกับรายละเอียด แค่หนาขึ้น)
  var HOWTO_CONTENT = {
    home: { title:'บัญชีนักลงทุน', lines:[
      {sub:true, text:'รายการซื้อ-ขาย'},
      '1. เลือกรายการที่จะทำ M ไอเทม อื่นๆ',
      '2. ซื้อ หรือ ขาย',
      '3. เลือกเซิร์ฟเวอร์ที่ทำรายการ (กรณีพ่อค้าแม่ค้าที่เปิดร้าน 2 เซิร์ฟเวอร์ขึ้นไป) รายการจะถูกจัดแบ่งไว้ตามเซิร์ฟเวอร์ที่เลือกไม่รวมกัน',
      '4. ใส่จำนวน M และราคา (แนบรูปไว้ดูรายการในประวัติได้) กดยืนยัน จะแสดงยอดพร้อมรูปในประวัติ',
      {sub:true, text:'คลังไอเทมและ Slot'},
      '1. สำหรับรายการซื้อไอเทม จะถูกส่งไปในคลังไอเทมเพื่อจัดหมวดหมู่',
      '2. + เพิ่ม Slot (ใส่ข้อมูลไอเทมที่มีออฟหรือการ์ดอื่นๆ ได้)',
      {sub:true, text:'ซื้อ–ขายด้วย Zeny'},
      '1. ขายหรือซื้อไอเทมเป็นแบบ "Zeny" ต้องใส่เรท M วันนั้น ระบบจะคำนวณยอดเป็น "บาท" ให้เลย',
      {sub:true, text:'ขายไอเทมจากคลัง'},
      '1. การ "ขายไอเทม" สามารถเลือกในรายการคลังไอเทมได้เลย เพื่อช่วยในการจัดการสต๊อกแบบเป็นระบบ',
      '2. ขายไอเทมที่ไม่มีของในคลังก็ได้ พิมพ์ชื่อไอเทมแล้วกดขายได้เลย จะถูกคำนวณและบันทึกไปไว้ในประวัติ',
      {sub:true, text:'ดูประวัติแบบละเอียด'},
      '1. ถ้าจะดูประวัติรายการแบบละเอียด กดปุ่มซ่อนตรงชื่อรายการ ตรงกรอบประวัติ'
    ]},
    items: { title:'คลังไอเทม', lines:[
      '1. จะแสดงรายชื่อไอเทมที่ทำรายการซื้อมาเท่านั้น',
      '2. ลากรายการสินค้าลงกล่องตามความต้องการ จัดหมวดหมู่',
      '3. เมื่อรายการนั้นถูกขายไป (เลือกจากคลัง) ระบบจะลบรายการในคลังออกอัตโนมัติ แล้วแสดงในประวัติหน้าซื้อ-ขาย'
    ]},
    farm: { title:'ยอดนักฟาร์ม', lines:[
      '1. ใส่ราคา M วันนั้น เพื่อคำนวณรายการที่เป็น Zeny เป็นบาทได้ถูกต้อง',
      '2. ใส่ Map ฟาร์ม',
      '3. ใส่รายการต้นทุน ได้ทั้งหน่วยบาท, Zeny รวมกันได้เลย (กด + เพิ่มรายการได้ถ้าใช้หลายอย่าง)',
      '4. ไอเทมหายาก เช่น การ์ด เอลู โอริ อื่นๆ ใส่ชื่อรายการไว้ก่อน พอขายได้ ไปกดแก้ไขที่ประวัติ ระบบจะคำนวณเพิ่มยอดให้',
      '5. ไอเทมหายาก กด + เพิ่มรายการได้ กรณีมีหลายชิ้น',
      '6. การใส่จำนวนกั้ม เอาที่ผู้เล่นสะดวก จะฟาร์ม 1 กั้มแล้วบันทึก หรือ 10 กั้มแล้วบันทึกทีเดียวก็ได้ ระบบจะเฉลี่ยยอดเงินต่อกั้มออกมา',
      '7. ถ้ายอดเงิน OC มาแล้ว ให้ใส่ยอดแล้วบันทึก',
      '8. ถ้ายอดเงิน "ยังไม่ได้ OC" ให้ใส่ยอดเงิน แล้วจึงกด OC 24% บันทึก'
    ]},
    timers: { title:'จับเวลาบอส', lines:[
      '1. เพิ่มเพื่อนเข้าปาร์ตี้ (หัวปาร์ตี้ต้องมีแพ็กเกจ "จับเวลาบอส" · สมาชิกที่จะกดเพิ่มต้องมีแพ็กเกจด้วย): เพื่อนมีแพ็กเกจ "จับเวลาบอส" เพิ่มฟรี (ถ้าแพ็กหมดอายุ ต้องต่ออายุ หรือจ่าย 50 แต้มเองเพื่ออยู่ต่อ) · ไม่มีแพ็กเกจใช้ 50 แต้ม อยู่ถาวร (ใช้ได้เมื่อหัวปาร์ตี้มีแพ็กเกจ) — ห้าม! กดออกปาร์ตี้',
      '2. เพิ่มบอสได้ไม่จำกัด เลือกที่ค้นหาบอส กดเพิ่มตัวที่ต้องการ',
      '3. เพิ่มบอสเองได้ กรณีมีบอสพิเศษ หรือบอสใหม่จากแพตช์ที่ยังไม่มีในระบบ',
      '4. ช่องใส่เวลาตาย ตามเวลาหลุมบอส เช่น 14.30 / 1430 แล้วกด MVP',
      '5. เมื่อฆ่าบอสตาย ติ๊กจุดตายใน Mini Map และกดเลือกไอเทมที่ได้รับ แล้วกด MVP ระบบจะ -3 วินาที และเริ่มจับเวลาบอสตัวนั้นใหม่',
      '6. ประวัติจะขึ้นบอสที่ฆ่าไป และไอเทมที่ได้รับ สามารถเลือกชื่อเพื่อนในปาร์ตี้ที่ได้ส่วนแบ่งในรอบนั้นได้',
      '7. เมื่อขายได้แล้ว ใส่จำนวนเงินที่ขาย ระบบจะหารให้พร้อมบอกยอดเงินที่ได้รับในประวัติของแต่ละคนในปาร์ตี้ที่ได้รับส่วนแบ่ง',
      '8. ระบบเสียงเตือนจะดังก่อนบอสเกิด 3 นาที (ปิดได้)',
      '9. กดเคลียร์เวลา เลิกจับเวลาบอสตัวนั้น',
      {sub:true, text:'เพิ่มเติม 1'},
      '1. กด MVP แล้วปุ่มจะล็อก 3 วินาที กันกดรัวซ้ำ',
      '2. บอสตัวเดียวกันที่กด MVP ห่างกันไม่เกิน 1 นาที นับเป็นการฆ่ารอบเดียว ประวัติไม่ขึ้นซ้ำ',
      '3. คนที่กด MVP คนแรกกดซ้ำได้ เวลาเกิดจะเริ่มนับใหม่ ส่วนคนอื่นในปาร์ตี้กดซ้ำ เวลาเกิดยังคงเป็นของคนแรก',
      '4. ลืมเลือกไอเทม ให้เลือกไอเทมแล้วกด MVP อีกครั้งภายใน 1 นาที ไอเทมจะเพิ่มเข้ารายการเดิม (ทุกคนในปาร์ตี้ที่กด MVP ได้ ทำได้เหมือนกัน)',
      {sub:true, text:'เพิ่มเติม 2'},
      {warn:true, text:'สำหรับแพ็กเกจฟรี เมื่อถูกเพิ่มเข้าปาร์ตี้ จะดูข้อมูลได้อย่างเดียว!'},
      {warn:true, text:'แพ็กเกจของหัวปาร์ตี้หมดอายุ ปาร์ตี้จะถูกล็อกทั้งปาร์ตี้ จนกว่าหัวปาร์ตี้จะต่ออายุ!'}
    ]}
  };
  var howtoReturnFocus = null;
  function openHowto(key){
    var d = HOWTO_CONTENT[key];
    if(!d) return;
    howtoReturnFocus = document.activeElement;
    document.getElementById('howtoTitle').textContent = 'วิธีใช้ · '+d.title;
    document.getElementById('howtoBody').innerHTML = d.lines.map(function(l){
      if(typeof l === 'object' && l && l.sub) return '<h4 class="howto-sub">'+escapeHtml(l.text)+'</h4>';
      if(typeof l === 'object' && l && l.warn) return '<div class="howto-warn">'+escapeHtml(l.text)+'</div>';
      var step = String(l).match(/^(\d+)\.\s*(.*)$/);
      return step ? '<div class="howto-step"><span class="howto-step-num">'+step[1]+'</span><span>'+escapeHtml(step[2])+'</span></div>' : '<div>'+escapeHtml(l)+'</div>';
    }).join('');
    document.getElementById('howtoOverlay').hidden = false;
    document.getElementById('howtoBody').scrollTop=0;
    document.getElementById('howtoCloseBtn').focus();
  }
  function closeHowto(){
    document.getElementById('howtoOverlay').hidden = true;
    if(howtoReturnFocus && howtoReturnFocus.isConnected) howtoReturnFocus.focus();
  }
  document.getElementById('howtoOverlay').addEventListener('keydown',function(e){
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); closeHowto(); }
    if(e.key==='Tab'){
      e.preventDefault();
      var close=document.getElementById('howtoCloseBtn'), body=document.getElementById('howtoBody');
      (document.activeElement===close ? body : close).focus();
    }
  });
  document.getElementById('howtoCloseBtn').addEventListener('click', closeHowto);
  document.querySelector('#howtoOverlay .confirm-backdrop').addEventListener('click', closeHowto);
  document.querySelectorAll('.dashboard-howto-label').forEach(function(el){
    el.setAttribute('role','button');
    el.setAttribute('tabindex','0');
    el.setAttribute('aria-haspopup','dialog');
    el.addEventListener('keydown',function(e){ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); openHowto(el.dataset.howto); } });
    el.addEventListener('click', function(){ openHowto(el.dataset.howto); });
  });

  function showFarmOcHint(){
    if(farmOcHintAcknowledged || store(App.keys.farmOcHint, false)) return;
    document.getElementById('farmOcHintDontShow').checked = false;
    document.getElementById('farmOcHintOverlay').hidden = false;
  }

  function updateClock(){
    var now = new Date();
    document.getElementById('clockTime').textContent = pad2(now.getHours())+':'+pad2(now.getMinutes())+':'+pad2(now.getSeconds());
    document.getElementById('clockDate').textContent = now.toLocaleDateString('th-TH', {weekday:'short', day:'numeric', month:'short'})+' '+farmBeShort(now);
  }

  // ---------- auth modal wiring: เปิดจากปุ่ม "เข้าสู่ระบบ/สมัครสมาชิก" ในมุม util-bar ตอนเป็นผู้เยี่ยมชม (guestBlock ด้านล่าง) ----------
  var isRegister = false;
  function setAuthMode(register){
    isRegister = register;
    document.getElementById('loginFields').hidden = isRegister;
    document.getElementById('registerFields').hidden = !isRegister;
    document.getElementById('authSubmit').textContent = isRegister ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ';
    document.getElementById('authToggle').textContent = isRegister ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก';
    document.getElementById('authSwitchText').firstChild.textContent = isRegister ? 'มีบัญชีแล้ว? ' : 'ยังไม่มีบัญชี? ';
    document.getElementById('authError').textContent = '';
    document.getElementById('authResendWrap').hidden = true;
    document.getElementById('authLinkNotice').hidden = true;
  }
  document.getElementById('authToggle').addEventListener('click', function(){ setAuthMode(!isRegister); });
  // ล้างช่องกรอกของฟอร์มล็อกอิน/สมัคร/ลืมรหัส/ตั้งรหัสใหม่/เปลี่ยนรหัส ทุกครั้งที่สลับบัญชี (เข้าแอป / กลับเป็นผู้เยี่ยมชม)
  // เดิมออกจากระบบแล้ว Username + รหัสผ่านของคนก่อนยังค้างในหน้าต่างล็อกอิน คนถัดไปกด "เข้าสู่ระบบ" เป็นคนนั้นได้เลย
  // (สมัครแบบยังไม่มีเซสชันใส่ Username ให้ในช่องล็อกอินเอง — ทางนั้นไม่เรียกตัวนี้ enterApp ล้างให้ทีหลัง)
  function clearAuthFields(){
    ['li-email','li-pass','rg-name','rg-username','rg-email','rg-pass','rg-pass2','rg-birth',
     'stPassOld','stPassNew','stPassNew2','forgotEmail','recoveryPass','recoveryPass2'].forEach(function(id){
      var el = document.getElementById(id);
      if(el) el.value = '';
    });
    var sv = document.getElementById('rg-server');
    if(sv) sv.value = '';
    clearTimeout(usernameCheckTimer); usernameCheckSeq++; // ผลตรวจ Username ที่ยังค้างอยู่ไม่ต้องโชว์แล้ว
    usernameOk = null;
    setUsernameHint('');
  }
  // ---------- Captcha (Cloudflare Turnstile) สำหรับล็อกอิน/สมัครสมาชิก ----------
  // ใช้คู่กับ "Bot and Abuse Protection" ของ Supabase Auth: เปิดแล้ว signInWithPassword/signUp ต้องแนบ captchaToken
  // ลำดับติดตั้ง: ใส่ Site Key ตรงนี้ + deploy ก่อน → แล้วค่อยเปิด Captcha ใน Supabase (ใส่ Secret Key)
  // (Supabase ยังไม่เปิด = ไม่สนใจ token ที่แนบมา จึงปล่อยเว็บขึ้นก่อนได้ปลอดภัย)
  // ว่าง = ปิดระบบ Captcha ฝั่งหน้าเว็บทั้งหมด (ไม่โหลดสคริปต์ ไม่แสดงกล่อง)
  // token ใช้ได้ครั้งเดียว/หมดอายุใน 5 นาที → หลังกดล็อกอิน/สมัครทุกครั้งต้องขอใหม่ (resetCaptcha)
  var TURNSTILE_SITE_KEY = '0x4AAAAAAFCEywRmevjl1Zhj'; // วิดเจ็ต "Gum100" ใน Cloudflare (hostname: gum100.com, localhost)
  // errored = กล่อง Captcha แจ้งล้มเหลว (เช่น Cloudflare สงสัยบอท/ส่วนเสริมบล็อก) → ปล่อยให้กดส่งได้ ให้ Supabase ตัดสิน
  // ไม่งั้นถ้าแอดมินปิด Captcha ใน Supabase เป็นทางแก้ฉุกเฉิน หน้าเว็บก็ยังไม่ยอมให้ล็อกอินอยู่ดี
  var captcha = { loading:null, widgetId:null, token:null, failed:false, errored:false };
  function ensureCaptcha(){
    if(!TURNSTILE_SITE_KEY) return;
    var box = document.getElementById('authCaptcha');
    box.hidden = false;
    if(captcha.widgetId !== null || captcha.loading) return;
    captcha.loading = new Promise(function(resolve, reject){
      if(window.turnstile) return resolve();
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = function(){ resolve(); };
      s.onerror = function(){ reject(new Error('turnstile load failed')); };
      document.head.appendChild(s);
    }).then(function(){
      captcha.widgetId = window.turnstile.render('#authCaptcha', {
        sitekey: TURNSTILE_SITE_KEY, theme: 'dark', size: 'flexible', language: 'th',
        callback: function(t){ captcha.token = t; captcha.errored = false; clearCaptchaNotices(); },
        'expired-callback': function(){ captcha.token = null; },
        'error-callback': function(code){
          captcha.token = null; captcha.errored = true;
          Track.error('load', 'turnstile error ' + code);
        }
      });
    }).catch(function(err){
      captcha.failed = true; captcha.loading = null;
      console.warn('captcha', err);
      Track.error('load', 'turnstile: ' + (err && err.message || err));
    });
  }
  // ข้อความที่เกี่ยวกับ Captcha เท่านั้น — ได้ token แล้วค่อยลบ (ข้อความอื่น เช่น ยังไม่ได้ยืนยันอีเมล / รหัสผิด / สมัครสำเร็จ
  // ต้องค้างไว้ให้อ่าน: เดิมลบ authError ทั้งหมดทุกครั้งที่ Captcha ตรวจผ่านใหม่หลัง resetCaptcha เลยหายเร็วเกิน)
  var CAPTCHA_WAIT_MSG = 'รอระบบยืนยันว่าไม่ใช่บอทสักครู่ (กล่องด้านบนปุ่ม) แล้วกดอีกครั้ง';
  var CAPTCHA_FAIL_MSG = 'ยืนยันว่าไม่ใช่บอทไม่สำเร็จ — รอกล่องยืนยันด้านบนปุ่มขึ้นเครื่องหมายถูก แล้วกดอีกครั้ง (ถ้าไม่ขึ้นลองรีเฟรชหน้า)';
  function clearCaptchaNotices(){
    ['authError', 'forgotError'].forEach(function(id){
      var el = document.getElementById(id);
      if(el && (el.textContent === CAPTCHA_WAIT_MSG || el.textContent === CAPTCHA_FAIL_MSG)) el.textContent = '';
    });
  }
  // st = สถานะกล่อง Captcha ที่ใช้ (ไม่ใส่ = กล่องในหน้าต่างล็อกอิน/สมัคร · forgotCaptcha = กล่องในหน้าต่างลืมรหัสผ่าน)
  function resetCaptcha(st){
    st = st || captcha;
    st.token = null;
    if(st.widgetId !== null && window.turnstile){ try{ window.turnstile.reset(st.widgetId); }catch(e){} }
  }
  // ก่อนกดส่ง: เปิด Captcha อยู่แต่ยังไม่ได้ token → บอกให้รอ (โหลดสคริปต์ไม่ขึ้นเลย = ปล่อยผ่าน ให้ Supabase ตัดสิน)
  function captchaNotReady(errEl, st){
    st = st || captcha;
    if(!TURNSTILE_SITE_KEY || st.failed || st.errored || st.token) return false;
    errEl.textContent = CAPTCHA_WAIT_MSG;
    return true;
  }
  function captchaOptions(st){ st = st || captcha; return st.token ? { captchaToken: st.token } : {}; }
  // หน้าต่างลืมรหัสผ่านมีกล่อง Captcha ของตัวเอง (#forgotCaptcha) — หน้าต่างนี้ซ้อนทับหน้าต่างล็อกอิน
  // กล่องเดิม (#authCaptcha) เลยอยู่ใต้ฉากหลัง กดไม่ได้ ส่งลิงก์รีเซ็ตไม่ได้ (ย้ายกล่องเดิมไม่ได้ — ย้าย iframe แล้ววิดเจ็ตโหลดใหม่พัง)
  var forgotCaptcha = { widgetId:null, token:null, failed:false, errored:false, rendering:false };
  function ensureForgotCaptcha(){
    if(!TURNSTILE_SITE_KEY) return;
    ensureCaptcha(); // โหลดสคริปต์ Turnstile (ถ้ายังไม่ได้โหลด/โหลดไม่ขึ้นรอบก่อน ลองใหม่)
    document.getElementById('forgotCaptcha').hidden = false;
    if(forgotCaptcha.widgetId !== null || forgotCaptcha.rendering) return;
    if(!captcha.loading){ forgotCaptcha.failed = true; return; } // โหลดสคริปต์ไม่ได้ = ปล่อยผ่าน ให้ Supabase ตัดสิน (เหมือนกล่องเดิม)
    forgotCaptcha.rendering = true;
    captcha.loading.then(function(){
      forgotCaptcha.rendering = false;
      if(forgotCaptcha.widgetId !== null) return;
      if(!window.turnstile){ forgotCaptcha.failed = true; return; }
      try{
        forgotCaptcha.widgetId = window.turnstile.render('#forgotCaptcha', {
          sitekey: TURNSTILE_SITE_KEY, theme: 'dark', size: 'flexible', language: 'th',
          callback: function(t){ forgotCaptcha.token = t; forgotCaptcha.errored = false; clearCaptchaNotices(); },
          'expired-callback': function(){ forgotCaptcha.token = null; },
          'error-callback': function(code){
            forgotCaptcha.token = null; forgotCaptcha.errored = true;
            Track.error('load', 'turnstile (forgot) error ' + code);
          }
        });
        forgotCaptcha.failed = false;
      }catch(err){
        forgotCaptcha.failed = true;
        console.warn('captcha (forgot)', err);
      }
    });
  }

  function openAuthModal(register){
    setAuthMode(register);
    document.getElementById('authModal').hidden = false;
    ensureCaptcha();
  }
  document.getElementById('authModalClose').addEventListener('click', function(){ document.getElementById('authModal').hidden = true; });
  document.getElementById('authModalBackdrop').addEventListener('click', function(){ document.getElementById('authModal').hidden = true; });

  function mapAuthError(msg){
    if(/invalid login credentials/i.test(msg)) return 'อีเมล/Username หรือรหัสผ่านไม่ถูกต้อง';
    if(/already registered/i.test(msg)) return 'อีเมลนี้สมัครไว้แล้ว';
    if(/at least 6 characters/i.test(msg)) return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
    if(/invalid email|unable to validate email/i.test(msg)) return 'รูปแบบอีเมลไม่ถูกต้อง';
    if(/database error saving new user/i.test(msg)) return 'สมัครไม่สำเร็จ — Username นี้อาจเพิ่งมีคนใช้ ลองเปลี่ยนแล้วสมัครใหม่';
    if(/email not confirmed/i.test(msg)) return 'บัญชีนี้ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ยืนยันในอีเมลก่อนเข้าสู่ระบบ';
    if(/security purposes|rate limit|only request this/i.test(msg)) return 'ส่งคำขอถี่เกินไป กรุณารออีกสักครู่แล้วลองใหม่';
    if(/captcha/i.test(msg)) return CAPTCHA_FAIL_MSG;
    // ข้อความอังกฤษที่เหลือที่เจอจริง: ตั้งรหัสใหม่ซ้ำรหัสเดิม / ส่งอีเมลไม่สำเร็จ (SMTP) / อีเมลรูปแบบที่ Supabase ไม่รับ
    if(/different from the old password/i.test(msg)) return 'รหัสผ่านใหม่ต้องต่างจากรหัสเดิม';
    if(/error sending .*mail/i.test(msg)) return 'ส่งอีเมลไม่สำเร็จในตอนนี้ กรุณาลองใหม่ภายหลัง';
    if(/email address .* is invalid/i.test(msg)) return 'รูปแบบอีเมลไม่ถูกต้อง';
    return msg;
  }
  // ผลสมัครสมาชิกตอนเปิด "Confirm email": อีเมลซ้ำ Supabase ไม่ตอบ error (กันคนสุ่มเช็คอีเมล) ต้องดูจาก user ที่ตอบกลับเอง
  //  'exists' = อีเมลนี้มีบัญชีที่ยืนยันแล้ว → ได้ user ปลอม (identities ว่าง) และไม่มีอีเมลส่งไป
  //  'resent' = อีเมลนี้มีบัญชีที่ยังไม่ยืนยัน → Supabase ส่งลิงก์ยืนยันให้บัญชีเดิมอีกรอบ แต่ไม่แก้ Username/รหัสผ่านตามที่เพิ่งกรอก
  //             ดูจาก created_at (ตอนสมัครครั้งแรก) ห่างจาก confirmation_sent_at (เพิ่งส่ง) — ส่งซ้ำได้ทุก 60 วิ บัญชีใหม่ห่างกันไม่ถึงวินาที
  //  'new'    = บัญชีใหม่จริง (อ่านค่าไม่ได้ก็ถือเป็นแบบนี้ = ข้อความสมัครสำเร็จตามเดิม)
  function signUpOutcome(user){
    if(!user) return 'new';
    if(Array.isArray(user.identities) && user.identities.length === 0) return 'exists';
    var created = Date.parse(user.created_at), sent = Date.parse(user.confirmation_sent_at);
    if(created && sent && sent - created > 30000) return 'resent';
    return 'new';
  }

  // ---------- Username: a-z 0-9 _ . ยาว 3-20 ตัว เช็คว่าว่างไหมทันทีที่พิมพ์ (ผ่าน RPC username_available) ----------
  var USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
  var usernameCheckTimer = null, usernameCheckSeq = 0, usernameOk = null; // usernameOk: true=ว่าง, false=ซ้ำ/ผิดรูปแบบ, null=ยังไม่รู้
  function setUsernameHint(text, cls){
    var h = document.getElementById('rg-username-hint');
    h.textContent = text; h.className = 'field-hint'+(cls ? ' '+cls : '');
    h.hidden = !text; // ไม่มีข้อความตั้งต้นแล้ว — กล่องนี้ใช้โชว์ผลตรวจ Username ตอนพิมพ์เท่านั้น ว่างก็ซ่อน
  }
  function checkUsername(u){
    var seq = ++usernameCheckSeq;
    if(!u){ usernameOk = null; setUsernameHint(''); return Promise.resolve(null); }
    if(!USERNAME_RE.test(u)){ usernameOk = false; setUsernameHint('ใช้ได้เฉพาะ a-z 0-9 _ . ยาว 3-20 ตัว', 'bad'); return Promise.resolve(false); }
    setUsernameHint('กำลังตรวจสอบ...');
    return supa.rpc('username_available', { u:u }).then(function(res){
      if(seq !== usernameCheckSeq) return null; // มีการพิมพ์ต่อแล้ว ผลอันนี้เก่า
      if(res.error){ console.error('username_available', res.error); usernameOk = null; setUsernameHint('ตรวจสอบไม่ได้ ลองใหม่อีกครั้ง', 'bad'); return null; }
      usernameOk = !!res.data;
      setUsernameHint(usernameOk ? '✓ ใช้ Username นี้ได้' : 'Username นี้มีคนใช้แล้ว', usernameOk ? 'ok' : 'bad');
      return usernameOk;
    });
  }
  document.getElementById('rg-username').addEventListener('input', function(){
    var inp = document.getElementById('rg-username');
    var u = inp.value.toLowerCase().replace(/\s+/g, '');
    if(u !== inp.value) inp.value = u;
    usernameOk = null;
    clearTimeout(usernameCheckTimer);
    usernameCheckTimer = setTimeout(function(){ checkUsername(u); }, 350);
  });
  function birthDateError(v){
    if(!v) return 'กรอกวันเดือนปีเกิด';
    var d = new Date(v+'T00:00:00');
    if(isNaN(d.getTime())) return 'วันเกิดไม่ถูกต้อง';
    if(d.getTime() > Date.now() || d.getFullYear() < 1900) return 'วันเกิดไม่ถูกต้อง';
    return '';
  }

  var authBusy = false;
  document.getElementById('authSubmit').addEventListener('click', function(){
    if(authBusy) return;
    var errEl = document.getElementById('authError');
    errEl.textContent = '';
    if(isRegister){
      var name = document.getElementById('rg-name').value.trim();
      var username = document.getElementById('rg-username').value.trim().toLowerCase();
      var email = document.getElementById('rg-email').value.trim().toLowerCase();
      var pass = document.getElementById('rg-pass').value;
      var pass2 = document.getElementById('rg-pass2').value;
      var birth = document.getElementById('rg-birth').value;
      var server = document.getElementById('rg-server').value;
      if(!server){ errEl.textContent = 'เลือกเซิร์ฟเวอร์ที่เล่นก่อน'; return; }
      if(!name || !username || !email || !pass || !pass2 || !birth){ errEl.textContent = 'กรอกข้อมูลให้ครบทุกช่อง'; return; }
      if(!USERNAME_RE.test(username)){ errEl.textContent = 'Username ใช้ได้เฉพาะ a-z 0-9 _ . ยาว 3-20 ตัว'; return; }
      if(/[<>]/.test(name)){ errEl.textContent = 'ชื่อที่ใช้แสดงห้ามมีเครื่องหมาย < หรือ >'; return; }
      if(pass.length < 6){ errEl.textContent = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'; return; }
      if(pass !== pass2){ errEl.textContent = 'รหัสผ่านทั้งสองช่องไม่ตรงกัน'; return; }
      var bErr = birthDateError(birth);
      if(bErr){ errEl.textContent = bErr; return; }
      if(captchaNotReady(errEl)) return;
      authBusy = true;
      clearTimeout(usernameCheckTimer);
      checkUsername(username).then(function(ok){
        if(ok === false){ authBusy = false; errEl.textContent = 'Username นี้มีคนใช้แล้ว'; return; }
        if(ok === null){ authBusy = false; errEl.textContent = 'ตรวจสอบ Username ไม่ได้ ลองใหม่อีกครั้ง'; return; }
        // username/วันเกิด ส่งเป็น metadata → trigger handle_new_user คัดลอกลง profiles ให้
        // emailRedirectTo: ลิงก์ยืนยันในอีเมลพากลับมาที่หน้าแอปโดยตรง (เปิด Confirm email ใน Supabase แล้ว)
        var signUpOptions = Object.assign({ emailRedirectTo: AUTH_REDIRECT_URL, data:{ display_name:name, username:username, birth_date:birth, servers:[server] } }, captchaOptions());
        return supa.auth.signUp({ email:email, password:pass, options:signUpOptions }).then(function(res){
          authBusy = false;
          resetCaptcha();
          if(res.error){ errEl.textContent = mapAuthError(res.error.message); return; }
          var outcome = signUpOutcome(res.data && res.data.user);
          if(outcome === 'exists'){ errEl.textContent = 'อีเมลนี้สมัครไว้แล้ว'; return; }
          if(outcome === 'resent' && !res.data.session){
            // บัญชีเดิมใช้ Username/รหัสผ่านชุดแรก → ใส่อีเมลให้ในช่องล็อกอินแทน Username ที่เพิ่งพิมพ์ (อาจไม่ตรงกับบัญชีเดิม)
            document.getElementById('authToggle').click();
            document.getElementById('li-email').value = email;
            document.getElementById('authError').textContent = 'อีเมลนี้เคยสมัครไว้แล้วแต่ยังไม่ได้ยืนยัน ส่งลิงก์ยืนยันไปที่ '+email+' ให้อีกครั้งแล้ว — กดลิงก์ในอีเมล แล้วเข้าสู่ระบบด้วยรหัสผ่านที่ตั้งตอนสมัครครั้งแรก (จำไม่ได้ กด "ลืมรหัสผ่าน?")';
            return;
          }
          Track.push('signup');
          Track.flush();
          // โปรเจกต์เปิด "ยืนยันอีเมล" ไว้: สมัครแล้วยังไม่มีเซสชันจนกว่าจะกดลิงก์ในอีเมล → พาไปหน้าล็อกอินพร้อมบอกให้ไปยืนยัน
          if(!res.data.session){
            document.getElementById('authToggle').click();
            document.getElementById('li-email').value = username;
            document.getElementById('authError').textContent = 'สมัครสำเร็จ! กรุณากดลิงก์ยืนยันในอีเมล '+email+' แล้วกลับมาเข้าสู่ระบบ';
            return;
          }
          enterApp(res.data.user);
        });
      });
    } else {
      var ident = document.getElementById('li-email').value.trim().toLowerCase();
      var lpass = document.getElementById('li-pass').value;
      if(!ident || !lpass){ errEl.textContent = 'กรอกข้อมูลให้ครบทุกช่อง'; return; }
      if(captchaNotReady(errEl)) return;
      authBusy = true;
      // ถามอีเมลจากเซิร์ฟเวอร์ด้วย username/อีเมล + รหัสผ่าน (email_for_login) — ได้อีเมลกลับมาเฉพาะตอนรหัสถูก
      // ผิดได้ข้อความกลางๆ ไม่บอกว่า username มีจริงไหม · ใส่ผิดซ้ำโดนล็อกชั่วคราว (นับที่เซิร์ฟเวอร์)
      // แล้วค่อยล็อกอินกับ Supabase Auth ด้วยอีเมลนั้นตามปกติ (Auth ตรวจรหัสซ้ำอีกชั้น)
      // (ของเดิม email_for_username คืนอีเมลให้ใครก็ได้แค่รู้ username — ปิดไปแล้วใน 20260924000700_secure_login.sql)
      var emailReady = supa.rpc('email_for_login', { p_ident: ident, p_password: lpass }).then(function(r){
        if(r.error){
          // ยังไม่ได้รัน SQL ติดตั้ง email_for_login → ใช้วิธีเดิมไปก่อน กันล็อกอินด้วย username พังระหว่างอัปเดต
          if(/email_for_login|PGRST202|Could not find the function/i.test((r.error.message||'')+' '+(r.error.code||''))){
            if(ident.indexOf('@') !== -1) return ident;
            return supa.rpc('email_for_username', { u:ident }).then(function(old){
              if(old.error || !old.data) throw new Error('อีเมล/Username หรือรหัสผ่านไม่ถูกต้อง');
              return old.data;
            });
          }
          throw new Error(r.error.message);
        }
        var d = r.data || {};
        if(d.ok && d.email) return d.email;
        if(d.error === 'locked'){
          var mins = Math.max(1, Math.ceil((Number(d.wait_seconds) || 60) / 60));
          throw new Error('ใส่รหัสผิดหลายครั้ง กรุณารอ '+mins+' นาทีแล้วลองใหม่');
        }
        throw new Error('อีเมล/Username หรือรหัสผ่านไม่ถูกต้อง');
      });
      var loginEmail = null;
      hideResendConfirm();
      emailReady.then(function(lemail){
        loginEmail = lemail;
        return supa.auth.signInWithPassword({ email:lemail, password:lpass, options:captchaOptions() });
      }).then(function(res){
        authBusy = false;
        resetCaptcha();
        if(res.error){
          errEl.textContent = mapAuthError(res.error.message);
          // รหัสถูกแต่ยังไม่ได้ยืนยันอีเมล → ให้ขอส่งอีเมลยืนยันใหม่ได้ (อีเมลนี้ได้มาหลังตรวจรหัสผ่านแล้ว)
          if(/email not confirmed/i.test(res.error.message) && loginEmail) showResendConfirm(loginEmail);
          return;
        }
        // เตะเซสชันอื่นของบัญชีนี้ทิ้ง กันเอารหัสเดียวไปใช้พร้อมกันหลายเครื่อง
        supa.auth.signOut({ scope: 'others' }).then(function(r){ if(r.error) console.error('signOut others', r.error); });
        enterApp(res.data.user);
      }).catch(function(err){
        authBusy = false;
        errEl.textContent = mapAuthError(err.message || String(err));
      });
    }
  });

  var manualSignOut = false;
  // ออกจากระบบเอง: บอกแท็บอื่นของเครื่องนี้ด้วย (localStorage ใช้ร่วมกันทุกแท็บ) — แท็บอื่นได้ SIGNED_OUT ตามมา
  // ต้องไม่ขึ้น "บัญชีนี้เพิ่งถูกใช้ล็อกอินจากที่อื่น" (ดูตัวจับ SIGNED_OUT ด้านล่าง — ถือว่าตั้งใจออกเองภายใน 30 วิ)
  var MANUAL_LOGOUT_KEY = 'gum100_manual_logout';
  function markManualSignOut(){
    manualSignOut = true;
    try{ localStorage.setItem(MANUAL_LOGOUT_KEY, String(Date.now())); }catch(e){}
  }
  document.getElementById('logoutBtn').addEventListener('click', function(){
    markManualSignOut();
    supa.auth.signOut();
  });

  // ---------- ลืมรหัสผ่าน: ส่งลิงก์ตั้งรหัสผ่านใหม่ทางอีเมล (SMTP ผ่าน Resend ในชื่อ no-reply@gum100.com) ----------
  // กดลิงก์ในอีเมล → กลับมาที่ app.html → PASSWORD_RECOVERY → หน้าต่าง "ตั้งรหัสผ่านใหม่" ด้านล่าง
  // ข้อความหลังส่งเหมือนกันทุกกรณี ไม่บอกว่ามีอีเมลนี้ในระบบไหม (กันคนสุ่มเช็คอีเมลสมาชิก)
  // จำอีเมลไม่ได้ → ติดต่อแอดมิน (ยืนยันตัวตนด้วย username + วันเกิด แล้วตั้งรหัสชั่วคราวให้จากหน้าแอดมิน)
  var AUTH_REDIRECT_URL = location.origin + '/app.html'; // ต้องอยู่ใน Redirect URLs ของ Supabase Auth
  // ---------- ส่งอีเมลยืนยันอีกครั้ง (ล็อกอินแล้วเจอว่ายังไม่ได้ยืนยันอีเมล) ----------
  var resendConfirmEmail = null, resendBusy = false;
  function showResendConfirm(email){
    resendConfirmEmail = email;
    document.getElementById('authResendBtn').disabled = false;
    document.getElementById('authResendWrap').hidden = false;
  }
  function hideResendConfirm(){
    resendConfirmEmail = null;
    document.getElementById('authResendWrap').hidden = true;
  }
  document.getElementById('authResendBtn').addEventListener('click', function(){
    if(resendBusy || !resendConfirmEmail) return;
    var errEl = document.getElementById('authError'), btn = this;
    if(captchaNotReady(errEl)) return;
    resendBusy = true; btn.disabled = true;
    supa.auth.resend({ type:'signup', email:resendConfirmEmail, options:Object.assign({ emailRedirectTo: AUTH_REDIRECT_URL }, captchaOptions()) }).then(function(res){
      resendBusy = false;
      resetCaptcha();
      if(res.error){ btn.disabled = false; errEl.textContent = mapAuthError(res.error.message); return; }
      // ส่งฉบับใหม่แล้ว ลิงก์ในฉบับก่อนหน้าใช้ไม่ได้ทันที (Supabase เก็บรหัสยืนยันไว้แค่ตัวล่าสุด)
      errEl.textContent = 'ส่งอีเมลยืนยันไปที่ '+resendConfirmEmail+' แล้ว กดลิงก์ในอีเมลฉบับใหม่นี้ (ฉบับก่อนหน้าใช้ไม่ได้แล้ว) ไม่เจอให้ดูในโฟลเดอร์ Spam';
      document.getElementById('authResendWrap').hidden = true;
    });
  });
  document.getElementById('forgotPasswordLink').addEventListener('click', function(){
    var typed = document.getElementById('li-email').value.trim();
    document.getElementById('forgotEmail').value = typed.indexOf('@') !== -1 ? typed : '';
    document.getElementById('forgotError').textContent = '';
    document.getElementById('forgotSent').hidden = true;
    document.getElementById('forgotPasswordOverlay').hidden = false;
    ensureForgotCaptcha();
  });
  document.addEventListener('click', function(e){
    if(e.target.closest('[data-forgot-close]')) document.getElementById('forgotPasswordOverlay').hidden = true;
  });
  var forgotBusy = false;
  document.getElementById('forgotSendBtn').addEventListener('click', function(){
    if(forgotBusy) return;
    var errEl = document.getElementById('forgotError'), sentEl = document.getElementById('forgotSent'), btn = this;
    var email = document.getElementById('forgotEmail').value.trim().toLowerCase();
    errEl.textContent = ''; sentEl.hidden = true;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ errEl.textContent = 'กรอกอีเมลที่ใช้สมัครให้ถูกต้อง'; return; }
    if(captchaNotReady(errEl, forgotCaptcha)) return;
    forgotBusy = true; btn.disabled = true;
    supa.auth.resetPasswordForEmail(email, Object.assign({ redirectTo: AUTH_REDIRECT_URL }, captchaOptions(forgotCaptcha))).then(function(res){
      forgotBusy = false; btn.disabled = false;
      resetCaptcha(forgotCaptcha);
      if(res.error){ errEl.textContent = mapAuthError(res.error.message); return; }
      // ข้อความคงที่ (ไม่มีข้อมูลจากผู้ใช้) — ไม่บอกตรงๆ ว่าอีเมลนี้มีบัญชีไหม
      // ข้อ 3 ครอบคลุมกรณีอีเมลไม่มีบัญชีโดยไม่ยืนยันตรงๆ · ขอลิงก์ซ้ำ = ฉบับก่อนหน้าใช้ไม่ได้ จึงย้ำ "ฉบับล่าสุด"
      sentEl.innerHTML = '<b>ส่งแล้ว เช็คอีเมลได้เลย</b><ul>'
        + '<li>กดปุ่ม "ตั้งรหัสผ่านใหม่" ในอีเมลฉบับล่าสุดจาก Gum100 ภายใน 1 ชั่วโมง</li>'
        + '<li>ไม่เจอในกล่องหลัก ให้ดูในโฟลเดอร์ Spam</li>'
        + '<li>ไม่มีอีเมลมาเลย อีเมลนี้อาจไม่ได้ใช้สมัคร ลองอีเมลอื่น</li></ul>';
      sentEl.hidden = false;
    });
  });

  // ---------- ตั้งรหัสผ่านใหม่หลังกดลิงก์รีเซ็ต: ไม่ต้องรู้รหัสเดิม ----------
  document.getElementById('recoverySaveBtn').addEventListener('click', function(){
    var errEl = document.getElementById('recoveryError');
    var p1 = document.getElementById('recoveryPass').value, p2 = document.getElementById('recoveryPass2').value;
    if(!p1 || !p2){ errEl.textContent = 'กรอกรหัสผ่านให้ครบทั้งสองช่อง'; return; }
    if(p1.length < 6){ errEl.textContent = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'; return; }
    if(p1 !== p2){ errEl.textContent = 'รหัสผ่านทั้งสองช่องไม่ตรงกัน'; return; }
    errEl.textContent = '';
    supa.auth.updateUser({ password: p1 }).then(function(res){
      if(res.error){ errEl.textContent = mapAuthError(res.error.message); return; }
      document.getElementById('recoveryPasswordOverlay').hidden = true;
      supa.auth.signOut({ scope: 'others' }).then(function(r){ if(r.error) console.error('signOut others', r.error); });
      toast('ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว');
    });
  });
  document.getElementById('recoveryCancelBtn').addEventListener('click', function(){
    document.getElementById('recoveryPasswordOverlay').hidden = true;
    markManualSignOut();
    supa.auth.signOut();
  });

  // จับเหตุการณ์ถูกเตะออกจากเซสชันอื่น (เช่น มีคนเอารหัสเดียวกันไปล็อกอินที่เครื่องอื่น)
  // แยกจากการกด "ออกจากระบบ" เอง ด้วย manualSignOut flag เพื่อไม่ให้ toast ซ้อนกัน
  // PASSWORD_RECOVERY: กดลิงก์รีเซ็ตรหัสผ่านมา เด้ง popup ตั้งรหัสใหม่ก่อนเข้าแอพ
  supa.auth.onAuthStateChange(function(event){
    if(event === 'PASSWORD_RECOVERY'){
      document.getElementById('recoveryError').textContent = '';
      document.getElementById('recoveryPass').value = '';
      document.getElementById('recoveryPass2').value = '';
      document.getElementById('recoveryPasswordOverlay').hidden = false;
      return;
    }
    if(event !== 'SIGNED_OUT') return;
    // ออกเองจากแท็บนี้ หรือจากแท็บอื่นของเครื่องนี้ไม่เกิน 30 วิที่แล้ว (signOut รอคำขอ /logout ก่อนแจ้ง — เน็ตช้าอาจเกิน 10 วิ)
    // ถูกเตะจริงมาทางต่ออายุเซสชันไม่ผ่าน ไม่ได้มาหลังกดออกเอง เลยไม่ถูกกลบ
    var lastManual = 0;
    try{ lastManual = Number(localStorage.getItem(MANUAL_LOGOUT_KEY)) || 0; }catch(e){}
    var wasManual = manualSignOut || (Date.now() - lastManual < 30000);
    manualSignOut = false;
    if(!App.session) return;
    App.session = null;
    App.profile = null;
    document.getElementById('authModal').hidden = true;
    try{ enterGuestPreview(); }catch(e){ console.error('enterGuestPreview', e); } // พังตรงนี้ก็ต้องโหลดหน้าใหม่ต่อ
    // แล้วโหลดหน้าใหม่ทั้งหน้า (Supabase ลบเซสชันในเครื่องไปแล้วก่อนแจ้ง SIGNED_OUT → เปิดใหม่เป็นผู้เยี่ยมชมหน้าเดิม)
    // เดิมสลับเป็นผู้เยี่ยมชมในหน้าเดิมอย่างเดียว: คลัง/ฟาร์ม/สถิติบอส/ปาร์ตี้/ฟอร์มกรอก/แถบวันหมดอายุของบัญชีเดิมยังค้างโชว์
    // และหน้าต่างที่เปิดค้างตอนถูกเตะ (ยืนยัน/เติมแต้ม/ประวัติล่าบอส ฯลฯ) ปิดไม่ได้ เพราะผู้เยี่ยมชมกดอะไรก็เด้งหน้าล็อกอิน
    // ข้อความ "ถูกเตะ" ส่งข้ามการโหลดใหม่ด้วย sessionStorage แล้วโชว์ตอนบูต (ท้ายไฟล์)
    if(!wasManual){ try{ sessionStorage.setItem('gum100_kicked', '1'); }catch(e){} }
    try{
      // URL ยังมี token จากลิงก์ในอีเมล (ถ้ามี) → ล้างก่อนโหลดใหม่ ไม่งั้นเปิดมาแล้วล็อกอินกลับด้วย token เดิม
      if(/access_token|refresh_token|type=recovery|type=signup/.test(location.hash)) history.replaceState(history.state, '', location.pathname + location.search);
    }catch(e){}
    location.reload();
  });

  // ---------- โหมดผู้เยี่ยมชม: ยังไม่ได้ล็อกอิน แต่เห็นหน้าตาแอพเหมือนจริงได้ (ข้อมูลว่างเปล่าตามจริง
  // เพราะไม่มีสิทธิดึงข้อมูลของใคร) กดเมนูดูหน้าอื่นได้ แต่ทุกอย่างที่ไม่อยู่ใน GUEST_VIEW_ALLOW โดนกันด้วย guestBlock แล้วเด้ง popup login ----------
  function enterGuestPreview(){
    clearAuthFields(); // Username/รหัสผ่านของบัญชีก่อนหน้าต้องไม่ค้างในหน้าต่างล็อกอิน
    App.session = null;
    App.profile = null;
    App.isGuest = true;
    // เคลียร์ข้อมูลที่โหลดมาจาก Supabase ตอนล็อกอินจริงรอบก่อน (ถ้ามี) กันไม่ให้เหลือค้างโชว์
    // ผิดๆ ตอนกลับมาเป็นผู้เยี่ยมชม — ต้องว่างเปล่าจริงเหมือนบัญชีใหม่เอี่ยม
    App.db = []; App.active = {}; App.markers = {}; App.kills = []; App.partyRoster = []; App.partyStints = {}; App.partyStintsHost = null; App.departedSharerNames = {};
    App.viewingHostId = null; App.viewingHostName = null; App.partySeat = null; App.partyStatus = null; App.hostHasTimers = null;
    // ปิดหน้าต่างของบัญชีที่เพิ่งออก (ประวัติล่าบอส/เพิ่มเพื่อน/เติมแต้ม/เลือกเซิร์ฟ/หมดอายุ/กล่องยืนยัน) — ผู้เยี่ยมชมกดปิดไม่ได้
    // (กดอะไรก็เด้งหน้าล็อกอิน) และห้ามค้างข้อมูลของบัญชีเดิมไว้ · หน้าต่างล็อกอิน/ลืมรหัส/ตั้งรหัสใหม่ไม่ปิด (ผู้เยี่ยมชมใช้)
    ['historyOverlay','addPartyMemberOverlay','topupOverlay','serverPickOverlay','expiryOverlay'].forEach(function(id){
      var el = document.getElementById(id);
      if(el) el.hidden = true;
    });
    dismissConfirm();
    lootEditing = null; soldPending = {}; soldDraft = {};
    renderPartyLock();
    renderPartyNote();
    cloudEnd();
    bossLiveStop(); bossLive.knownState = null; bossLive.stateHost = null;
    loadUserData('guest'); // โหลดจาก localStorage namespace 'guest' แยกต่างหาก (ว่างเปล่าเสมอ)
    document.body.classList.add('ro-mode');
    document.getElementById('appScreen').hidden = false;
    renderAll();
    document.getElementById('farmChartGuest').hidden = false;
    document.getElementById('farmHistoryList').innerHTML = '<p class="mr-empty"><span class="dashboard-empty-title">ประวัติการฟาร์มของคุณอยู่ที่นี่</span>'+
      '<span class="dashboard-empty-detail">เข้าสู่ระบบด้วยปุ่มด้านบนเพื่อดูข้อมูลของคุณ หรือสมัครสมาชิกหากยังไม่มีบัญชี</span></p>';
    renderRoster();
    var hashPage = pageFromHash();
    var page = (NAV_PAGES.indexOf(hashPage) !== -1 && hashPage !== 'admin') ? hashPage : 'home';
    switchPage(page);
    // กระดานประกาศ + ราคารับ M บนแถบด้านบน (ทุกหน้า) ของผู้เยี่ยมชม — ผ่าน public_announcements (ซ้ำกับที่ switchPage
    // เพิ่งเรียก = ใช้รอบเดียวกัน ไม่ดึงซ้ำ)
    refreshAnnouncementsIfChanged();
    updateClock();
    updatePartyPanelSummary();
  }

  function enterApp(user){
    clearAuthFields(); // ล็อกอิน/สมัครเสร็จ หรือเปิดหน้ามาพร้อมเซสชัน — รหัสผ่านที่เพิ่งพิมพ์ไม่ต้องค้างไว้ในฟอร์ม
    App.isGuest = false;
    document.getElementById('farmChartGuest').hidden = true;
    document.body.classList.remove('ro-mode');
    App.session = { id:user.id, email:user.email };
    App.keys = DataKeys(user.email);
    loadUserData(user.email);
    return Promise.all([ refreshProfile(), resolvePartyContext(), serversReady ]).then(function(){
      // จำสถานะข้อมูลบอสก่อนโหลด — เปิดหน้าจับเวลาบอสทีหลังจะได้เทียบว่ามีใครแก้อะไรไประหว่างนั้นไหม
      bossLive.knownState = null; bossLive.stateHost = null;
      var bossHost = activeOwnerId();
      return bossFetchState(bossHost).then(function(state){ bossLive.knownState = state; bossLive.stateHost = bossHost; }, function(){})
        .then(function(){ return Promise.all([ loadUserBosses(), loadKills() ]); });
    }).then(function(){
      loadUserData(user.email);
      // ประวัติ/คลัง/การตั้งค่า อยู่บนคลาวด์ — โหลดแล้วรวมกับของในเครื่องก่อนวาดหน้า (ย้ายของเดิมขึ้นให้ครั้งแรก)
      return cloudBegin(user);
    }).then(function(){
      // โหลดโปรไฟล์ไม่สำเร็จ = ยังไม่รู้โควต้าเซิร์ฟ (serverQuota() = 1) → ห้ามตัดการ์ดเรทแล้วซิงก์ขึ้นคลาวด์
      // (การ์ดที่ซื้อไว้หายทุกเครื่อง) · รอบลองใหม่ใน syncProfileQuietly จัดให้เองตอนโปรไฟล์มาถึง
      if(App.profile) pruneServerSelections();
      // ประกาศเป็นกระดานร่วม โหลดแยกแล้วค่อยวาดทับอีกที ไม่บล็อกการเปิดหน้า
      refreshAnnouncementsIfChanged(true);
      recomputeServerRatesFromAnnouncements();
      document.getElementById('authModal').hidden = true;
      document.getElementById('appScreen').hidden = false;
      renderAll();
      updatePartyPanelSummary();
      // เปิดหน้าตาม URL hash ถ้ามี (แชร์ลิงก์/เปิดแท็บใหม่มาที่หน้านั้นตรงๆ) ไม่งั้นกลับไปหน้าเดิมที่ค้างไว้ตอน refresh
      var hashPage = pageFromHash();
      var lastPage = NAV_PAGES.indexOf(hashPage) !== -1 ? hashPage : store(App.keys.lastPage, 'home');
      var isAdmin = App.profile && App.profile.role === 'admin';
      if(NAV_PAGES.indexOf(lastPage)===-1 || (lastPage==='admin' && !isAdmin)) lastPage = 'home';
      switchPage(lastPage);
      updateClock();
      renderExpiryState();
      checkExpiryReminder();
      checkPackageReminder();
      checkHostPlanReminder();
      presencePing(true); // ล็อกอินเสร็จ = ออนไลน์ทันที ไม่ต้องรอรอบ 1 นาที
      // บัญชีเก่าก่อนมีช่องเซิร์ฟเวอร์ตอนสมัคร (ยังว่าง) → บังคับเลือกครั้งเดียวก่อนใช้งาน (บัญชีใหม่เลือกจากฟอร์มสมัครแล้ว)
      // โหลดโปรไฟล์ไม่สำเร็จ (เน็ตสะดุด) ≠ ยังไม่มีเซิร์ฟ — เดิมเด้งให้เลือกเซิร์ฟใหม่ทับเซิร์ฟที่บัญชีเลือกไว้แล้ว
      // → บอกแล้วลองโหลดใหม่ (อีก 3 วิ + รอบ 60 วิ/กลับมาที่แท็บ ใน syncProfileQuietly) โหลดได้แล้วค่อยเช็คเซิร์ฟ
      if(App.profile){
        if(!(App.profile.servers||[]).length) openServerPick();
      } else {
        toast('โหลดข้อมูลบัญชีไม่สำเร็จ กำลังลองใหม่', 4000);
        setTimeout(function(){ syncProfileQuietly(true); }, 3000);
      }
    });
  }

  document.getElementById('rateChips').addEventListener('change', function(e){
    var sel = e.target.closest('.rate-select');
    if(!sel) return;
    App.rateSlots[parseInt(sel.dataset.slot,10)] = sel.value;
    saveRateSlots();
    renderRateChips();
    var prevServer = App.currentServerId;
    syncMerchantServersWithRateSlots();
    syncTickerServersWithRateSlots();
    renderMerchantServers();
    refreshMerchantFormAfterServerSwitch(prevServer);
    renderMrChart();
    renderTickerServerChips();
  });

  document.getElementById('rateChips').addEventListener('click', function(e){
    var addBtn = e.target.closest('#addRateChipBtn');
    if(addBtn){
      var mine = myServerIds();
      if(!mine.length) return;
      if(App.rateSlots.length >= serverQuota()){
        // ใช้ช่องครบโควต้าแล้ว → ต้องซื้อช่องเพิ่มก่อน (หักแต้มที่ฝั่งเซิร์ฟเวอร์)
        buyServerSlotFlow();
        return;
      }
      addRateSlot();
      renderRateChips();
      syncMerchantServersWithRateSlots();
      syncTickerServersWithRateSlots();
      renderMerchantServers();
      renderMrChart();
      renderTickerServerChips();
      return;
    }
    var rmBtn = e.target.closest('[data-remove-rate-slot]');
    if(rmBtn){
      App.rateSlots.splice(parseInt(rmBtn.dataset.removeRateSlot,10), 1);
      saveRateSlots();
      renderRateChips();
      var prevRmServer = App.currentServerId;
      syncMerchantServersWithRateSlots();
      syncTickerServersWithRateSlots();
      renderMerchantServers();
      refreshMerchantFormAfterServerSwitch(prevRmServer);
      renderMrChart();
      renderTickerServerChips();
    }
  });

  // ---------- merchant receiving form ----------
  document.getElementById('mrServerChips').addEventListener('click', function(e){
    var chip = e.target.closest('[data-select-server]');
    if(chip){ selectMerchantServer(chip.dataset.selectServer); }
  });

  document.getElementById('mrExRateInput').addEventListener('input', function(){
    var digits = this.value.replace(/[^\d]/g,'');
    this.value = digits ? Number(digits).toLocaleString('th-TH') : '';
    App.merchantExchangeRates[App.currentServerId] = digits || '';
    saveMerchantExchangeRates();
    this.classList.remove('farm-exrate-invalid');
    document.getElementById('mrExRateError').hidden = true;
  });

  document.getElementById('mrAddRowBtn').addEventListener('click', function(){
    var rows = activeRows();
    rows.push(newItemRow(null, null, null, defaultRowCurrency()));
    renderItemRows();
  });

  // ---------- แนบรูปไอเทม: ช่องใหญ่ด้านบน + ปุ่มรูปท้ายช่องชื่อ + ลากวางบนแถว + Ctrl+V ----------
  var mrDropzone = document.getElementById('mrDropzone');
  var mrImageInput = document.getElementById('mrImageInput');
  function filesFrom(list){ return list ? Array.prototype.slice.call(list) : []; }
  function dragHasFiles(e){ return !!(e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files')!==-1); }
  function rowIdForImage(rowEl){
    var row = rowEl && activeRows().filter(function(r){ return r.rid===rowEl.dataset.rowId; })[0];
    return row && !rowInheritedImagePath(row) ? row.rid : null;
  }
  function openRowImagePicker(rowId){
    pendingImageRowId = rowId || null;
    mrImageInput.click();
  }

  mrDropzone.addEventListener('click', function(){ openRowImagePicker(null); });
  mrDropzone.addEventListener('keydown', function(e){
    if(e.key==='Enter' || e.key===' '){ e.preventDefault(); openRowImagePicker(null); }
  });
  mrImageInput.addEventListener('change', function(e){
    var files = filesFrom(e.target.files);
    var target = pendingImageRowId;
    pendingImageRowId = null;
    e.target.value = '';
    if(files.length) attachImageFiles(files, target);
  });
  mrDropzone.addEventListener('dragover', function(e){ e.preventDefault(); mrDropzone.classList.add('dragover'); });
  mrDropzone.addEventListener('dragleave', function(){ mrDropzone.classList.remove('dragover'); });
  mrDropzone.addEventListener('drop', function(e){
    e.preventDefault();
    mrDropzone.classList.remove('dragover');
    var files = filesFrom(e.dataTransfer && e.dataTransfer.files);
    if(files.length) attachImageFiles(files, null);
  });
  // ลากรูปไปวางบนแถวไหน = แนบให้แถวนั้นเลย
  document.getElementById('mrItemRows').addEventListener('dragover', function(e){
    if(!dragHasFiles(e)) return;
    e.preventDefault();
  });
  document.getElementById('mrItemRows').addEventListener('drop', function(e){
    if(!dragHasFiles(e)) return;
    e.preventDefault();
    var files = filesFrom(e.dataTransfer.files);
    if(files.length) attachImageFiles(files, rowIdForImage(e.target.closest('.mr-item-row')));
  });
  document.addEventListener('paste', function(e){
    if(document.getElementById('view-home').hidden) return;
    if(App.isGuest || isExpiredAccount()) return;
    if(e.target && e.target.closest && e.target.closest('[id$="Overlay"], #authModal, #itemImageLightbox')) return;
    var data = e.clipboardData || window.clipboardData;
    if(!data) return;
    var items = data.items || [];
    var files = [], hasText = false;
    for(var i=0;i<items.length;i++){
      if(items[i].kind==='file' && items[i].type.indexOf('image/')===0){ var f = items[i].getAsFile(); if(f) files.push(f); }
      else if(items[i].type==='text/plain') hasText = true;
    }
    if(!files.length) return;
    var active = document.activeElement;
    var typing = active && /^(INPUT|TEXTAREA)$/.test(active.tagName);
    // ก๊อปมาทั้งข้อความและรูป (เช่นจากหน้าเว็บ) ระหว่างพิมพ์อยู่ = ตั้งใจวางข้อความ ไม่แย่งไปแนบรูป
    if(typing && hasText) return;
    e.preventDefault();
    // วางตอนเคอร์เซอร์อยู่ในแถวไหน = แนบให้แถวนั้น
    attachImageFiles(files, rowIdForImage(active && active.closest ? active.closest('#mrItemRows .mr-item-row') : null));
  });

  // ชี้เมาส์ที่ชื่อไอเทมที่มีรูป = รูปเด้งขึ้นข้างๆ (เฉพาะเมาส์ — จอสัมผัสใช้กดไอคอนแทน)
  document.addEventListener('pointerover', function(e){
    if(e.pointerType && e.pointerType!=='mouse') return;
    var el = e.target.closest ? e.target.closest('[data-img-path],[data-img-row]') : null;
    if(!el){ if(itemImagePopAnchor) hideItemImagePop(); return; }
    if(el===itemImagePopAnchor) return;
    itemImagePopAnchor = el;
    showItemImagePop(el);
  });
  document.addEventListener('pointerout', function(e){
    if(!itemImagePopAnchor) return;
    if(e.relatedTarget && itemImagePopAnchor.contains(e.relatedTarget)) return;
    hideItemImagePop();
  });
  document.addEventListener('scroll', function(){ if(itemImagePopAnchor) hideItemImagePop(); }, true);

  // กดไอคอนรูปในประวัติ/คลัง = เปิดรูปใหญ่
  document.addEventListener('click', function(e){
    var ico = e.target.closest ? e.target.closest('.item-img-ico') : null;
    if(!ico) return;
    e.preventDefault();
    openItemImageLightbox({ path: ico.dataset.imgView, caption: ico.dataset.imgName });
  });
  document.getElementById('itemImageLightbox').addEventListener('click', function(e){
    if(e.target.closest('[data-close-img-lightbox]')) closeItemImageLightbox();
  });
  document.addEventListener('keydown', function(e){
    if(e.key==='Escape' && !document.getElementById('itemImageLightbox').hidden) closeItemImageLightbox();
  });
  document.getElementById('itemImageRemoveBtn').addEventListener('click', function(){
    var row = activeRows().filter(function(r){ return r.rid===itemImageLightboxRowId; })[0];
    closeItemImageLightbox();
    if(!row) return;
    if(row.imagePreviewUrl) URL.revokeObjectURL(row.imagePreviewUrl);
    row.imageBlob = null;
    row.imagePreviewUrl = null;
    refreshRowImageButton(row);
  });
  document.getElementById('itemImageReplaceBtn').addEventListener('click', function(){
    var rowId = itemImageLightboxRowId;
    closeItemImageLightbox();
    openRowImagePicker(rowId);
  });

  document.getElementById('mrItemRows').addEventListener('click', function(e){
    var imgBtn = e.target.closest('[data-row-img]');
    if(imgBtn){
      var imgRow = activeRows().filter(function(r){ return r.rid === imgBtn.dataset.rowImg; })[0];
      if(!imgRow) return;
      if(imgRow.imagePreviewUrl) openItemImageLightbox({ url: imgRow.imagePreviewUrl, rowId: imgRow.rid, caption: imgRow.name.trim() });
      else if(imgBtn.dataset.imgPath) openItemImageLightbox({ path: imgBtn.dataset.imgPath, caption: 'รูปจากตอนบันทึกซื้อ'+(imgRow.name.trim() ? ' · '+imgRow.name.trim() : '') });
      else openRowImagePicker(imgRow.rid);
      return;
    }
    var rmRow = e.target.closest('[data-remove-row]');
    if(rmRow){
      if(rmRow.disabled) return;
      setActiveRows(activeRows().filter(function(r){ return r.rid !== rmRow.dataset.removeRow; }));
      renderItemRows();
      return;
    }
    var rowEl = e.target.closest('.mr-item-row');
    if(!rowEl) return;
    var row = activeRows().filter(function(r){ return r.rid === rowEl.dataset.rowId; })[0];
    if(!row) return;
    if(e.target.closest('.mr-slot-add')){
      row.slots = (row.slots || []).concat('');
      renderItemRows();
      return;
    }
    var rmSlot = e.target.closest('[data-remove-slot]');
    if(rmSlot){
      var slotIdx = parseInt(rmSlot.dataset.removeSlot, 10);
      row.slots = (row.slots || []).filter(function(s, i){ return i !== slotIdx; });
      renderItemRows();
      return;
    }
  });

  document.getElementById('mrItemRows').addEventListener('input', function(e){
    var rowEl = e.target.closest('.mr-item-row');
    if(!rowEl) return;
    var row = activeRows().filter(function(r){ return r.rid === rowEl.dataset.rowId; })[0];
    if(!row) return;
    if(e.target.classList.contains('mr-row-name') && App.merchantCategory!=='zeny'){ row.name = e.target.value; renderNameSuggest(rowEl); }
    if(e.target.classList.contains('mr-row-price')){
      var priceRaw = cleanDecimalInput(e.target.value);
      e.target.value = formatDecimalDisplay(priceRaw);
      row.price = priceRaw;
      if(App.merchantCategory==='zeny') rememberZenyPrice(App.currentServerId, App.merchantType, priceRaw);
    }
    if(e.target.classList.contains('mr-row-qty')){
      var qtyDec = qtyDecimals(App.merchantCategory);
      var qtyRaw = cleanDecimalInput(e.target.value, qtyDec);
      if(row.fromStock && row.stockGroupKey){
        // Stock can change from elsewhere (drops/undo/delete-restore on another page),
        // so read it fresh here instead of the row's own stale snapshot.
        var liveGroup = findSellableGroup(App.currentServerId, App.merchantCategory, row.stockGroupKey);
        var maxAllowed = liveGroup ? liveGroup.qty : 0;
        if(parseFloat(qtyRaw) > maxAllowed){
          qtyRaw = String(maxAllowed);
          showFieldTip(e.target, 'มีในคลังแค่ '+fmtNum(maxAllowed)+' ชิ้น');
        }
      }
      e.target.value = formatDecimalDisplay(qtyRaw, qtyDec);
      row.qty = qtyRaw;
    }
    if(e.target.classList.contains('mr-row-currency')) row.currency = e.target.value;
    if(e.target.classList.contains('mr-slot-input')){
      var idx = parseInt(e.target.dataset.slotIdx, 10);
      row.slots = row.slots || [];
      row.slots[idx] = e.target.value;
    }
    if(e.target.classList.contains('mr-stock-select')){
      var groupKey = e.target.value;
      if(!groupKey){
        row.stockGroupKey = null; row.stockGroup = null;
      } else {
        var group = findSellableGroup(App.currentServerId, App.merchantCategory, groupKey);
        row.stockGroupKey = groupKey;
        row.stockGroup = group;
        if(group){
          row.name = group.name;
          row.price = group.price;
          // M lines are always priced in baht regardless of what currency the Zeny
          // was originally bought with — only Item lines carry the currency over.
          if(App.merchantCategory !== 'zeny') row.currency = group.currency;
          row.slots = (group.slots||[]).slice();
          row.qty = '';
        }
      }
      renderItemRows();
      return;
    }
    updateMerchantTotal();
  });

  document.getElementById('mrItemRows').addEventListener('focusin', function(e){
    if(!e.target.classList.contains('mr-row-name')) return;
    if(App.merchantCategory==='zeny') return; // name field is fixed/readonly — nothing to suggest
    hideAllSuggests();
    renderNameSuggest(e.target.closest('.mr-item-row'));
  });

  document.getElementById('mrItemRows').addEventListener('focusout', function(e){
    if(e.target.classList.contains('mr-row-name')) hideAllSuggests();
  });

  document.getElementById('mrItemRows').addEventListener('mousedown', function(e){
    var pick = e.target.closest('[data-pick]');
    var rmName = e.target.closest('[data-remove-name]');
    if(rmName){
      e.preventDefault();
      var name = rmName.dataset.removeName;
      var cat = App.merchantCategory;
      App.merchantItems[cat] = App.merchantItems[cat].filter(function(n){ return n!==name; });
      saveMerchantItems();
      renderNameSuggest(e.target.closest('.mr-item-row'));
      return;
    }
    if(pick){
      e.preventDefault();
      var rowEl = e.target.closest('.mr-item-row');
      var row = activeRows().filter(function(r){ return r.rid === rowEl.dataset.rowId; })[0];
      if(row){
        row.name = pick.dataset.pick;
        rowEl.querySelector('.mr-row-name').value = row.name;
      }
      rowEl.querySelector('.mr-item-suggest').hidden = true;
    }
  });

  document.addEventListener('click', function(e){
    if(!e.target.closest('.mr-name-wrap')) hideAllSuggests();
  });

  // บันทึกรายการจริง — แยกออกจากปุ่ม เพราะถ้ามีรูปต้องรออัพรูปเสร็จก่อน
  // imagePaths = { rid แถว: path รูปที่อัพขึ้นแล้ว } · คืนค่า path ที่ได้ใช้จริง
  // (บันทึกไม่ผ่าน/แถวนั้นหลุด = ไม่นับ ให้คนเรียกลบรูปที่ไม่ได้ใช้ทิ้ง)
  function commitMerchantEntry(imagePaths){
    imagePaths = imagePaths || {};
    var usedImagePaths = [];
    var previewUrls = {};
    if(!App.currentServerId){ toast('เพิ่มเซิร์ฟเวอร์ก่อนบันทึก'); return usedImagePaths; }
    if(tradeLimitReached()) return usedImagePaths;
    var validRows = activeRows().filter(function(r){
      return r.name.trim() && (parseFloat(r.price)>0) && (parseFloat(r.qty)>0);
    });
    if(!validRows.length){ toast('กรอกชื่อรายการ ราคา และจำนวนอย่างน้อย 1 แถว'); return usedImagePaths; }
    var stockPlans = []; // deferred until after validation — nothing is deducted yet here
    var lines = validRows.map(function(r){
      var name = r.name.trim(), rate = parseFloat(r.price), qty = parseFloat(r.qty), currency = lineCurrency(r);
      var slots = (r.slots || []).map(function(s){ return String(s||'').trim(); }).filter(function(s){ return s; });
      if(App.merchantCategory!=='zeny' && App.merchantItems[App.merchantCategory].indexOf(name)===-1) App.merchantItems[App.merchantCategory].push(name);
      var line = { id: r.lineId||uid(), name:name, rate:rate, qty:qty, currency:currency, total:rate*qty, slots:slots };
      if(imagePaths[r.rid]){
        line.image = imagePaths[r.rid];
        if(r.imagePreviewUrl) previewUrls[line.image] = r.imagePreviewUrl;
      }
      if(App.merchantType==='sell' && r.fromStock && r.stockGroupKey){
        // Stock can have grown/shrunk since the row was set to "from stock" (a
        // drop/undo/delete-restore elsewhere touches the same pool/batch) — read it
        // fresh here so the sale deducts against the current stock, not a stale snapshot.
        var liveGroup = findSellableGroup(App.currentServerId, App.merchantCategory, r.stockGroupKey);
        if(liveGroup) stockPlans.push({ row:r, line:line, tier:liveGroup.tier, records:liveGroup.records, rawAmount: qty });
      }
      return line;
    });
    var exRate = merchantExchangeRate(App.currentServerId);
    var totalZenyPreview = lines.reduce(function(s,l){ return s + (l.currency==='zeny'?l.total:0); }, 0);
    if(totalZenyPreview>0 && !(exRate>0)){
      document.getElementById('mrExRateInput').classList.add('farm-exrate-invalid');
      document.getElementById('mrExRateError').hidden = false;
      showMrRateRequiredPopup();
      return usedImagePaths;
    }
    saveMerchantItems();

    // Validation passed — now it's safe to actually touch the warehouse.
    if(stockPlans.length){
      stockPlans.forEach(function(plan){
        var result = deductWarehouseStock(App.currentServerId, plan.tier, plan.records, plan.rawAmount);
        var taken = result.taken;
        if(taken<=0) return;
        if(taken < plan.rawAmount){
          plan.line.qty = taken;
          plan.line.total = plan.line.rate * taken;
          toast('คลังมีไม่พอ ปรับจำนวน "'+plan.line.name+'" เหลือ '+fmtNum(taken));
        }
        plan.line.warehouseSale = { tier: plan.tier, amount: taken, name: plan.line.name, price: plan.line.rate, currency: plan.line.currency, slots: plan.line.slots,
          sourceLines: result.breakdown.map(function(b){ return { lineId:b.lineId, amount:b.amount }; }) };
        // The sale is committed now — unlink the row from the (now stale) stock group
        // it was picked from, so a lingering form doesn't show yesterday's "remaining".
        plan.row.stockGroupKey = null;
        plan.row.stockGroup = null;
      });
      saveItemWarehouseStock();
      renderItemRows();
    }
    var totalBaht = lines.reduce(function(s,l){ return s + (l.currency==='zeny'?0:l.total); }, 0);
    var totalZeny = lines.reduce(function(s,l){ return s + (l.currency==='zeny'?l.total:0); }, 0);

    lines.forEach(function(l){
      if(!l.image) return;
      usedImagePaths.push(l.image);
      // รูปเพิ่งอัพ: ใช้ไฟล์ในเครื่องโชว์ไปก่อนเลย ไม่ต้องรอขอลิงก์จากเซิร์ฟเวอร์
      if(previewUrls[l.image]) itemImageUrlCache[l.image] = { url: previewUrls[l.image], exp: Infinity };
    });
    var newId = uid();
    var newEntry = { id:newId, ts:Date.now(), serverId:App.currentServerId, lines:lines, totalBaht:totalBaht, totalZeny:totalZeny, exchangeRate: exRate>0 ? exRate : null, type:App.merchantType, category:App.merchantCategory };
    App.merchantLog.push(newEntry);
    saveMerchantLog();
    // ไม่ auto-เปิดการ์ด/กลุ่มวันที่ให้อีกต่อไป (การ์ดเริ่มปิดเสมอ) — ใช้ป้าย "New" 2 ชั้นแทน:
    // ชั้นการ์ดไอเทม (recentNewGroupIds) + ชั้นกลุ่มวันที่ (recentNewTxIds) ดึงความสนใจให้กดเปิดเอง
    lines.forEach(function(l){
      var histKey = newEntry.serverId+'|'+newEntry.category+'|'+l.name+'|'+JSON.stringify(l.slots||[]);
      recentNewGroupIds[histKey] = true;
      delete soldNewSeen[histKey];
    });
    saveRecentNewGroupIds();
    saveSoldNewSeen();
    recentNewTxIds[newEntry.id] = true;
    saveRecentNewTxIds();
    renderMerchantHistory();
    renderMerchantSummary();
    renderMrChart();
    updateItemsRailBadge();
    var isWarehouseBuy = App.merchantType==='buy' && App.merchantCategory==='item'; // M ไม่เข้าคลังไอเทม
    toast(isWarehouseBuy ? 'รายการซื้อถูกส่งไปคลังไอเทมแล้ว' : 'บันทึก '+lines.length+' รายการแล้ว');
    // Preserve user-selected history expansion and scroll position after saving.
    // Clear the entered rows after a successful save — keep the current
    // เซิร์ฟเวอร์/ประเภท/หมวดหมู่ selection, just don't leave stale text sitting
    // in the fields for the next entry. M is the one exception: its ราคา (the M↔baht
    // rate) usually stays the same across several buys/sells in a row, so it's carried
    // forward — only จำนวน clears, since that's what actually changes each time.
    var keepZenyPrice = App.merchantCategory==='zeny' ? activeRows()[0].price : null;
    setActiveRows(App.merchantCategory==='zeny' ? [newZenyRow(keepZenyPrice)] : [newItemRow(null, null, null, defaultRowCurrency())]);
    renderItemRows();
    return usedImagePaths;
  }

  var mrSaving = false;
  function setMrConfirmBusy(busy){
    var btn = document.getElementById('mrConfirm');
    btn.disabled = busy;
    btn.textContent = busy ? 'กำลังอัพรูป...' : 'ยืนยันและบันทึก';
  }
  function tradeLimitReached(){
    if(freeTradeLeft() > 0) return false;
    showFreeLimitPopup('บัญชีฟรีบันทึกซื้อ–ขายได้ '+FREE_TRADE_DAILY_MAX+' รายการต่อวัน — วันนี้ครบแล้ว'+
      '<span class="confirm-detail">สมัครแพ็กเกจ 2 in 1, 3 in 1 หรือ 4 in 1 เพื่อบันทึกได้ไม่จำกัด (พรุ่งนี้บันทึกแบบฟรีได้อีก '+FREE_TRADE_DAILY_MAX+' รายการ)</span>');
    return true;
  }
  document.getElementById('mrConfirm').addEventListener('click', function(){
    if(mrSaving) return;
    // เช็คลิมิตบัญชีฟรีก่อนอัพรูป — ไม่งั้นรูปขึ้นไปแล้วบันทึกไม่ได้
    if(tradeLimitReached()) return;
    function rowIsValid(r){ return r.name.trim() && (parseFloat(r.price)>0) && (parseFloat(r.qty)>0); }
    var rowsWithImage = activeRows().filter(function(r){ return r.imageBlob && rowIsValid(r); });
    // ไม่มีรูปให้อัพ หรือฟอร์มยังบันทึกไม่ได้ → ไปทางเดิม (commit เป็นคนเตือนเองว่าขาดอะไร)
    if(!rowsWithImage.length || !App.currentServerId){ commitMerchantEntry({}); return; }
    var needsRate = activeRows().some(function(r){ return rowIsValid(r) && lineCurrency(r)==='zeny'; });
    if(needsRate && !(merchantExchangeRate(App.currentServerId)>0)){ commitMerchantEntry({}); return; }
    mrSaving = true;
    setMrConfirmBusy(true);
    uploadRowImages(rowsWithImage).then(function(result){
      mrSaving = false;
      setMrConfirmBusy(false);
      var uploaded = Object.keys(result.paths).map(function(k){ return result.paths[k]; });
      function commitAndCleanup(){
        var used = commitMerchantEntry(result.paths);
        removeItemImages(uploaded.filter(function(p){ return used.indexOf(p)===-1; }));
      }
      if(!result.failed.length){ commitAndCleanup(); return; }
      // อัพไม่ขึ้น: ไม่บันทึกเงียบๆ โดยทิ้งรูป — ถามก่อน (ยกเลิก = แถว/รูปยังอยู่ครบ กดบันทึกใหม่ได้)
      // wait: ระหว่างอัพรูปผู้ใช้อาจเปิดกล่องยืนยันอื่นค้างไว้ → ถามต่อหลังกล่องนั้นปิด ไม่แย่งที่
      showConfirm('อัพรูปไม่สำเร็จ '+result.failed.length+' จาก '+rowsWithImage.length+' รูป'+
        '<span class="confirm-detail">ยืนยัน = บันทึกรายการเลย (แถวที่อัพไม่ขึ้นจะไม่มีรูป)<br>ยกเลิก = กลับไปกดบันทึกใหม่อีกครั้ง</span>',
        commitAndCleanup,
        function(){ removeItemImages(uploaded); }, { wait:true });
    });
  });

  document.getElementById('mrTypeToggle').addEventListener('click', function(e){
    var btn = e.target.closest('[data-type]');
    if(btn) setMerchantType(btn.dataset.type);
  });

  document.getElementById('mrCategoryToggle').addEventListener('click', function(e){
    var btn = e.target.closest('[data-category]');
    if(btn) setMerchantCategory(btn.dataset.category);
  });

  document.getElementById('mrHistoryList').addEventListener('click', function(e){
    var pageButton = e.target.closest('[data-history-page]');
    if(pageButton){
      if(pageButton.disabled) return;
      var pageKey = pageButton.dataset.historyPage;
      historyPaging.pages[pageKey] = Number(pageButton.dataset.page);
      renderMerchantHistory();
      var heading = document.querySelector('[data-history-section="'+pageKey+'"]');
      if(heading){ heading.focus({preventScroll:true}); heading.scrollIntoView({block:'nearest'}); }
      return;
    }
    var delBtn = e.target.closest('[data-del]');
    if(delBtn){
      var id = delBtn.dataset.del;
      var entry = App.merchantLog.filter(function(x){ return x.id===id; })[0];
      var hasWarehouseSale = !!entry && (entry.lines||[]).some(function(l){ return l.warehouseSale; });
      // A buy entry that's already been dragged into the warehouse: deleting the purchase
      // record should also pull whatever of it is STILL sitting in the warehouse (only
      // "still" — a portion already sold from stock elsewhere is untouched, same as ↩).
      // Once the purchase itself is gone there's no home for it to go back to "pending"
      // under, so this removes it outright rather than routing it there.
      var warehousedLines = [];
      if(entry && entryType(entry)==='buy' && entry.category==='item'){
        var w0 = warehouseStockFor(entry.serverId);
        (entry.lines||[]).forEach(function(l){
          ITEM_WAREHOUSE_TIERS.forEach(function(tier){
            var matched = w0[tier].filter(function(it){ return it.lineId===l.id; });
            if(!matched.length) return;
            var amt = matched.reduce(function(s,it){ return s + (parseFloat(it.qty)||0); }, 0);
            warehousedLines.push({ line:l, tier:tier, amount:amt });
          });
        });
      }
      var hasWarehousedBuy = warehousedLines.length>0;
      var detail = entry ? '<span class="confirm-detail">'+mrEntrySummaryHtml(entry)+'</span>' : '';
      // Rows are shown per item line, but a save can bundle several lines into one
      // record — deleting removes the whole record, so say so when that's the case.
      var multiNote = (entry && (entry.lines||[]).length>1)
        ? '<p class="confirm-warehouse-note">รายการนี้บันทึกรวมกัน '+entry.lines.length+' รายการในครั้งเดียว — จะถูกลบทั้งหมดพร้อมกัน</p>' : '';
      var warnHtml = multiNote + (hasWarehouseSale ? '<p class="confirm-warehouse-note">รายการนี้เชื่อมกับคลัง — จำนวนที่ถูกลบจะถูกคืนกลับเข้าคลัง</p>'
        : hasWarehousedBuy ? '<p class="confirm-warehouse-note">รายการนี้ถูกลงคลังไปแล้ว — ลบรายการนี้จะดึงจำนวนที่ยังอยู่ในคลังออกไปด้วย (ส่วนที่ถูกขายออกไปแล้วจะไม่ถูกแตะ)</p>' : '');
      showConfirm('ยืนยันลบรายการนี้?'+detail+warnHtml, function(){
        // รายการถูกลบไปแล้วระหว่างเปิดกล่อง (เช่น ลบจากอีกเครื่องแล้วซิงก์มา) → ไม่ทำซ้ำ ไม่งั้นคืนของเข้าคลังซ้ำสองรอบ
        if(!App.merchantLog.some(function(e){ return e.id===id; })) return;
        if(hasWarehouseSale){
          (entry.lines||[]).forEach(function(l){
            if(l.warehouseSale) restoreWarehouseStock(entry.serverId, l.warehouseSale);
          });
          saveItemWarehouseStock();
        }
        if(warehousedLines.length){
          var w1 = warehouseStockFor(entry.serverId);
          warehousedLines.forEach(function(wl){
            w1[wl.tier] = w1[wl.tier].filter(function(it){ return it.lineId!==wl.line.id; });
            addClaimedQty(entry.serverId, wl.line.id, -wl.amount);
          });
          saveItemWarehouseStock();
          saveItemLineClaimedQty();
          renderItemsPage();
        }
        // ลบเฉพาะรูปที่แนบกับรายการนี้เอง (รูปที่ยืมมาจากตอนซื้อเป็นของรายการซื้อ ไม่แตะ)
        if(entry) removeItemImages((entry.lines||[]).map(function(l){ return l.image; }));
        App.merchantLog = App.merchantLog.filter(function(e){ return e.id!==id; });
        saveMerchantLog();
        // วาดฟอร์มใหม่หลังลบออกจากประวัติแล้ว: "คงเหลือตอนนี้" ของ M คิดจากประวัติ ส่วน "คงเหลือในคลัง" คิดจากคลังที่เพิ่งคืน/ดึงออก
        renderItemRows();
        renderMerchantHistory();
        renderMerchantSummary();
        renderMrChart();
        updateItemsRailBadge();
        toast('ลบรายการแล้ว');
      });
    }
  });

  document.getElementById('mrHistoryList').addEventListener('mouseover', function(e){
    var editedEl = e.target.closest('.mr-edited-hover');
    if(editedEl){ showMrEditedTooltip(editedEl); return; }
    var rateEl = e.target.closest('.mr-rate-hover');
    if(rateEl) showMrRateTooltip(rateEl);
  });
  document.getElementById('mrHistoryList').addEventListener('mouseout', function(e){
    var editedEl = e.target.closest('.mr-edited-hover');
    if(editedEl){ hideMrEditedTooltip(); return; }
    var rateEl = e.target.closest('.mr-rate-hover');
    if(rateEl) hideMrRateTooltip();
  });

  // Expand/collapse an item card, or reveal more rows in the ตามวัน view. The delete
  // button is handled by the listener above, so it's skipped here.
  // ป้าย "New" ไล่ระดับ: เปิดการ์ดไอเทม = เคลียร์เฉพาะป้ายการ์ด; กองขายหมดแล้วจำการอ่านแยกจากลูก
  // เปิดกลุ่มวันที่ดูรายการจริง = เคลียร์เฉพาะป้ายชั้นล่าง (recentNewTxIds) ของวันนั้น — คนละชั้น คนละเงื่อนไขหาย
  function clearNewGroupIdsFor(keys){
    var changed = false;
    (keys||[]).forEach(function(k){ if(recentNewGroupIds[k]){ delete recentNewGroupIds[k]; changed = true; } });
    if(changed) saveRecentNewGroupIds();
    return changed;
  }
  function clearNewTxIdsFor(ids){
    var changed = false;
    (ids||[]).forEach(function(id){ if(recentNewTxIds[id]){ delete recentNewTxIds[id]; changed = true; } });
    if(changed) saveRecentNewTxIds();
    return changed;
  }
  // รายการที่ยัง "ใหม่" ตอนกดเปิดกลุ่มวันที่ — ป้ายหัวกลุ่มหายตามเดิม แต่แถวรายการล่าสุดข้างในยังโชว์ "ล่าสุด"
  // ให้เห็นว่าอันไหน (เดิมหายพร้อมกันตอนเปิดเลยไม่เคยเห็น) · เก็บในหน่วยความจำ หายเมื่อกดปิดกลุ่มวันนั้นหรือรีเฟรชหน้า
  var historySeenNewTxIds = {};
  document.getElementById('mrHistoryList').addEventListener('click', function(e){
    if(e.target.closest('[data-del]')) return;
    if(e.target.closest('.item-img-ico')) return; // กดไอคอนรูป = เปิดรูป ไม่ใช่กาง/หุบการ์ด
    // กดตรงไหนของการ์ด (หัวข้อ/ซื้อมา/ขายไป/เหลือ/กำไร) ก็กาง-หุบได้หมด ยกเว้นกดในส่วนที่กางออกมาแล้ว
    // (มีปุ่ม/แถวย่อยของตัวเองอยู่ข้างในอยู่แล้ว — ปล่อยให้ตัวจัดการด้านล่างดูแลแทน)
    var card = e.target.closest('.mr-it-row.mr-ic');
    if(card && !e.target.closest('.mr-ic-body')){
      var key = decodeURIComponent(card.dataset.key);
      var open = !historyState.expanded[key];
      historyState.expanded[key] = open;
      card.classList.toggle('open', open);
      card.querySelector('.mr-ic-body').hidden = !open;
      card.querySelector('.mr-ic-head').setAttribute('aria-expanded', open ? 'true' : 'false');
      if(open && clearNewGroupIdsFor([key])) renderMerchantHistory();
      return;
    }
    var dayHead = e.target.closest('.mr-ic-day-head');
    if(dayHead){
      var dayEl = dayHead.closest('.mr-ic-day');
      var dayKey = decodeURIComponent(dayEl.dataset.dayKey);
      var dayOpen = !dayEl.classList.contains('open');
      historyState.expandedDays[dayKey] = dayOpen;
      dayEl.classList.toggle('open', dayOpen);
      dayEl.querySelector('.mr-tx-list').hidden = !dayOpen;
      dayHead.setAttribute('aria-expanded', dayOpen ? 'true' : 'false');
      var dayIds = historyDayTxIds[dayKey] || [];
      if(dayOpen){
        dayIds.forEach(function(id){ if(recentNewTxIds[id]) historySeenNewTxIds[id] = true; });
        if(clearNewTxIdsFor(dayIds)) renderMerchantHistory();
      } else {
        var hadSeen = false;
        dayIds.forEach(function(id){ if(historySeenNewTxIds[id]){ delete historySeenNewTxIds[id]; hadSeen = true; } });
        if(hadSeen) renderMerchantHistory();  // ล้างป้ายแถวที่ค้างใน DOM ไม่ให้โผล่อีกตอนเปิดกลุ่มนี้ครั้งหน้า
      }
      return;
    }
    if(e.target.closest('#mrItSoldToggle')){
      historyState.soldOutOpen = document.getElementById('mrItSoldList').hidden;
      if(historyState.soldOutOpen){
        computeHistoryItemGroups().forEach(function(g){
          if(g.sellQtyAll>0 && g.remaining<=0 && recentNewGroupIds[g.key]) soldNewSeen[g.key] = true;
        });
        saveSoldNewSeen();
      }
      renderMerchantHistory();
      return;
    }
  });

  document.getElementById('mrHistoryList').addEventListener('change', function(e){
    var select = e.target.closest('[data-history-size]');
    if(!select || [10,20,50].indexOf(Number(select.value))<0) return;
    var key = select.dataset.historySize;
    historyPaging.sizes[key]=Number(select.value);
    historyPaging.pages[key]=1;
    renderMerchantHistory();
    var replacement=document.querySelector('[data-history-size="'+key+'"]');
    if(replacement) replacement.focus({preventScroll:true});
  });

  function onHistoryServerFilterChange(e){
    try{
      historyState.serverId = e.target.value;
      historyState.userChangedServer = true;
      saveServerPick();
      renderMerchantHistory();
    }catch(err){
      console.error('historyServerFilter change failed', err);
      toast('เกิดข้อผิดพลาดในการกรอง: '+err.message);
    }
  }
  document.getElementById('historyServerFilter').addEventListener('change', onHistoryServerFilterChange);
  document.getElementById('historyServerFilter').addEventListener('input', onHistoryServerFilterChange);

  document.getElementById('historyCategoryToggle').addEventListener('click', function(e){
    var btn = e.target.closest('[data-historycat]');
    if(!btn) return;
    historyState.category = btn.dataset.historycat;
    document.querySelectorAll('#historyCategoryToggle .seg-btn').forEach(function(b){
      b.classList.toggle('active', b===btn);
    });
    renderMerchantHistory();
  });

  document.getElementById('mrHistorySearch').addEventListener('input', function(e){
    historyState.search = e.target.value.trim().toLowerCase();
    renderMerchantHistory();
  });

  document.getElementById('mrHistoryRange').addEventListener('change', function(e){
    historyState.range = e.target.value;
    saveTfPick('mrHistory', historyState.range);
    renderMerchantHistory();
  });

  // ---------- คลังไอเทม (item warehouse) ----------
  // Pending items are computed on the fly from App.merchantLog (buy-type M/Item lines
  // not yet claimed by a warehouse) rather than stored separately, so the source of
  // truth for "what was bought" stays the merchant log; only the warehouse assignment
  // (which tier a line's item/money ended up in) is persisted here.
  var ITEM_WAREHOUSE_TIERS = ['A','B','C','D','E','S'];
  var FREE_WAREHOUSE_TIER = 'S';       // คลังเดียวที่บัญชีฟรีใช้ได้ (ที่เหลือล็อกหมด)
  var FREE_WAREHOUSE_MAX_ITEMS = 3;    // จำกัดจำนวนรายการ (นับรวมรายการชื่อซ้ำด้วย ไม่ใช่นับจำนวนชิ้น)

  // ---------- กติกาบัญชีฟรี: บัญชีนักลงทุน / ยอดนักฟาร์ม ----------
  // (ปลดล็อกด้วยแพ็กที่มีระบบนั้น — hasTradePlan / hasFarmPlan · บัญชีเก่าไม่จำกัดกับแอดมินไม่โดน)
  // "ต่อวัน" = นับรายการที่บันทึกตั้งแต่เที่ยงคืนวันนี้ ทุกเซิร์ฟเวอร์รวมกัน · 1 ครั้งที่กดบันทึก = 1 รายการ
  // แก้ไขรายการเดิมไม่นับเพิ่ม · ข้อมูลส่วนนี้เก็บเป็นก้อนเดียวในบัญชี จึงกันที่หน้าเว็บเท่านั้น (แบบเดียวกับคลังไอเทม)
  var FREE_TRADE_DAILY_MAX = 5;        // บันทึกซื้อ–ขายต่อวัน (ซื้อ+ขาย ทุกหมวดรวมกัน)
  var FREE_FARM_DAILY_MAX = 3;         // บันทึกต้นทุนต่อกั้มต่อวัน
  function countLoggedToday(log){
    var t = todayStartTs();
    return (log||[]).filter(function(e){ return e && e.ts >= t; }).length;
  }
  function freeTradeLeft(){ return hasTradePlan() ? Infinity : Math.max(0, FREE_TRADE_DAILY_MAX - countLoggedToday(App.merchantLog)); }
  function freeFarmLeft(){ return hasFarmPlan() ? Infinity : Math.max(0, FREE_FARM_DAILY_MAX - countLoggedToday(App.farmLog)); }
  // กล่องแจ้งครบลิมิต — ใช้กล่องยืนยันตัวเดิม แค่เปลี่ยนชื่อปุ่มชั่วคราว (ดูแพ็กเกจ / ปิด)
  // wait = แจ้งเองเบื้องหลัง (เช่น ส่งขึ้นคลาวด์ไม่ได้) — มีกล่องอื่นเปิดอยู่ให้รอจนกล่องนั้นปิดก่อน ไม่ยกเลิกกล่องที่ผู้ใช้กำลังตอบ
  function showFreeLimitPopup(message, wait){
    showConfirm(message, function(){ switchPage('pricing'); }, null, { ok:'ดูแพ็กเกจ', cancel:'ปิด', wait:!!wait });
  }
  // ตัวเลขเหลือกี่รายการใต้ปุ่มบันทึก
  function renderFreeQuotaNotes(){
    var loggedIn = !!App.profile && !App.isGuest;
    [['mrFreeQuota', freeTradeLeft(), FREE_TRADE_DAILY_MAX, 'บันทึกซื้อ–ขาย', 'รายการ'],
     ['farmFreeQuota', freeFarmLeft(), FREE_FARM_DAILY_MAX, 'บันทึกต้นทุนต่อกั้ม', 'ครั้ง']].forEach(function(q){
      var el = document.getElementById(q[0]);
      if(!el) return;
      el.hidden = !loggedIn || q[1] === Infinity;
      if(el.hidden) return;
      el.classList.toggle('is-empty', q[1] === 0);
      el.textContent = q[1] === 0
        ? 'บัญชีฟรี: วันนี้'+q[3]+'ครบ '+q[2]+' '+q[4]+'แล้ว — สมัครแพ็กเกจเพื่อบันทึกไม่จำกัด'
        : 'บัญชีฟรี: วันนี้'+q[3]+'ได้อีก '+q[1]+'/'+q[2]+' '+q[4];
    });
  }
  // ตัวเลือกช่วงเวลาของประวัติ: บัญชีฟรีเลือกได้แค่ "วันนี้" ที่เหลือขึ้น 🔒 กดเลือกไม่ได้
  // lockedTitle (ไม่บังคับ) = ข้อความตอนชี้เมาส์ตอนล็อก — กราฟใช้ CHART_RANGE_LOCK_TITLE, ไม่ใส่ = ข้อความของประวัติ
  var CHART_RANGE_LOCK_TITLE = 'บัญชีฟรีดูกราฟได้แค่วันนี้ — สมัครแพ็กเกจเพื่อดูย้อนหลังทั้งหมด';
  function lockHistoryRangeSelect(sel, allowed, lockedTitle){
    if(!sel) return;
    Array.prototype.forEach.call(sel.options, function(opt){
      if(opt.value === 'today') return;
      if(!opt.dataset.label) opt.dataset.label = opt.textContent;
      opt.disabled = !allowed;
      opt.textContent = opt.dataset.label + (allowed ? '' : ' 🔒');
    });
    if(!allowed && sel.value !== 'today') sel.value = 'today';
    sel.title = allowed ? '' : (lockedTitle || 'บัญชีฟรีดูประวัติได้แค่วันนี้ — สมัครแพ็กเกจเพื่อดูย้อนหลังทั้งหมด');
  }
  // Warehouse "S" is displayed as "อื่นๆ" (its internal tier code stays 'S' so existing
  // saved warehouse data keeps working without a migration).
  function itemTierLabel(tier){ return tier==='S' ? 'อื่นๆ' : tier; }

  function warehouseStockFor(serverId){
    if(!App.itemWarehouseStock[serverId]) App.itemWarehouseStock[serverId] = {};
    var w = App.itemWarehouseStock[serverId];
    ITEM_WAREHOUSE_TIERS.forEach(function(tier){ if(!w[tier]) w[tier] = []; });
    return w;
  }

  function findMerchantLineById(lineId){
    for(var i=0;i<App.merchantLog.length;i++){
      var e = App.merchantLog[i];
      var lines = e.lines||[];
      for(var j=0;j<lines.length;j++){
        if(lines[j].id===lineId) return { entry:e, line:lines[j] };
      }
    }
    return null;
  }

  // ---------- sell-from-warehouse (used by the "ขาย" merchant form) ----------
  // Groups current warehouse stock into pickable lots, same grouping rules as the
  // คลังไอเทม detail view (live price, name+slots+price+currency identity for items;
  // name-only pool for M since Zeny is fungible regardless of the rate it came in at).
  function sellableItemGroups(serverId){
    var groups = {}, order = [];
    ITEM_WAREHOUSE_TIERS.forEach(function(tier){
      warehouseStockFor(serverId)[tier].forEach(function(it){
        var found = findMerchantLineById(it.lineId);
        var price = found ? found.line.rate : it.price;
        var currency = found ? lineCurrency(found.line) : it.currency;
        var key = tier+'|'+it.name+'|'+JSON.stringify(it.slots||[])+'|'+price+'|'+currency;
        if(!groups[key]){
          groups[key] = { key:key, tier:tier, name:it.name, slots:(it.slots||[]).slice(), price:price, currency:currency, qty:0, records:[] };
          order.push(key);
        }
        var qty = Math.max(1, Math.round(parseFloat(it.qty)||1));
        groups[key].qty += qty;
        groups[key].records.push({ id: it.id, qty: qty, ts: it.ts, lineId: it.lineId });
      });
    });
    order.forEach(function(key){ groups[key].records.sort(function(a,b){ return a.ts-b.ts; }); });
    return order.map(function(key){ return groups[key]; });
  }
  function sellableGroupsFor(serverId, category){
    return sellableItemGroups(serverId);
  }
  function findSellableGroup(serverId, category, key){
    return sellableGroupsFor(serverId, category).filter(function(g){ return g.key===key; })[0] || null;
  }

  // Deducts `amountNeeded` from a group's underlying records (oldest first), mutating
  // the real warehouse arrays. Returns how much was actually taken (may be less than
  // asked if the warehouse changed since the group was read).
  // Returns { taken, breakdown } — breakdown lists which original purchase line(s)
  // each consumed unit came from, so a later restore can put it back under the SAME
  // lineId (otherwise the purchase would look "never warehoused" again and reappear
  // in the pending list even though it was legitimately bought → warehoused → sold).
  function deductWarehouseStock(serverId, tier, records, amountNeeded){
    var w = warehouseStockFor(serverId);
    var arr = w[tier];
    var remaining = amountNeeded;
    var breakdown = [];
    for(var i=0;i<records.length && remaining>0.0000001;i++){
      var idx = -1;
      for(var j=0;j<arr.length;j++){ if(arr[j].id===records[i].id){ idx=j; break; } }
      if(idx===-1) continue;
      var it = arr[idx];
      var available = Math.max(1, Math.round(parseFloat(it.qty)||1));
      var take = Math.min(available, remaining);
      if(take<=0) continue;
      breakdown.push({ id: it.id, lineId: it.lineId, amount: take });
      var left = available - take;
      if(left<=0.0000001){
        arr.splice(idx,1);
      } else {
        it.qty = left;
        it.total = (parseFloat(it.price)||0) * left;
      }
      remaining -= take;
    }
    return { taken: amountNeeded - remaining, breakdown: breakdown };
  }
  // Pushes a fresh stock record back in (used to undo a sale on edit/delete). Doesn't
  // try to restore the exact original record — the stock is fungible within a group.
  // Returns the freshly-created record ids (with their lineId/amount) so a caller that
  // needs to precisely undo this exact restore later (cancelling an edit) can target
  // just these records instead of a generic FIFO pass that might eat into unrelated,
  // never-sold stock that happens to share the same name/price identity.
  function restoreWarehouseStock(serverId, sale){
    var w = warehouseStockFor(serverId);
    // Restore under the ORIGINAL purchase line's id whenever we recorded one, so the
    // pending-list math (which keys off lineId) still sees these units as claimed —
    // otherwise the original purchase would wrongly reappear as "not yet warehoused".
    if(ITEM_WAREHOUSE_TIERS.indexOf(sale.tier)===-1) return []; // unknown/removed tier (e.g. legacy M sale) — nothing to restore into
    var sourceLines = sale.sourceLines && sale.sourceLines.length ? sale.sourceLines : [{ lineId:null, amount:sale.amount }];
    var created = [];
    sourceLines.forEach(function(sl){
      if(!(sl.amount>0)) return;
      var id = uid();
      w[sale.tier].push({ id:id, lineId: sl.lineId||uid(), name:sale.name, qty:sl.amount, price:sale.price,
        total:(parseFloat(sale.price)||0)*sl.amount, currency:sale.currency, ts:Date.now(), slots:(sale.slots||[]).slice() });
      created.push({ id:id, qty:sl.amount });
    });
    return created;
  }
  // "How much of each purchase line is off the pending list" — NOT the same as "how
  // much currently sits in the warehouse right now" (a sale reduces the latter but a
  // legitimately-sold line must never come back as pending, so this reads the
  // separately-tracked claimed-qty ledger instead of summing live stock qty).
  function stockedQtyByLineId(serverId){
    return App.itemLineClaimedQty[serverId] ? Object.assign({}, App.itemLineClaimedQty[serverId]) : {};
  }
  function itemsPendingList(serverId){
    if(!serverId) return [];
    var claimedQty = stockedQtyByLineId(serverId);
    var pending = [];
    App.merchantLog.forEach(function(e){
      if(e.serverId!==serverId || entryType(e)!=='buy') return;
      var cat = e.category || 'zeny';
      if(cat!=='item') return; // only Item purchases go through the warehouse — M and "อื่นๆ" are plain history
      (e.lines||[]).forEach(function(l){
        var totalQty = parseFloat(l.qty)||0;
        var remaining = totalQty - (claimedQty[l.id]||0);
        if(remaining<=0) return;
        pending.push({
          lineId: l.id, entryId: e.id, name: l.name, qty: remaining, rate: l.rate,
          total: l.rate*remaining, currency: lineCurrency(l),
          category: cat, ts: e.ts, slots: l.slots, exchangeRate: e.exchangeRate
        });
      });
    });
    pending.sort(function(a,b){ return b.ts-a.ts; });
    return pending;
  }

  // Total lines still waiting to be dropped into a warehouse tier, across every server —
  // not just the one currently selected on the คลังไอเทม page — so the badge on the rail
  // icon (visible from any page) reflects the whole account, not just what's on screen.
  function totalPendingItemsCount(){
    return historyServerIds().reduce(function(sum, id){ return sum + itemsPendingList(id).length; }, 0);
  }
  function updateItemsRailBadge(){
    var badge = document.getElementById('railItemsBadge');
    if(!badge) return;
    var n = totalPendingItemsCount();
    badge.textContent = n>99 ? '99+' : n;
    badge.hidden = n<=0;
  }

  function warehouseTierCount(serverId, tier){
    return warehouseStockFor(serverId)[tier].reduce(function(s,item){ return s + (parseFloat(item.qty)||0); }, 0);
  }
  // คลังไอเทมเก็บของจริงรายเซิร์ฟ เลยต้องโชว์ทั้งเซิร์ฟที่เล่นอยู่ (ไว้เก็บของใหม่)
  // และเซิร์ฟที่ยังมีของค้างคลังหรือมีประวัติซื้อ-ขาย ไม่งั้นของที่ค้างอยู่จะเข้าไปดูไม่ได้
  function itemsServerIds(){
    var ids = myServerIds().slice();
    historyServerIds().forEach(function(id){ if(ids.indexOf(id)===-1) ids.push(id); });
    // เซิร์ฟพักที่มีแค่คลังเปล่าค้างอยู่ไม่ต้องโชว์ (กฎเดียวกับ dropdown ประวัติ — ติ๊กเปิดได้ที่หน้าตั้งค่า)
    // แต่ถ้ายังมีของอยู่ในคลังต้องโชว์เสมอ ไม่งั้นของค้างมองไม่เห็นและเอาออกไม่ได้
    Object.keys(App.itemWarehouseStock||{}).forEach(function(id){
      if(ids.indexOf(id)===-1 && (isHistoryServerShown(id) || warehouseHasItems(id))) ids.push(id);
    });
    return ids;
  }
  function warehouseHasItems(serverId){
    var tiers = (App.itemWarehouseStock||{})[serverId] || {};
    return Object.keys(tiers).some(function(t){ return Array.isArray(tiers[t]) && tiers[t].length > 0; });
  }
  function populateItemsServerSelect(){
    var sel = document.getElementById('itemsServerSelect');
    var ids = itemsServerIds();
    if(App.itemsServerId==null || ids.indexOf(App.itemsServerId)===-1){
      App.itemsServerId = ids.indexOf(App.currentServerId)!==-1 ? App.currentServerId : (ids[0] || null);
      saveItemsServer();
    }
    // จำนวน "รอลงคลัง" ต่อท้ายชื่อเซิร์ฟ เช่น Sv.Meta (5) — เลขที่เมนูคลังไอเทมเป็นยอดรวมทุกเซิร์ฟ
    // ตรงนี้บอกว่าอยู่เซิร์ฟไหน (เซิร์ฟที่ไม่มีของรอ แสดงแค่ชื่อ) · รายชื่อสร้างใหม่ทุกครั้ง เซิร์ฟที่เพิ่มทีหลังก็ได้ด้วย
    sel.innerHTML = ids.map(function(id){
      var waiting = itemsPendingList(id).length;
      return '<option value="'+escapeHtml(id)+'" data-name="'+escapeHtml(serverLabel(id))+'" data-waiting="'+waiting+'">'+
        escapeHtml(serverLabel(id))+(waiting>0 ? ' ('+fmtNum(waiting)+')' : '')+'</option>';
    }).join('');
    sel.value = App.itemsServerId;
    renderItemsServerPicker();
  }
  // ---------- dropdown เซิร์ฟเวอร์หน้าคลังไอเทม (ทำเองแทน <select> เพื่อให้เลข "(5)" เป็นตัวแดงได้) ----------
  // <select id="itemsServerSelect"> ตัวเดิมยังเป็นตัวเก็บค่าจริง (ซ่อนไว้) — ปุ่ม/รายการนี้แค่แสดงผล พอเลือกก็ตั้งค่า
  // ให้ select แล้วยิง change ให้ตัวจัดการเดิมทำงานเหมือนเลือกจาก dropdown ปกติ (บัญชีหมดอายุก็ยังเปลี่ยนเซิร์ฟได้)
  function itemsServerOptionHtml(name, waiting){
    return '<span class="items-sv-name">'+escapeHtml(name)+'</span>'+
      (waiting>0 ? '<span class="items-sv-count">('+fmtNum(waiting)+')</span>' : '');
  }
  function renderItemsServerPicker(){
    var sel = document.getElementById('itemsServerSelect');
    var btn = document.getElementById('itemsServerBtn');
    var list = document.getElementById('itemsServerList');
    if(!sel || !btn || !list) return;
    var opts = Array.prototype.map.call(sel.options, function(o){
      return { value:o.value, name:o.dataset.name || o.textContent, waiting:Number(o.dataset.waiting)||0 };
    });
    var cur = opts.filter(function(o){ return o.value===sel.value; })[0];
    document.getElementById('itemsServerBtnLabel').innerHTML = cur ? itemsServerOptionHtml(cur.name, cur.waiting) : '—';
    btn.disabled = !opts.length;
    list.innerHTML = opts.map(function(o){
      var on = cur && o.value===cur.value;
      return '<li role="option" class="items-sv-option'+(on?' selected':'')+'" aria-selected="'+(on?'true':'false')+'" tabindex="-1" data-value="'+escapeHtml(o.value)+'">'+
        itemsServerOptionHtml(o.name, o.waiting)+'</li>';
    }).join('');
    if(!opts.length) setItemsServerPickerOpen(false);
  }
  function setItemsServerPickerOpen(open, focusSelected){
    var btn = document.getElementById('itemsServerBtn'), list = document.getElementById('itemsServerList');
    if(!btn || !list) return;
    list.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if(open && focusSelected){
      var target = list.querySelector('.items-sv-option.selected') || list.querySelector('.items-sv-option');
      if(target) target.focus();
    }
  }
  function pickItemsServer(value){
    var sel = document.getElementById('itemsServerSelect');
    setItemsServerPickerOpen(false);
    document.getElementById('itemsServerBtn').focus();
    if(!sel || sel.value === value) return;
    sel.value = value;
    sel.dispatchEvent(new Event('change', { bubbles:true }));
  }

  function renderItemsPendingList(){
    var list = document.getElementById('itemsPendingList');
    if(!App.itemsServerId){ list.innerHTML = '<p class="mr-empty">ยังไม่มีเซิร์ฟเวอร์ที่มีรายการซื้อ-ขาย</p>'; return; }
    var pending = itemsPendingList(App.itemsServerId);
    if(!pending.length){ list.innerHTML = '<p class="mr-empty">ไม่มีรายการที่รอลงคลัง</p>'; return; }
    list.innerHTML = pending.map(function(p){
      var isZeny = p.currency==='zeny';
      var hasRate = isZeny && p.exchangeRate>0;
      var dispRate = hasRate ? farmZenyToBaht(p.rate, p.exchangeRate) : p.rate;
      var dispTotal = hasRate ? farmZenyToBaht(p.total, p.exchangeRate) : p.total;
      var unit = (isZeny && !hasRate) ? '<span style="color:'+MR_ZENY_COLOR+'">z</span>' : 'บ';
      var showZenyTag = p.category==='item' && isZeny;
      return '<div class="items-pending-row" draggable="true" data-line-id="'+p.lineId+'">'+
        '<div class="items-pending-row-top"><span class="items-pending-name">'+itemImageNameHtml(lineImagePathById(p.lineId), itemNameWithSlots(p.name, p.slots), p.name)+(showZenyTag?zenyNameTag():'')+'</span><span class="items-pending-amount">'+fmtNum(dispTotal)+' '+unit+'</span></div>'+
        '<div class="items-pending-breakdown">'+fmtNum(p.qty)+' x '+fmtNum(dispRate)+' = '+fmtNum(dispTotal)+' '+unit+'</div>'+
        '<div class="items-pending-date">'+fmtDateTime(p.ts)+'</div>'+
      '</div>';
    }).join('');
  }

  function renderItemsWarehouseCards(){
    var serverId = App.itemsServerId;
    var allowed = hasTradePlan();
    ITEM_WAREHOUSE_TIERS.forEach(function(tier){
      document.getElementById('itemsTierCount'+tier).textContent = fmtNum(warehouseTierCount(serverId, tier)) + ' ชิ้น';
      var card = document.getElementById('itemsCardTier'+tier);
      if(card) card.classList.toggle('items-tier-locked', tier!==FREE_WAREHOUSE_TIER && !allowed);
    });
    var freeNote = document.getElementById('itemsTierFreeNote');
    if(freeNote){
      freeNote.hidden = allowed;
      if(!allowed){
        var used = warehouseStockFor(serverId)[FREE_WAREHOUSE_TIER].length;
        freeNote.textContent = 'แพ็กฟรี: ใส่ได้ '+used+'/'+FREE_WAREHOUSE_MAX_ITEMS+' รายการ';
      }
    }
  }

  function renderItemsDetail(){
    var titleText = document.getElementById('itemsDetailTitleText');
    var headingIcon = document.querySelector('#itemsDetailTitle .inventory-heading-icon');
    var list = document.getElementById('itemsDetailList');
    var tier = App.itemsSelectedTier;
    var detailCard = document.querySelector('#view-items .items-card-b');
    // Visual-only link between the selected warehouse and its detail panel.
    // Item data stays in the existing tier state and rendering path.
    ['a','b','c','d','e','s'].forEach(function(key){ detailCard.classList.toggle('items-detail-tier-'+key, tier===key.toUpperCase()); });
    ITEM_WAREHOUSE_TIERS.forEach(function(tierKey){
      var card = document.getElementById('itemsCardTier'+tierKey);
      if(card) card.classList.toggle('items-tier-selected', tierKey===tier);
    });
    if(!tier){
      titleText.textContent = 'รายการในคลัง';
      headingIcon.src = 'assets/inventory-cart.webp'; // รูปรถเข็น (เดิมหีบ treasure.png) — ตอนยังไม่เลือกคลัง
      list.innerHTML = '<p class="mr-empty">เลือกคลังเพื่อดูไอเทม</p>';
      return;
    }
    titleText.textContent = 'รายการในคลัง '+itemTierLabel(tier);
    // ใช้รูปเดียวกับที่การ์ดคลังนั้นๆ ใช้อยู่แล้ว (single source — ไม่ต้องทำ mapping ซ้ำ)
    var tierCardImg = document.querySelector('#itemsCardTier'+tier+' .items-card-a-art');
    if(tierCardImg) headingIcon.src = tierCardImg.getAttribute('src');
    var items = warehouseStockFor(App.itemsServerId)[tier];
    if(!items.length){ list.innerHTML = '<p class="mr-empty">ยังไม่มีไอเทมในคลังนี้</p>'; return; }
    var groups = {};
    var order = [];
    items.forEach(function(it){
      // Price/currency/exchange-rate are re-read live from the merchant log on every
      // render (falling back to the snapshot if the source line was since deleted) so
      // an edited price in history is reflected here without re-dropping the item.
      var found = findMerchantLineById(it.lineId);
      var price = found ? found.line.rate : it.price;
      var currency = found ? lineCurrency(found.line) : it.currency;
      var exchangeRate = found ? found.entry.exchangeRate : it.exchangeRate;
      var key = it.name+'|'+JSON.stringify(it.slots||[])+'|'+price+'|'+currency;
      if(!groups[key]){
        groups[key] = { name: it.name, slots: it.slots, price: price, currency: currency, qty: 0, latestTs: it.ts, recordIds: [], exchangeRate: exchangeRate };
        order.push(key);
      }
      var g = groups[key];
      if(!g.imagePath && found) g.imagePath = lineImagePath(found.line);
      g.qty += Math.max(1, Math.round(parseFloat(it.qty)||1));
      g.recordIds.push(it.id);
      if(it.ts >= g.latestTs){ g.latestTs = it.ts; g.exchangeRate = exchangeRate; }
    });
    order.sort(function(a,b){ return groups[b].latestTs - groups[a].latestTs; });
    list.innerHTML = order.map(function(key, idx){
      var g = groups[key];
      var isZeny = g.currency==='zeny';
      var rate = g.exchangeRate>0 ? g.exchangeRate : merchantExchangeRate(App.itemsServerId);
      var hasRate = isZeny && rate>0;
      var dispPrice = hasRate ? farmZenyToBaht(g.price, rate) : g.price;
      var total = g.qty * (parseFloat(dispPrice)||0);
      var unit = (isZeny && !hasRate) ? '<span style="color:'+MR_ZENY_COLOR+'">z</span>' : 'บ';
      var zenyBadge = isZeny ? zenyNameTag() : '';
      return '<div class="items-detail-row"><span>'+(idx+1)+'. '+itemImageNameHtml(g.imagePath, itemNameWithSlots(g.name, g.slots), g.name)+zenyBadge+'</span><span>'+fmtNum(g.qty)+' ชิ้น</span><span class="items-detail-right"><span class="items-detail-breakdown">'+fmtNum(g.qty)+' x '+fmtNum(dispPrice)+' = </span><span class="mono">'+fmtNum(total)+' '+unit+'</span><span class="items-detail-date">'+fmtDateTime(g.latestTs)+'</span><button type="button" class="items-undo-btn" data-undo-tier="'+tier+'" data-undo-ids="'+g.recordIds.join(',')+'" title="ย้อนกลับไปที่รายการที่รอลงคลังทั้งหมด">↩</button></span></div>';
    }).join('');
  }

  function renderItemsPage(){
    if(!App.session || !App.session.id) return;
    populateItemsServerSelect();
    renderItemsPendingList();
    renderItemsWarehouseCards();
    renderItemsDetail();
    updateItemsRailBadge();
  }

  function handleItemsDrop(warehouse, lineId){
    if(warehouse!==FREE_WAREHOUSE_TIER && !hasTradePlan()){
      toast('คลัง '+itemTierLabel(warehouse)+' ต้องมีแพ็กเกจที่มีสิทธิคลังไอเทม — สมัครเพื่อใช้คลังเพิ่มเติม');
      return;
    }
    var serverId = App.itemsServerId;
    if(warehouse===FREE_WAREHOUSE_TIER && !hasTradePlan() && warehouseStockFor(serverId)[warehouse].length >= FREE_WAREHOUSE_MAX_ITEMS){
      toast('บัญชีฟรีใส่คลังได้สูงสุด '+FREE_WAREHOUSE_MAX_ITEMS+' รายการ — สมัครแพ็กเกจเพื่อไม่จำกัด');
      return;
    }
    var item = itemsPendingList(serverId).filter(function(p){ return p.lineId===lineId; })[0];
    if(!item) return; // already claimed by another drop, or stale drag
    var w = warehouseStockFor(serverId);
    w[warehouse].push({ id:uid(), lineId:item.lineId, name:item.name, qty:item.qty, price:item.rate, total:item.total, currency:item.currency, ts:item.ts, slots:item.slots, exchangeRate:item.exchangeRate });
    addClaimedQty(serverId, item.lineId, parseFloat(item.qty)||0);
    saveItemWarehouseStock();
    saveItemLineClaimedQty();
    renderItemsPage();
    renderItemRows();
    toast('ใส่คลัง Item '+itemTierLabel(warehouse)+' แล้ว');
  }

  function undoWarehouseGroup(tier, ids){
    var w = warehouseStockFor(App.itemsServerId);
    var idSet = {};
    ids.forEach(function(id){ idSet[id] = true; });
    var removed = w[tier].filter(function(it){ return idSet[it.id]; });
    if(!removed.length) return;
    w[tier] = w[tier].filter(function(it){ return !idSet[it.id]; });
    // This is the one legitimate way claimed-qty ever goes back down — the user
    // explicitly said "put this back in the pending list", as opposed to a sale
    // (which keeps it claimed; it left the warehouse because it was sold, not
    // because it needs re-warehousing).
    removed.forEach(function(it){ addClaimedQty(App.itemsServerId, it.lineId, -(parseFloat(it.qty)||0)); });
    saveItemLineClaimedQty();
    saveItemWarehouseStock();
    renderItemsPage();
    renderItemRows();
    toast('ย้ายกลับไปที่รายการที่รอลงคลังแล้วทั้งหมด');
  }

  document.getElementById('itemsDetailList').addEventListener('click', function(e){
    var btn = e.target.closest('[data-undo-ids]');
    if(!btn) return;
    undoWarehouseGroup(btn.dataset.undoTier, btn.dataset.undoIds.split(','));
  });

  document.getElementById('itemsServerSelect').addEventListener('change', function(e){
    App.itemsServerId = e.target.value;
    saveItemsServer();
    App.itemsSelectedTier = null;
    renderItemsPage();
  });
  // ปุ่ม/รายการเซิร์ฟเวอร์ (renderItemsServerPicker): เมาส์ + คีย์บอร์ด ลูกศร / Home / End / Enter / Space / Esc / Tab
  document.getElementById('itemsServerBtn').addEventListener('click', function(){
    setItemsServerPickerOpen(document.getElementById('itemsServerList').hidden, true);
  });
  document.getElementById('itemsServerBtn').addEventListener('keydown', function(e){
    if(['ArrowDown','ArrowUp','Enter',' '].indexOf(e.key) === -1) return;
    e.preventDefault();
    setItemsServerPickerOpen(true, true);
  });
  document.getElementById('itemsServerList').addEventListener('click', function(e){
    var li = e.target.closest('.items-sv-option');
    if(li) pickItemsServer(li.dataset.value);
  });
  document.getElementById('itemsServerList').addEventListener('keydown', function(e){
    var items = Array.prototype.slice.call(this.querySelectorAll('.items-sv-option'));
    var idx = items.indexOf(document.activeElement);
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End'){
      e.preventDefault();
      var next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length-1
        : Math.max(0, Math.min(items.length-1, idx + (e.key === 'ArrowDown' ? 1 : -1)));
      if(items[next]) items[next].focus();
    } else if(e.key === 'Enter' || e.key === ' '){
      e.preventDefault();
      if(items[idx]) pickItemsServer(items[idx].dataset.value);
    } else if(e.key === 'Escape'){
      e.preventDefault();
      setItemsServerPickerOpen(false);
      document.getElementById('itemsServerBtn').focus();
    } else if(e.key === 'Tab'){
      setItemsServerPickerOpen(false);
    }
  });
  // กดนอกกรอบ = ปิดรายการ
  document.addEventListener('pointerdown', function(e){
    var list = document.getElementById('itemsServerList');
    if(list && !list.hidden && !e.target.closest('#itemsServerPicker')) setItemsServerPickerOpen(false);
  });

  document.querySelectorAll('[data-view-tier]').forEach(function(btn){
    btn.addEventListener('click', function(){
      App.itemsSelectedTier = btn.dataset.viewTier;
      renderItemsDetail();
    });
  });

  document.getElementById('itemsPendingList').addEventListener('dragstart', function(e){
    var row = e.target.closest('.items-pending-row');
    if(!row) return;
    e.dataTransfer.setData('text/plain', row.dataset.lineId);
    e.dataTransfer.effectAllowed = 'move';
    row.classList.add('items-dragging');
  });
  document.getElementById('itemsPendingList').addEventListener('dragend', function(e){
    var row = e.target.closest('.items-pending-row');
    if(row) row.classList.remove('items-dragging');
  });

  document.querySelectorAll('.items-dropzone').forEach(function(zone){
    zone.addEventListener('dragover', function(e){
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      zone.classList.add('items-drag-over');
    });
    zone.addEventListener('dragleave', function(){
      zone.classList.remove('items-drag-over');
    });
    zone.addEventListener('drop', function(e){
      e.preventDefault();
      zone.classList.remove('items-drag-over');
      var lineId = e.dataTransfer.getData('text/plain');
      if(!lineId) return;
      handleItemsDrop(zone.dataset.warehouse, lineId);
    });
  });

  // ---------- page switching ----------
  var NAV_PAGES = ['home','farm','timers','items','pricing','admin','settings'];
  // อ่านชื่อหน้าจาก URL hash เอาไว้ทำ deep-link/ปุ่ม back-forward — กันไว้ไม่ยุ่งกับ hash ที่จริงๆ
  // เป็น token ของ Supabase (ลิงก์ยืนยันอีเมล/ลืมรหัสผ่าน ก็ใช้ # ต่อท้ายเหมือนกัน)
  // ชื่อหน้าใน URL ที่ไม่ตรงกับชื่อภายใน: หน้าบัญชีนักลงทุน (ภายในยังชื่อ 'home' — view-home/CSS/สถิติใช้ชื่อนี้)
  // แสดงเป็น #accounting · ลิงก์เก่า #home ยังเปิดได้ และถูกเปลี่ยนเป็น #accounting ให้เอง
  var PAGE_HASH_NAMES = { home:'accounting' };
  function hashForPage(page){ return PAGE_HASH_NAMES[page] || page; }
  function pageFromHash(){
    var h = location.hash.replace(/^#/, '');
    if(!h || /access_token|refresh_token|type=recovery|type=signup|error=/.test(h)) return '';
    for(var p in PAGE_HASH_NAMES){ if(PAGE_HASH_NAMES[p] === h.toLowerCase()) return p; }
    return h;
  }
  // เข้าหน้าแรก: ย้าย util-bar (นาฬิกา/แต้ม/เมนูผู้ใช้) เข้าไปในกรอบ banner ให้เป็นพื้นหลังเดียวกับแถบต้อนรับ
  // ออกจากหน้าแรก: ย้ายกลับตำแหน่งเดิม (หน้า #view-home เองที่เป็นจุดอ้างอิงตำแหน่งเดิม อยู่คงที่เสมอ)
  var merchantPrevPage = null, merchantPrevUser = null;
  // หน้าที่ผู้เยี่ยมชม (ยังไม่ล็อกอิน) เดินดูได้ — ตั้งค่า/แอดมินต้องล็อกอิน (ถูกพากลับหน้าแรก)
  var GUEST_PAGES = ['home','farm','timers','items','pricing'];
  // มือถือ: เมนูด้านบนเป็นแถบเลื่อนแนวนอน — เลื่อนปุ่มของหน้าที่เปิดอยู่มาไว้กลางจอ ไม่ให้ถูกตัดหรือหลุดจอ
  // (จอคอมเมนูเป็นแนวตั้ง ไม่มีส่วนล้นแนวนอน = ไม่ทำอะไร)
  function scrollRailToActive(page){
    var btn = document.querySelector('.rail-btn[data-page="'+page+'"]');
    var rail = btn && btn.closest('.rail');
    if(!rail || rail.scrollWidth <= rail.clientWidth + 1) return;
    var rr = rail.getBoundingClientRect(), br = btn.getBoundingClientRect();
    var left = rail.scrollLeft + (br.left - rr.left) - (rr.width - br.width) / 2;
    rail.scrollLeft = Math.max(0, left); // เลื่อนทันที (smooth บางเบราว์เซอร์ไม่ขยับเมื่อมีการวาดหน้าใหม่พร้อมกัน)
  }
  // ย่อ/ขยายหน้าต่าง หรือหมุนมือถือ: เมนูเพิ่งกลายเป็นแถบแนวนอน → เลื่อนปุ่มหน้าปัจจุบันมาให้เห็น (หน่วงไว้ไม่ให้ทำถี่ระหว่างลาก)
  var railResizeTimer = null;
  window.addEventListener('resize', function(){
    clearTimeout(railResizeTimer);
    railResizeTimer = setTimeout(function(){
      var active = document.querySelector('.rail-btn.active[data-page]');
      if(active) scrollRailToActive(active.dataset.page);
    }, 150);
  });
  function switchPage(page){
    if((!App.session || !App.session.id) && GUEST_PAGES.indexOf(page)===-1) page = 'home';
    Track.page(page);
    // เข้าหน้าบัญชีนักลงทุนจากหน้าอื่น (หรือเปลี่ยนบัญชี) = วาดประวัติ/กราฟใหม่เหมือนเดิม
    // แต่ช่วงเวลา (TF) ไม่รีเซ็ตกลับ "วันนี้" แล้ว — ค้างค่าที่ผู้ใช้เลือกไว้ (restoreTfPick / saveTfPick)
    var curUser = App.session ? App.session.id : null;
    var enterMerchantPage = page==='home' && (merchantPrevPage!=='home' || merchantPrevUser!==curUser);
    merchantPrevPage = page;
    merchantPrevUser = curUser;
    // Share the existing announcement element without copying its IDs or handlers.
    var announcementPanel = document.getElementById('tickerTrack').closest('.panel-ticker');
    var announcementTarget = document.querySelector(page==='farm' ? '#view-farm .page-scroll' : '#view-home .page-scroll');
    if(announcementPanel.parentElement!==announcementTarget){
      announcementTarget.insertBefore(announcementPanel, announcementTarget.firstChild);
    }
    if(App.keys) persist(App.keys.lastPage, page);
    document.getElementById('view-home').hidden = page !== 'home';
    document.getElementById('view-farm').hidden = page !== 'farm';
    document.getElementById('view-timers').hidden = page !== 'timers';
    document.getElementById('view-items').hidden = page !== 'items';
    document.getElementById('view-pricing').hidden = page !== 'pricing';
    document.getElementById('view-admin').hidden = page !== 'admin';
    document.getElementById('view-settings').hidden = page !== 'settings';
    if(App.session && App.profile) renderExpiryState();
    if(page==='home' || page==='farm') refreshAnnouncementsIfChanged(); // สองหน้าที่มีกระดาน — เช็คทันทีที่เปิด (หน้าอื่นรอรอบ 60 วิ)
    if(enterMerchantPage){ renderMerchantHistory(); renderMrChart(); }
    bossLiveSync();
    if(App.session && App.session.id){
      if(page==='farm') renderFarmPage();
      if(page==='items') renderItemsPage();
      if(page==='pricing') renderPricingPage();
      if(page==='admin') openAdminPage();
      if(page==='settings') renderSettingsPage();
      if(page==='timers'){ renderPartyPanel(); loadDiscordAlert(); refreshPartyAccess(); }
    } else if(page==='pricing') renderPricingPage();
    document.querySelectorAll('.rail-btn[data-page]').forEach(function(b){
      b.classList.toggle('active', b.dataset.page===page);
    });
    scrollRailToActive(page);
    maybeShowGumbossNotice(page);
    var wantHash = hashForPage(page);
    if(location.hash.slice(1) !== wantHash){
      // หน้าเดียวกันแต่ลิงก์สะกดแบบเก่า (#home) = แก้ URL ทับ ไม่เพิ่มประวัติ back ซ้ำ
      if(pageFromHash() === page) history.replaceState({ page:page }, '', '#'+wantHash);
      else history.pushState({ page:page }, '', '#'+wantHash);
    }
  }
  // ย้ายไป gumboss.com (ผู้ใช้สั่ง 17 ธ.ค. 2569): สมาชิกที่เปิดหน้ายอดนักฟาร์ม/จับเวลาบอส เห็นหน้าต่างแจ้งวันละครั้ง
  // (ผู้เยี่ยมชมไม่ได้สิทธิ์วันใช้งานฟรี จึงไม่ขึ้นหน้าต่าง แต่ยังเห็นป้ายในหน้า) · แจ้งไปเรื่อยๆ ไม่มีวันหมด
  var GUMBOSS_URL = 'https://gumboss.com/', GUMBOSS_FB_URL = 'https://www.facebook.com/rogumboss/';
  function maybeShowGumbossNotice(page){
    if(page !== 'farm' && page !== 'timers') return;
    if(!App.session || !App.session.id || App.isGuest) return;
    var key = 'gum100_gumboss_notice_' + App.session.id;
    var today = new Date().toLocaleDateString('en-CA', { timeZone:'Asia/Bangkok' });
    try{ if(localStorage.getItem(key) === today) return; localStorage.setItem(key, today); }catch(e){}
    showConfirm('<span class="buy-confirm-title">ย้ายไปเว็บใหม่ gumboss.com แล้ว</span>'+
      '<span class="gumboss-popup-body">จับเวลาบอสและบันทึกยอดฟาร์มย้ายไปอยู่ที่ <b>gumboss.com</b> แล้ว '+
      'หน้านี้ใน Gum100 ยังใช้ได้ แต่จะไม่มีการอัปเดตหรือแก้ไขเพิ่มแล้ว</span>'+
      '<span class="gumboss-popup-body"><b>สมาชิก Gum100 รับวันใช้งานเว็บใหม่ฟรี</b> ทัก '+
      '<a href="'+GUMBOSS_FB_URL+'" target="_blank" rel="noopener noreferrer">เพจ Facebook</a> พร้อมแจ้งชื่อผู้ใช้ (username) ของคุณ</span>',
      function(){ window.open(GUMBOSS_URL, '_blank', 'noopener'); }, null,
      { ok:'ไปเว็บ gumboss.com', cancel:'ปิด', wait:true });
  }
  // ปุ่ม back/forward ของเบราว์เซอร์: เปลี่ยนหน้าในแอพตาม hash ที่ browser พาไป (ไม่ push ซ้ำ เพราะ hash ตรงกันแล้ว)
  window.addEventListener('popstate', function(){
    // !App.keys = แอปยังโหลดบัญชี/โหมดผู้เยี่ยมชมไม่เสร็จ (เช่น เปิดจากลิงก์ในอีเมลยืนยัน/รีเซ็ตรหัส แล้ว Supabase
    // ล้างรหัสในลิงก์ทิ้งตอนโหลด ทำให้เกิด popstate ก่อน) — ข้ามไป เดี๋ยวตอนโหลดเสร็จจะเปิดหน้าเอง
    if(document.getElementById('appScreen').hidden || !App.keys) return;
    var page = pageFromHash();
    var isAdmin = App.profile && App.profile.role === 'admin';
    if(NAV_PAGES.indexOf(page) === -1 || (page==='admin' && !isAdmin)) page = 'home';
    switchPage(page);
  });

  // ---------- เติมแพ็กเกจ ----------
  // ราคาใช้แสดงผลเท่านั้น — ต้องตรงกับตารางราคาใน buy_plan (ฐานข้อมูล) เสมอ
  // ทุกแพ็กมีรายปี (= รายเดือน × 10) · ราคาชุด 29 ก.ย. 2569 (ผู้ใช้สั่ง): 1 in 1 99 · 2 in 1 99 · 3 in 1 179 · จับเวลาบอส 199 · 4 in 1 299
  // โปรปัจจุบัน (ผู้ใช้สั่ง 15 ต.ค. 2569): ลด PROMO_PERCENT% ปัดเศษลง ทั้งรายเดือนและรายปี ถึง PROMO_END_AT — plan_price ใน 20261015000100
  //   (โปรเปิดตัวเดิม ลด 50% เฉพาะรายเดือน จบ 11 ต.ค.) · ตัวจำกัดซื้อรายเดือนล่วงหน้าช่วงโปรใน buy_plan (20260929000800/000900) ใช้ต่อ
  var PRICING_PLANS = [
    { key:'free', name:'<span class="pricing-card-name-main">— ฟรี —</span><span class="pricing-card-name-sub">ทดลองใช้ทุกระบบ</span>', monthly:0, yearly:0, free:true,
      modules:['investor','items','farm','timers'],
      tagline:'เริ่มต้นทดลองใช้ระบบพื้นฐานได้ฟรี',
      features:[
        {divider:'บัญชีนักลงทุน'},
        'บันทึกรายการซื้อ–ขาย 5 รายการต่อวัน',
        'แสดงรายการทั้งหมดพร้อมคำนวณกำไรสุทธิ 1 วัน',
        'กราฟสรุปยอดแบบละเอียด 1 วัน',
        'จำกัดประวัติย้อนหลัง 1 วัน',
        {divider:'คลังไอเทม'},
        'ได้คลัง 1 กล่อง จำกัด 3 รายการ',
        {divider:'ยอดนักฟาร์ม'},
        'บันทึกต้นทุน กำไร ได้ทั้งแบบ Zeny และบาท ไม่ต้องแยกบันทึก จำกัด 3 ครั้งต่อวัน',
        'กราฟสรุปยอดฟาร์มแบบละเอียดใน 1 วัน',
        'ประวัติย้อนหลัง 1 วัน',
        {divider:'จับเวลาบอส'},
        'เพิ่มบอสได้ 1 ตัว',
        'ระบบเลือกบันทึกไอเทมที่ได้จากบอสแบบส่วนตัว',
        'แสดงยอดเงินที่ขายไอเทมบอส',
        'ประวัติย้อนหลัง',
        'เข้าร่วมปาร์ตี้ของเพื่อนได้ ดูเวลาบอสได้อย่างเดียว (ไม่จำกัดจำนวนตัว)',
        'สร้างปาร์ตี้/เพิ่มเพื่อนไม่ได้ (ต้องมีแพ็กเกจ "จับเวลาบอส")',
        'ติดตามดูรายการส่วนแบ่งได้ในประวัติปาร์ตี้',
        'ปักหมุดจุดบอสตายบนแผนที่'
      ] },
    { key:'farm', name:'<span class="pricing-card-name-main">— 1 in 1 —</span><span class="pricing-card-name-sub">บัญชียอดนักฟาร์ม</span>', monthly:99, yearly:990, promoMonthly:79, promoYearly:792, badge:'สายฟาร์ม',
      modules:['farm'],
      tagline:'สายฟาร์มห้ามพลาด', features:[
        // เรียงเป็นกลุ่ม บันทึก → คำนวณ → กราฟ/ประวัติ (ผู้ใช้ขอ 28 ก.ย. 2569)
        'บันทึกยอดฟาร์ม ต้นทุน กำไร ในแต่ละรอบ',
        'บันทึกได้ทั้งแบบ Zeny และบาท ไม่ต้องแยกบันทึก ไม่จำกัด',
        'บันทึกรายการต้นทุนไม่จำกัด',
        'บันทึกรายการไอเทมแรร์ไม่จำกัด',
        'ระบบคำนวณยอดแบบละเอียดต่อกั้ม',
        'ระบบคำนวณยอดไอเทมแรร์เมื่อขายได้ทีหลัง',
        'กราฟสรุปยอดฟาร์มแบบละเอียด รายวัน / รายสัปดาห์ / รายเดือน',
        'ประวัติย้อนหลังไม่จำกัด',
        {divider:'หมวดอื่นๆ ใช้สิทธิแบบแพ็กฟรีทั้งหมด'}
      ] },
    { key:'accountItems', name:'<span class="pricing-card-name-main">— 2 in 1 —</span><span class="pricing-card-name-sub">บัญชีนักลงทุน/คลังไอเทม</span>', monthly:99, yearly:990, promoMonthly:79, promoYearly:792, badge:'จัดการซื้อขาย',
      modules:['investor','items'],
      tagline:'พ่อค้า-แม่ค้าหัวเครดิตและคนทั่วไป', features:[
        // เรียงเป็นกลุ่ม บัญชีซื้อ–ขาย → คลังไอเทม → เซิร์ฟเวอร์ (ผู้ใช้ขอ 28 ก.ย. 2569 · ตัด "จัดการไอเทมคงเหลือได้แบบเป็นสัดส่วน" ที่ซ้ำกับ 6 คลังแยกสัดส่วน)
        'บันทึกรายการซื้อ–ขาย M / ไอเทม / อื่นๆ ไม่จำกัด',
        'ดูรายการทั้งหมดพร้อมคำนวณกำไรสุทธิ',
        'สรุปยอดซื้อมา–ขายไปแบบครบถ้วนในกรอบเดียว',
        'กราฟสรุปยอดแบบละเอียดยิบ',
        'แสดงจำนวนไอเทม ต้นทุนค้าง และราคาเฉลี่ยที่รับมา',
        'เพิ่ม–ตัดสต็อกไอเทมอัตโนมัติเมื่อซื้อเข้า–ขายออก',
        '6 คลังไอเทมแยกสัดส่วนชัดเจน',
        // จำนวนเซิร์ฟบอกตามระบบจริง (ลูกค้าเข้าใจผิดว่าซื้อแพ็กแล้วเพิ่มเซิร์ฟฟรีไม่จำกัด — 8 ต.ค. 2569) · ต้องตรงกับ SERVER_SLOT_COST
        'ใช้ได้หลายเซิร์ฟเวอร์ (ฟรี 1 เซิร์ฟ · เพิ่มเซิร์ฟละ 50 แต้ม ใช้ได้ถาวร)',
        'แบ่งแยกข้อมูลบัญชีตามเซิร์ฟเวอร์ชัดเจน',
        'คลังไอเทมแยกตามเซิร์ฟเวอร์ ไม่ปนกัน',
        {divider:'หมวดอื่นๆ ใช้สิทธิแบบแพ็กฟรีทั้งหมด'}
      ] },
    { key:'bundle', name:'<span class="pricing-card-name-main">— 3 in 1 —</span><span class="pricing-card-name-sub">บัญชีนักลงทุน/คลังไอเทม/ยอดนักฟาร์ม</span>', monthly:179, yearly:1790, promoMonthly:143, promoYearly:1432, badge:'ยอดนิยม',
      // แพ็กรวม: บอกว่าได้ระบบไหนบ้างด้วยแถวระบบ (modules) แทนรายการฟีเจอร์ยาว — ระบบที่ไม่ได้แสดงเป็นสีเทา
      modules:['investor','items','farm'],
      // รายละเอียด (ส่วนที่กดดูได้) = รวมรายการของแพ็กย่อยที่อยู่ในแพ็กนี้ แบ่งหัวข้อตามระบบ
      detailFrom:[['ยอดนักฟาร์ม','farm'],['บัญชีนักลงทุน / คลังไอเทม','accountItems']] },
    { key:'timers', name:'จับเวลาบอส', monthly:199, yearly:1990, promoMonthly:159, promoYearly:1592, badge:'สายล่าบอส',
      modules:['timers'],
      tagline:'ระบบล่าบอสครบในทีเดียว',
      features:[
        // เรียงเป็นกลุ่ม บอส → ไอเทม/ประวัติ → ปาร์ตี้ (ผู้ใช้ขอ 28 ก.ย. 2569 · ตัด "ติดตามส่วนแบ่งของปาร์ตี้" ที่ซ้ำกับยอดที่หาร)
        'เพิ่มบอสได้ไม่จำกัดจำนวน',
        'เพิ่มบอสแบบ Custom ได้ไม่จำกัด',
        'ระบบเสียงแจ้งเตือน (หน้าเว็บ)',
        'ระบบเสียงแจ้งเตือน (ผ่านDiscord)',
        'ปักหมุดจุดบอสตายบนแผนที่',
        'ระบบเลือกบันทึกไอเทมที่ได้จากบอสแบบส่วนตัว/ปาร์ตี้',
        'ประวัติการฆ่าบอสทั้งหมด',
        'ประวัติไอเทมและยอดขายไอเทมบอสทั้งหมด',
        'สร้างปาร์ตี้ เพิ่มเพื่อนที่มีแพ็กเกจเดียวกันได้เลย',
        'ไม่จำกัดสิทธิการใช้งานในระบบปาร์ตี้',
        'ประวัติปาร์ตี้ มีรายชื่อใช้หารของกับเพื่อนร่วมทีมได้เลย',
        'แสดงยอดเงินที่หารแบบเป็นสัดส่วน ทั้งแบบส่วนตัว/ปาร์ตี้'
      ] },
    { key:'all', name:'<span class="pricing-card-name-main">— 4 in 1 —</span><span class="pricing-card-name-sub">บัญชีนักลงทุน/คลังไอเทม/ยอดนักฟาร์ม/จับเวลาบอส</span>', monthly:299, yearly:2990, promoMonthly:239, promoYearly:2392, best:true, badge:'แนะนำ · คุ้มที่สุด',
      modules:['investor','items','farm','timers'],
      detailFrom:[['ยอดนักฟาร์ม','farm'],['บัญชีนักลงทุน / คลังไอเทม','accountItems'],['จับเวลาบอส','timers']] }
  ];
  // ลำดับการ์ดในหน้าเติมแพ็กเกจ (อ้างด้วย key ไม่ใช่ตำแหน่งใน PRICING_PLANS — เพิ่ม/ย้ายแพ็กแล้วลำดับไม่เพี้ยน)
  var PRICING_ORDER = ['timers','farm','accountItems','bundle','all','free'];
  // แถวระบบในการ์ดแพ็กรวม — ไอคอนชุดเดียวกับเมนูด้านซ้าย (ยอดนักฟาร์ม = ธนู, จับเวลาบอส = นาฬิกา)
  var PRICING_MODULES = [
    { key:'investor', name:'บัญชีนักลงทุน',
      icon:'<rect x="2" y="4" width="17" height="13" rx="2"/><path d="M7 6v10"/><path d="M9 8.3c-.5-.7-1.6-1-2.5-.7-1.3.4-1.7 1.8-.6 2.5.6.4 1.6.5 2.4.7 1.3.4 1.7 1.8.4 2.5-.9.5-2 .3-2.6-.4"/><path d="M12 7.5h5"/><path d="M12 10.5h3"/><path d="M14 21h3l6-6a2 2 0 00-3-3l-6 6z"/><path d="M18.5 13.5l3 3"/>' },
    { key:'items', name:'คลังไอเทม',
      icon:'<path d="M3 8l9-4 9 4-9 4-9-4z"/><path d="M3 8v8l9 4 9-4V8"/>' },
    { key:'farm', name:'ยอดนักฟาร์ม',
      icon:'<path d="M17 3h4v4m0-4L6 18m-3 0h3v3m10.5-1c1.576-1.576 2.5-4.095 2.5-6.5C19 8.69 15.31 5 10.5 5C8.085 5 5.578 5.913 4 7.5z"/>' },
    { key:'timers', name:'จับเวลาบอส',
      icon:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>' }
  ];
  function pricingModulesHtml(p){
    if(!p.modules) return '';
    return '<ul class="pricing-modules">'+PRICING_MODULES.map(function(m){
      var on = p.modules.indexOf(m.key) !== -1;
      // การ์ดฟรี: ได้ทุกระบบแต่จำกัดสิทธิ — แถวปกติ ติ๊กสีเหลือง
      var limited = on && p.free;
      return '<li class="pricing-module'+(on?'':' pricing-module-off')+(limited?' pricing-module-limited':'')+'">'+
        '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+m.icon+'</svg>'+
        '<span class="pricing-module-text"><b>'+m.name+'</b><small>'+(limited ? 'จำกัดสิทธิการใช้งาน' : on ? 'ใช้งานแบบไม่จำกัด' : 'ใช้สิทธิแบบแพ็กฟรี')+'</small></span>'+
        '<span class="pricing-module-mark" aria-label="'+(limited?'ได้แบบจำกัด':on?'ได้':'ไม่ได้')+'">'+(on?'✓':'—')+'</span>'+
      '</li>';
    }).join('')+'</ul>';
  }
  var pricingCycle = 'monthly';
  var pricingDetailsOpen = false; // รายละเอียดในการ์ดแพ็กทุกใบ ซ่อนไว้เป็นค่าเริ่มต้น
  var pricingUnlockTimer = 0; // วาดการ์ดใหม่ตอนล็อกซื้อรายเดือนล่วงหน้าปลด (ดูท้าย renderPricingPage)

  // วันสิ้นสุดโปร (ระบุเขตเวลา) — หลังจากนี้หน้าเว็บแสดงราคาปกติ และเซิร์ฟเวอร์ (buy_plan → promo_active) หักราคาปกติ
  // ฝั่งเซิร์ฟเวอร์ตั้งให้สิ้นสุดช้ากว่านี้ 5 นาที กันนาฬิกาเครื่องผู้ใช้เร็วกว่าแล้วโดนหักแพงกว่าราคาที่เห็น
  // ถ้าจะเลื่อนวันโปร ต้องแก้ทั้งค่านี้และฟังก์ชัน promo_active ในฐานข้อมูลให้ตรงกัน
  // โปรลด 20% (ผู้ใช้สั่ง 15 ต.ค. 2569 — 3 วัน จบสิ้นวันอาทิตย์ 18 ต.ค.) · ฐานข้อมูลจบ 19 ต.ค. 00:04:59 (20261015000100)
  var PROMO_END_AT = '2026-10-18T23:59:59+07:00';
  // เปอร์เซ็นต์ที่ลด — ใช้แค่ป้าย "ลด X%" บนการ์ด/กล่องยืนยัน (ราคาจริงอยู่ใน PRICING_PLANS + plan_price ในฐานข้อมูล)
  var PROMO_PERCENT = 20;
  // ฐานข้อมูลตอบว่าราคาจริงแพงกว่าที่หน้าเว็บโชว์ราคาโปร = โปรจบแล้วฝั่งเซิร์ฟเวอร์ (นาฬิกาเครื่องนี้เดินช้า)
  // → ถือว่าโปรจบในหน้านี้ด้วย ไม่งั้นการ์ดยังโชว์ราคาโปร กดซื้อกี่ครั้งก็ถูกปฏิเสธ (ดู buy_plan ด้านล่าง)
  var promoEndedByServer = false;
  function isPromoActive(){
    if(promoEndedByServer) return false;
    var end = PROMO_END_AT ? Date.parse(PROMO_END_AT) : NaN;
    return Number.isFinite(end) ? Date.now() <= end : true;
  }
  var promoWasActive = null;
  function updatePricingPromoCountdown(){
    var promoActive = isPromoActive();
    var promoBanner = document.querySelector('#view-pricing .pricing-promo-banner');
    if(promoBanner) promoBanner.style.display = promoActive ? '' : 'none';
    // ป้าย "ลด X%" สีแดงข้างเมนูเติมแพ็กเกจ (ผู้ใช้ขอ 15 ต.ค. 2569) — หายเองทันทีที่โปรจบ
    var railTag = document.getElementById('railPromoTag');
    if(railTag){
      railTag.hidden = !promoActive;
      railTag.textContent = 'ลด ' + PROMO_PERCENT + '%';
    }
    // โปรหมดตอนเปิดหน้านี้ค้างอยู่ → วาดการ์ดราคาใหม่เป็นราคาปกติทันที
    if(promoWasActive !== null && promoWasActive !== promoActive) renderPricingPage();
    promoWasActive = promoActive;
    var status = document.getElementById('pricingPromoStatus');
    var digits = document.getElementById('pricingPromoDigits');
    var end = PROMO_END_AT ? Date.parse(PROMO_END_AT) : NaN;
    if(!Number.isFinite(end)){
      status.textContent = 'รอกำหนดวันสิ้นสุดโปรโมชั่น';
      digits.hidden = true;
      return;
    }
    var remaining = promoEndedByServer ? 0 : Math.max(0, Math.ceil((end-Date.now())/1000));
    digits.hidden = remaining===0;
    status.textContent = remaining===0 ? 'โปรโมชั่นสิ้นสุดแล้ว' : 'เหลือเวลาอีก';
    var values = [Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60];
    ['Days','Hours','Minutes','Seconds'].forEach(function(unit,i){
      document.getElementById('pricingPromo'+unit).textContent = String(values[i]).padStart(2,'0');
    });
  }
  updatePricingPromoCountdown();
  setInterval(updatePricingPromoCountdown,1000);

  // แพ็กเกจนี้ "ใช้งานอยู่แล้ว" ถึงเมื่อไหร่ — ใช้เตือนในหน้าเติมแพ็กเกจกันกดซื้อซ้ำโดยไม่รู้ตัว
  // (ไม่บล็อกปุ่มซื้อ เพราะกดซื้อซ้ำจริงๆ ระบบจะต่ออายุเพิ่มให้ ไม่ได้เสียแต้มเปล่า)
  function planActiveUntil(key){
    var p = App.profile; if(!p) return 0;
    if(p.role==='admin' || p.legacy_unlimited===undefined || p.legacy_unlimited) return Infinity;
    var now = Date.now();
    var bundle = new Date(p.plan_bundle_expires_at||0).getTime();
    var timers = new Date(p.plan_timers_expires_at||0).getTime();
    var scoped = p.feature_expiries||{};
    var farm = new Date(scoped.farm||0).getTime();
    var acct = new Date(scoped.accountItems||0).getTime();
    var bundleActive = bundle>now, timersActive = timers>now;
    switch(key){
      case 'bundle': return bundleActive ? bundle : 0;
      case 'timers': return timersActive ? timers : 0;
      case 'all': return (bundleActive && timersActive) ? Math.min(bundle,timers) : 0;
      case 'farm': return Math.max(bundleActive?bundle:0, farm>now?farm:0);
      case 'accountItems': return Math.max(bundleActive?bundle:0, acct>now?acct:0);
      default: return 0;
    }
  }
  // วันหมดอายุที่การซื้อครั้งถัดไปจะต่อจาก — คิดแบบเดียวกับ buy_plan (ฐานข้อมูล)
  // 1 in 1 / 2 in 1 = ของแพ็กนั้นหรือ 3 in 1 ที่ครอบคลุมอยู่ (อันที่นานกว่า) · 4 in 1 = 3 in 1 กับจับเวลาบอส อันที่หมดก่อน (v_before)
  // ตัวจำกัดซื้อรายเดือนล่วงหน้าไม่ใช้ค่า 4 in 1 นี้ — ใช้ promoMonthlyLockBase (อันที่หมดทีหลัง ตรงกับ greatest ใน buy_plan 000900)
  function planRenewBase(key){
    var p = App.profile || {};
    var scoped = p.feature_expiries || {};
    var bundle = new Date(p.plan_bundle_expires_at||0).getTime() || 0;
    var timers = new Date(p.plan_timers_expires_at||0).getTime() || 0;
    switch(key){
      case 'bundle': return bundle;
      case 'timers': return timers;
      case 'all': return Math.min(bundle, timers);
      case 'farm': return Math.max(bundle, new Date(scoped.farm||0).getTime() || 0);
      case 'accountItems': return Math.max(bundle, new Date(scoped.accountItems||0).getTime() || 0);
      default: return 0;
    }
  }
  // ช่วงโปร รายเดือนซื้อล่วงหน้าได้สูงสุดราว 2 เดือน (ผู้ใช้สั่ง 29 ก.ย. 2569 ตอนยกเลิกโปรรายปี — กันกดรายเดือนราคาโปรซ้อนแทนรายปี)
  // แพ็กนั้นเหลือเกิน 30 วัน = ยังซื้อรายเดือนเพิ่มไม่ได้ → คืนเวลาที่ซื้อได้อีกครั้ง · ซื้อได้ / รายปี / หลังจบโปร = 0
  // 4 in 1 ต่อทั้ง 3 in 1 และจับเวลาบอส → ทั้งสองส่วนต้องเหลือไม่เกิน 30 วัน (ดูส่วนที่หมดทีหลัง)
  //   เดิมดูส่วนที่หมดก่อน → กดสลับกับแพ็กเดี่ยวได้ส่วนหนึ่งล่วงหน้า ~120 วัน (ผลตรวจ 29 ก.ย. 2569)
  // เผื่อ 5 นาที กันนาฬิกาเครื่องช้ากว่าเซิร์ฟเวอร์แล้วการ์ดล็อกทั้งที่ยังซื้อได้ (ฐานข้อมูลเป็นตัวตัดสินจริง)
  // ต้องตรงกับตัวจำกัดใน buy_plan (migration 20260929000800 / 20260929000900)
  var PROMO_MONTHLY_AHEAD_MS = 30*24*3600*1000;
  var PROMO_LOCK_GRACE_MS = 5*60*1000;
  function promoMonthlyLockBase(key){
    return key==='all' ? Math.max(planRenewBase('bundle'), planRenewBase('timers')) : planRenewBase(key);
  }
  function promoMonthlyLockedUntil(key, cycle){
    if(cycle!=='monthly' || !isPromoActive()) return 0;
    var base = promoMonthlyLockBase(key);
    return base > Date.now() + PROMO_MONTHLY_AHEAD_MS + PROMO_LOCK_GRACE_MS ? base - PROMO_MONTHLY_AHEAD_MS : 0;
  }
  // วันที่ซื้อเพิ่มได้ — ล็อกยาวเกินวันจบโปร = ซื้อได้ทันทีที่โปรจบ (ราคาปกติ ไม่จำกัดแล้ว) ไม่ใช่วันที่แพ็กเหลือ 30 วัน
  // ภายใน 24 ชม. บอกเวลาด้วย (บอกแค่วันที่ = ขึ้น "ตั้งแต่ <วันนี้>" คู่กับปุ่มที่ยังกดไม่ได้)
  function promoMonthlyLockText(until){
    var end = PROMO_END_AT ? Date.parse(PROMO_END_AT) : NaN;
    if(Number.isFinite(end) && until > end) return 'ซื้อเพิ่มได้หลังโปรจบ '+fmtDate(end)+' (ราคาปกติ)';
    return 'ซื้อเพิ่มได้ตั้งแต่ '+(until - Date.now() < 24*3600*1000 ? fmtDateTime(until)+' น.' : fmtDate(until));
  }
  // 4 in 1 ล็อกเพราะส่วนหนึ่งยังเหลือเกิน 30 วัน — บอกว่าส่วนที่เหลือน้อยซื้อแพ็กเดี่ยวได้
  function promoAllLockHint(){
    if(!promoMonthlyLockedUntil('bundle', 'monthly')) return ' · ซื้อ 3 in 1 แยกได้';
    if(!promoMonthlyLockedUntil('timers', 'monthly')) return ' · ซื้อจับเวลาบอสแยกได้';
    return '';
  }
  function renderPricingPage(){
    // หัวหน้าแพ็กเกจ "เริ่มต้นเพียง X บาท/เดือน" = ราคารายเดือนที่ถูกที่สุดตอนนี้ (ช่วงโปร 49 · หลังจบโปร 99)
    var startPriceEl = document.getElementById('pricingStartPrice');
    if(startPriceEl) startPriceEl.textContent = fmtNum(Math.min.apply(null, PRICING_PLANS.filter(function(p){ return !p.free; }).map(function(p){ return isPromoActive() ? p.promoMonthly : p.monthly; })));
    var grid = document.getElementById('pricingGrid');
    // ลำดับการ์ด (ผู้ใช้กำหนด 29 ก.ย. 2569): จับเวลาบอส → 1 in 1 → 2 in 1 → 3 in 1 → 4 in 1 → ฟรี
    grid.innerHTML = PRICING_ORDER.map(function(key){
      return PRICING_PLANS.find(function(x){ return x.key===key; });
    }).map(function(p){
      var monthly = pricingCycle==='monthly' || (p.yearly == null && p.displayYearly == null);
      var unit = monthly ? '/ เดือน' : '/ ปี';
      // แพ็กรวม (3 in 1 / 4 in 1) ไม่มีรายการของตัวเอง — ดึงรายการของแพ็กย่อยมารวม ใส่หัวข้อระบบคั่น
      // (ตัดบรรทัด "หมวดอื่นๆ ใช้สิทธิแบบแพ็กฟรี" ของแพ็กย่อยทิ้ง เพราะแพ็กรวมได้ระบบนั้นครบแล้ว)
      var featureList = p.detailFrom ? p.detailFrom.reduce(function(out, pair){
        var src = PRICING_PLANS.find(function(x){ return x.key===pair[1]; });
        return out.concat([{divider:pair[0]}], ((src && src.features)||[]).filter(function(f){ return !(f && f.divider); }));
      }, []) : (p.features||[]);
      var features = featureList.map(function(f){
        if(f && f.divider) return '<li class="pricing-feature-divider">'+escapeHtml(f.divider)+'</li>';
        if(f && f.no) return '<li class="pricing-feature-no"><span class="pricing-cross">✕</span><span>'+escapeHtml(f.no)+'</span></li>';
        return '<li><span class="pricing-check">✓</span><span>'+escapeHtml(f)+'</span></li>';
      }).join('');
      var taglineHtml = p.tagline ? '<div class="pricing-card-tagline">'+escapeHtml(p.tagline)+'</div>' : '';
      var ownedUntil = p.free ? 0 : planActiveUntil(p.key);
      var priceHtml, ctaHtml;
      if(p.free){
        // โครงเดียวกับการ์ดจ่ายเงิน (ราคา + ป้ายเขียว) ให้แถวระบบ/ปุ่มอยู่ระดับเดียวกับการ์ดข้างๆ
        priceHtml = '<div class="pricing-card-price"><span class="pricing-card-amount">0</span><span class="pricing-card-unit"> บ '+unit+'</span></div>'+
          '<div class="pricing-perday">ใช้ฟรีตลอด ไม่มีวันหมดอายุ</div>';
        ctaHtml = '<button type="button" class="btn btn-ghost btn-block pricing-cta" disabled>เริ่มใช้ฟรี</button>';
      } else {
        var original = monthly ? p.monthly : (p.yearly == null ? p.displayYearly : p.yearly);
        var price = isPromoActive() ? (monthly ? p.promoMonthly : (p.yearly == null ? p.displayPromoYearly : p.promoYearly)) : original;
        var perDay = price / (monthly ? 30 : 365);
        // รายปี: ประหยัดเท่าไหร่ เทียบกับจ่ายรายเดือนราคาปกติครบ 12 เดือน (ราคาที่จ่ายจริง — ช่วงโปรคือราคาโปร)
        var monthsTotal = p.monthly * 12;
        var yearlySave = monthly ? 0 : monthsTotal - price;
        priceHtml = (original > price ? '<div class="pricing-card-price"><span class="pricing-original">'+fmtNum(original)+' บ'+unit+'</span><span class="pricing-promo-badge">ลด '+PROMO_PERCENT+'%</span></div>' : '')+
          '<div class="pricing-card-price"><span class="pricing-card-amount">'+fmtNum(price)+'</span><span class="pricing-card-unit"> บ '+unit+'</span></div>'+
          '<div class="pricing-perday">เฉลี่ย ~'+perDay.toFixed(1)+' บ/วัน</div>'+
          (yearlySave > 0 ? '<div class="pricing-yearly-save"><b>ประหยัด '+fmtNum(yearlySave)+' บาท</b><small>(รายเดือน 12 เดือน = '+fmtNum(monthsTotal)+' บ)</small></div>' : '');
        // มีแพ็กนี้อยู่แล้ว = กดซื้อคือต่ออายุ — บอกตรงๆ บนปุ่ม พร้อมราคาแต้ม
        var ctaLabel = (ownedUntil ? 'ต่ออายุ' : 'ซื้อเลย')+' · '+fmtNum(price)+' แต้ม';
        // p.name อาจมี <span> ฝังไว้กันตัดคำกลางคำ (การ์ด 4 in 1) — ตัด tag ออกก่อนใส่ใน attribute
        // เพราะ data-plan-name ใช้เป็นข้อความล้วนในกล่องยืนยัน/toast ไม่ใช่ HTML ที่ต้อง render
        var planNamePlain = p.name.replace(/<[^>]*>/g, '');
        // ช่วงโปร ซื้อรายเดือนล่วงหน้าครบ 2 เดือนแล้ว = ปิดปุ่ม บอกวันที่ซื้อเพิ่มได้ (ฐานข้อมูลก็ปฏิเสธ — ดู promoMonthlyLockedUntil)
        var lockedUntil = promoMonthlyLockedUntil(p.key, pricingCycle);
        ctaHtml = p.yearly==null && pricingCycle==='yearly'
          ? (p.displayYearly != null ? '<small class="pricing-pending-note">รอเปิดใช้งานการซื้อรายปี</small><button type="button" class="btn btn-ghost btn-block pricing-cta" disabled>ยังไม่เปิดซื้อรายปี</button>' : '<small class="pricing-pending-note">แสดงราคาต่อเดือน · ยังไม่มีแพ็กรายปี</small><button type="button" class="btn btn-ghost btn-block pricing-cta" disabled>รองรับเฉพาะรายเดือน</button>')
          : lockedUntil
          ? '<small class="pricing-pending-note">ช่วงโปรซื้อรายเดือนล่วงหน้าได้สูงสุด 2 เดือน · '+promoMonthlyLockText(lockedUntil)+(p.key==='all' ? promoAllLockHint() : '')+'</small><button type="button" class="btn btn-ghost btn-block pricing-cta" disabled>ช่วงโปรซื้อรายเดือนเพิ่มยังไม่ได้</button>'
          : '<button type="button" class="btn btn-ghost btn-block pricing-cta" data-price="'+price+'" data-plan-name="'+escapeHtml(planNamePlain)+'" data-plan-key="'+p.key+'" data-cycle="'+pricingCycle+'">'+ctaLabel+'</button>';
      }
      // มีแพ็กนี้อยู่แล้ว: ป้ายสีเขียวบอกวันหมดอายุ (ไม่บล็อกปุ่ม — กดซื้อซ้ำ = ต่ออายุเพิ่ม)
      var ownedHtml = ownedUntil ? '<div class="pricing-owned-note">✓ ใช้งานอยู่'+(ownedUntil===Infinity ? ' (ไม่จำกัดเวลา)' : ' ถึง '+fmtDate(ownedUntil))+'</div>' : '';
      return '<div class="pricing-card'+(p.best?' pricing-card-best':'')+'" data-plan-key="'+p.key+'">'+
        (p.badge ? '<span class="pricing-badge-best'+(p.best?'':' pricing-badge-secondary')+'">'+escapeHtml(p.badge)+'</span>' : '')+
        '<div class="pricing-promo-heading">'+
        '<div class="pricing-card-name">'+p.name.replace(/—\s*|\s*—/g, '').trim()+'</div>'+taglineHtml+'</div>'+
        '<div class="pricing-media-row"><div class="pricing-bundle-price">'+priceHtml+'</div>'+
        (p.key==='all' ? '<div class="pricing-artwork pricing-artwork-bundle"><img src="assets/pricing-all-crown-aura.webp" width="186" height="300" alt="" aria-hidden="true"></div>' : '')+
        (p.key==='bundle' ? '<div class="pricing-artwork pricing-artwork-bundle"><img src="assets/pricing-bundle-crown.webp" width="145" height="360" alt="" aria-hidden="true"></div>' : '')+
        (p.key==='timers' ? '<div class="pricing-artwork"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/pricing-morocc-large-still.webp"><img src="assets/pricing-morocc-large.webp" width="223" height="223" alt="" aria-hidden="true"></picture></div>' : '')+
        (p.key==='accountItems' ? '<div class="pricing-artwork pricing-artwork-merchant"><img src="assets/pricing-merchant-cart-static.webp" width="243" height="260" alt="" aria-hidden="true"></div>' : '')+
        (p.key==='farm' ? '<div class="pricing-artwork pricing-artwork-knight pricing-artwork-archer"><img src="assets/pricing-farm-mounted-knight.webp" width="211" height="300" alt="" aria-hidden="true"></div>' : '')+
        (p.key==='free' ? '<div class="pricing-artwork pricing-artwork-novice"><img src="assets/pricing-free-trimmed.webp" width="120" height="300" alt="" aria-hidden="true"></div>' : '')+
        '</div>'+
        pricingModulesHtml(p)+
        // รายละเอียดซ่อนไว้ก่อนทุกใบ กดปุ่มเดียวกางพร้อมกันทุกใบ (การ์ดแถวเดียวกันสูงเท่ากันเสมอ)
        (features
          ? '<button type="button" class="pricing-details-toggle" aria-expanded="'+pricingDetailsOpen+'">'+(pricingDetailsOpen ? 'ซ่อนรายละเอียด ▴' : 'ดูรายละเอียด ▾')+'</button>'+
            (pricingDetailsOpen ? '<ul class="pricing-features">'+features+'</ul>' : '<div class="pricing-features-spacer"></div>')
          : '<div class="pricing-features-spacer"></div>')+
        ownedHtml+
        ctaHtml+
      '</div>';
    }).join('');
    // มีการ์ดล็อกซื้อรายเดือน — วาดใหม่ตอนปลด (ไม่งั้นปุ่มปิดค้างจนกว่าจะเปลี่ยนหน้า/สลับรายเดือน-รายปี)
    // ตั้งทีละไม่เกิน 24 ชม.: เปิดหน้าค้างไว้ข้ามวัน ข้อความก็เปลี่ยนเป็นวันที่+เวลาเมื่อเหลือไม่ถึงวัน
    clearTimeout(pricingUnlockTimer);
    var soonestUnlock = PRICING_ORDER.reduce(function(min, key){
      var until = promoMonthlyLockedUntil(key, pricingCycle);
      return until && until < min ? until : min;
    }, Infinity);
    if(Number.isFinite(soonestUnlock)) pricingUnlockTimer = setTimeout(renderPricingPage, Math.min(24*3600*1000, Math.max(1000, soonestUnlock - Date.now() + 1000)));
  }

  document.getElementById('pricingGrid').addEventListener('click', function(e){
    if(!e.target.closest('.pricing-details-toggle')) return;
    pricingDetailsOpen = !pricingDetailsOpen;
    renderPricingPage();
  });

  document.getElementById('pricingCycleToggle').addEventListener('click', function(e){
    var btn = e.target.closest('[data-cycle]');
    if(!btn) return;
    pricingCycle = btn.dataset.cycle;
    document.querySelectorAll('#pricingCycleToggle .seg-btn').forEach(function(b){
      b.classList.toggle('active', b===btn);
    });
    renderPricingPage();
  });

  // ซื้อแพ็กเกจด้วยแต้ม: RPC buy_package หักแต้ม + ต่ออายุ (30/365 วัน ต่อจากวันหมดอายุเดิมถ้ายังไม่หมด) + บันทึกประวัติ
  // ราคาจริงอยู่ฝั่งเซิร์ฟเวอร์ ตัวเลขในหน้านี้ใช้แสดงผลเท่านั้น
  var buyPlanBusy = false; // กำลังรอ buy_plan — กดยืนยันซื้อซ้ำระหว่างรอไม่ส่งซ้ำ
  document.getElementById('pricingGrid').addEventListener('click', function(e){
    var btn = e.target.closest('.pricing-cta');
    if(!btn) return;
    var selectedPlan = PRICING_PLANS.find(function(p){ return p.key===btn.dataset.planKey; });
    if(!selectedPlan || selectedPlan.free || selectedPlan.pending || btn.disabled) return;
    if(selectedPlan.yearly==null && btn.dataset.cycle!=='monthly') return;
    var price = parseInt(btn.dataset.price, 10) || 0;
    var planKey = btn.dataset.planKey, cycle = btn.dataset.cycle;
    // การ์ดวาดไว้ก่อนสิทธิ์เปลี่ยน (เช่น ซื้อจากอีกเครื่อง) — เช็คตัวจำกัดซื้อรายเดือนล่วงหน้าช่วงโปรอีกรอบก่อนเปิดกล่องยืนยัน
    var lockedUntil = promoMonthlyLockedUntil(planKey, cycle);
    if(lockedUntil){
      toast('ช่วงโปรโมชันซื้อรายเดือนล่วงหน้าได้สูงสุด 2 เดือน — '+promoMonthlyLockText(lockedUntil), 6000);
      renderPricingPage();
      return;
    }
    var days = cycle === 'yearly' ? 365 : 30;
    var have = App.profile ? (App.profile.points||0) : 0;
    Track.push('buy_click', 'pricing', price, planKey+':'+cycle);
    // แต้มไม่พอก็ยังเปิดกล่องยืนยัน ให้ลองใส่โค้ดส่วนลดได้ก่อน — ปุ่มยืนยันเป็น "เติมแต้ม" จนกว่าแต้มจะพอ
    if(have < price) Track.push('buy_insufficient', 'pricing', price, planKey+':'+cycle);
    var profile = App.profile || {};
    var scoped = profile.feature_expiries || {};
    var bundleExp = new Date(profile.plan_bundle_expires_at||0).getTime() || 0;
    var timersExp = new Date(profile.plan_timers_expires_at||0).getTime() || 0;
    var expiries = {bundle:bundleExp,timers:timersExp,farm:Math.max(bundleExp,new Date(scoped.farm||0).getTime()||0),accountItems:Math.max(bundleExp,new Date(scoped.accountItems||0).getTime()||0),all:Math.min(bundleExp,timersExp)};
    var curExp = expiries[planKey] || 0;
    function addCycle(base){
      var d=new Date(Math.max(base,Date.now()));
      if(cycle==='yearly') d.setFullYear(d.getFullYear()+1);
      else d.setDate(d.getDate()+30);
      return d.getTime();
    }
    var newExp = addCycle(curExp);
    // กล่องยืนยัน: หัว (สมัคร/ต่ออายุ ตรงกับปุ่มบนการ์ด) + ชื่อแพ็กตัวใหญ่ + ระบบที่ได้ + ตาราง รอบ/ราคา/ใช้งานถึง/แต้มคงเหลือ
    // ชื่อแพ็กดึงจาก 2 ส่วนในการ์ด (ตัดขีด "— —" ที่ใช้ตกแต่งการ์ดออก) แทนข้อความที่ต่อกันเป็นก้อนเดียว
    var renewing = !!planActiveUntil(planKey);
    var nameMain = ((selectedPlan.name.match(/pricing-card-name-main">([^<]*)</) || [])[1] || selectedPlan.name.replace(/<[^>]*>/g, '')).replace(/—/g, '').trim();
    var nameSub = ((selectedPlan.name.match(/pricing-card-name-sub">([^<]*)</) || [])[1] || '').split('/').join(' / ');
    var original = cycle==='yearly' ? selectedPlan.yearly : selectedPlan.monthly;
    // โค้ดส่วนลด (%) ที่ตรวจผ่านแล้ว: {code, percent, price_before, discount, price_after} จาก check_discount_code
    // ราคาจริงคิดที่ฐานข้อมูล (buy_plan ตรวจโค้ดซ้ำ) — ตรงนี้ใช้แสดงผลเท่านั้น
    var discount = null;
    function payNow(){ return discount ? discount.price_after : price; }
    function rowsHtml(){
      var pay = payNow();
      var rows = [
        ['รอบ', cycle==='yearly' ? 'รายปี (+1 ปี)' : 'รายเดือน (+30 วัน)'],
        ['ราคา', '<b>'+fmtNum(price)+' แต้ม</b>'+(original > price ? ' <s>'+fmtNum(original)+'</s> <span class="buy-confirm-off">ลด '+PROMO_PERCENT+'%</span>' : '')]
      ];
      if(discount) rows.push(
        ['ส่วนลดโค้ด '+escapeHtml(discount.code)+' ('+discount.percent+'%)', '<span class="buy-confirm-save">−'+fmtNum(discount.discount)+' แต้ม</span>'],
        ['ราคาหลังใช้โค้ด', '<b>'+fmtNum(pay)+' แต้ม</b>']);
      // 4 in 1 ต่อจากวันหมดอายุเดิมของแต่ละส่วน — ถ้าได้คนละวันแยกให้เห็นทั้งสองวัน
      if(planKey==='all' && fmtDate(addCycle(bundleExp)) !== fmtDate(addCycle(timersExp))){
        rows.push(['ใช้งานถึง (3 in 1)', 'ประมาณ '+fmtDate(addCycle(bundleExp))], ['ใช้งานถึง (จับเวลาบอส)', 'ประมาณ '+fmtDate(addCycle(timersExp))]);
      } else rows.push(['ใช้งานถึง', 'ประมาณ '+fmtDate(newExp)]);
      rows.push(have >= pay
        ? ['แต้มคงเหลือหลังซื้อ', fmtNum(have-pay)+' แต้ม']
        : ['แต้มไม่พอ', '<span class="buy-confirm-short">ขาดอีก '+fmtNum(pay-have)+' แต้ม</span>']);
      return rows.map(function(r){ return '<span class="buy-confirm-row"><span>'+r[0]+'</span><span>'+r[1]+'</span></span>'; }).join('');
    }
    var confirmHtml = '<span class="buy-confirm-title">'+(renewing ? 'ยืนยันต่ออายุแพ็กเกจ' : 'ยืนยันสมัครแพ็กเกจ')+'</span>'+
      '<span class="buy-confirm-plan">'+escapeHtml(nameMain)+'</span>'+
      (nameSub ? '<span class="buy-confirm-sub">'+escapeHtml(nameSub)+'</span>' : '')+
      '<span class="buy-confirm-rows" id="buyConfirmRows">'+rowsHtml()+'</span>'+
      '<span class="buy-confirm-code"><span class="buy-confirm-code-row">'+
        '<input type="text" id="buyConfirmCode" maxlength="40" autocomplete="off" spellcheck="false" placeholder="โค้ดส่วนลด (ถ้ามี)" aria-label="โค้ดส่วนลด" aria-describedby="buyConfirmCodeMsg">'+
        '<button type="button" class="btn btn-gradient btn-sm" id="buyConfirmCodeBtn">ใช้โค้ด</button>'+
      '</span><span class="buy-confirm-code-msg" id="buyConfirmCodeMsg" role="status"></span></span>';
    // ปุ่มยืนยันของกล่องใช้ร่วมทั้งแอป — เปลี่ยนชื่อ/ปิดชั่วคราว แล้วคืนค่าเดิมทุกครั้งที่กล่องปิด
    var okBtn = document.getElementById('confirmOkBtn');
    var okText = CONFIRM_OK_TEXT; // ค่าเริ่มต้นคงที่ — ไม่อ่านจากปุ่ม (ป้ายที่ค้างจากกล่องก่อนหน้าต้องไม่ติดมา)
    // dlgOpen = กล่องนี้ยังเปิดอยู่ — ผลตรวจโค้ดที่กลับมาหลังปิดกล่องแล้ว ห้ามแตะปุ่มยืนยันที่ใช้ร่วมกับกล่องอื่น
    // (เดิมปุ่มค้างสถานะปิด/ป้าย "เติมแต้ม" ไปโผล่ในกล่องยืนยันอันถัดไป) · restoreOk = ทุกทางที่กล่องนี้ปิด
    var dlgOpen = true;
    var promoAtOpen = isPromoActive(); // ราคาในกล่องคิดจากสถานะโปรตอนเปิด — ดูตอนกดยืนยัน
    function restoreOk(){ dlgOpen = false; okBtn.textContent = okText; okBtn.disabled = false; }
    function setCodeMsg(text, kind){
      var m = document.getElementById('buyConfirmCodeMsg'); if(!m) return;
      m.textContent = text;
      m.className = 'buy-confirm-code-msg'+(kind ? ' is-'+kind : '');
    }
    function typedCode(){
      var input = document.getElementById('buyConfirmCode');
      return input ? input.value.trim().toUpperCase() : '';
    }
    // วาดตารางใหม่ + ปุ่ม: แต้มไม่พอ = "เติมแต้ม" · พิมพ์โค้ดแล้วยังไม่กด "ใช้โค้ด" = ปิดปุ่มไว้ก่อน (กันเข้าใจว่าได้ส่วนลดแล้ว)
    function refresh(){
      if(!dlgOpen) return;
      var rowsEl = document.getElementById('buyConfirmRows'); if(!rowsEl) return;
      rowsEl.innerHTML = rowsHtml();
      var typed = typedCode();
      okBtn.disabled = !!typed && !(discount && discount.code === typed);
      okBtn.textContent = have >= payNow() ? okText : 'เติมแต้ม';
    }
    function applyCode(){
      var code = typedCode(), codeBtn = document.getElementById('buyConfirmCodeBtn');
      if(!code){ setCodeMsg('กรอกโค้ดส่วนลดก่อน', 'error'); document.getElementById('buyConfirmCode').focus(); return; }
      codeBtn.disabled = true;
      setCodeMsg('กำลังตรวจโค้ด...', '');
      supa.rpc('check_discount_code', { p_code: code, p_plan_key: planKey, p_cycle: cycle }).then(function(res){
        if(!dlgOpen || document.getElementById('buyConfirmCodeBtn') !== codeBtn) return; // กล่องนี้ปิด/เปิดใหม่ไปแล้ว
        codeBtn.disabled = false;
        if(typedCode() !== code) return; // พิมพ์โค้ดใหม่ระหว่างรอผล
        if(res.error){ discount = null; setCodeMsg(res.error.message, 'error'); refresh(); return; }
        discount = res.data;
        if(discount.price_before !== price) price = discount.price_before; // ราคาเปลี่ยน (เช่น โปรเพิ่งจบ) ยึดราคาจากฐานข้อมูล
        setCodeMsg('ใช้โค้ด '+discount.code+' ลด '+discount.percent+'% แล้ว', 'ok');
        refresh();
      });
    }
    showConfirm(confirmHtml, function(){
      restoreOk();
      // โปรจบ/เริ่มระหว่างเปิดกล่องค้างไว้ → ราคาที่โชว์ไม่ใช่ราคาที่ฐานข้อมูลจะหักแล้ว (ต่างกันราว 2 เท่า) — ไม่ซื้อ ให้ดูราคาใหม่ก่อน
      // (ทางสำรองฝั่งหน้าเว็บ ตัวจริงคือ p_expected_price ด้านล่างที่ฐานข้อมูลเทียบกับราคาที่หักจริง)
      if(isPromoActive() !== promoAtOpen){ toast('ราคาแพ็กเกจเปลี่ยนแล้ว กรุณาตรวจสอบราคาใหม่แล้วกดซื้ออีกครั้ง', 5000); renderPricingPage(); return; }
      var pay = payNow();
      if(have < pay){ openTopup(); return; }
      if(buyPlanBusy){ toast('กำลังทำรายการก่อนหน้าอยู่ รอสักครู่'); return; }
      var args = { p_plan_key: planKey, p_cycle: cycle, p_expected_price: pay };
      if(discount) args.p_code = discount.code;
      buyPlanBusy = true;
      supa.rpc('buy_plan', args).then(function(res){
        // ฐานข้อมูลยังไม่ได้รัน migration ที่เพิ่ม p_expected_price (หาฟังก์ชันไม่เจอ) → ซื้อแบบเดิมไม่ส่งราคา
        if(res.error && /PGRST202|Could not find the function/i.test((res.error.code||'')+' '+(res.error.message||''))){
          delete args.p_expected_price;
          return supa.rpc('buy_plan', args);
        }
        return res;
      }).then(function(res){
        buyPlanBusy = false;
        if(res.error){
          // ตัวจำกัดซื้อรายเดือนล่วงหน้าช่วงโปร (buy_plan) — สิทธิ์ในหน้านี้อาจเก่า (ซื้อจากอีกเครื่อง) → โหลดใหม่แล้ววาดการ์ดใหม่
          // หน้าเว็บจบโปรแล้วแต่ฐานข้อมูลยังนับช่วงโปร (ผ่อนผัน 5 นาทีหลังเที่ยงคืนของ promo_active()) → บอกให้รอสักครู่
          if(/ซื้อรายเดือนล่วงหน้า/.test(res.error.message||'')){
            // การ์ดเปิดไว้ในช่วงเผื่อ 5 นาที (นาฬิกาเครื่องเดินตรง) → บอกเวลาที่ลองใหม่ได้ แทนข้อความกลางของฐานข้อมูล
            var retryAt = promoMonthlyLockBase(planKey) - PROMO_MONTHLY_AHEAD_MS;
            toast(!isPromoActive() ? 'โปรเพิ่งจบ ระบบกำลังปรับเป็นราคาปกติ ลองใหม่อีก 5 นาที'
              : retryAt > Date.now() ? 'ช่วงโปรโมชันซื้อรายเดือนล่วงหน้าได้สูงสุด 2 เดือน — '+promoMonthlyLockText(retryAt)
              : 'ทำรายการไม่สำเร็จ: '+res.error.message, 6000);
            refreshProfile().then(renderPricingPage);
            return;
          }
          toast('ทำรายการไม่สำเร็จ: '+res.error.message, /ราคาเปลี่ยน/.test(res.error.message||'') ? 6000 : undefined);
          // ราคาที่ฐานข้อมูลหักแพงกว่าที่กล่องโชว์ (ไม่ได้หักแต้ม) → โหลดสิทธิ/ราคาใหม่ให้เห็นก่อนกดซื้ออีกครั้ง
          // หน้าเว็บยังคิดว่าอยู่ในช่วงโปรแต่ราคาจริงแพงกว่า = โปรจบแล้วฝั่งเซิร์ฟเวอร์ → วาดราคาปกติแทน (ดู promoEndedByServer)
          if(/ราคาเปลี่ยน/.test(res.error.message||'')){
            var serverPrice = /ตอนนี้\s*([\d,]+)\s*แต้ม/.exec(res.error.message||'');
            if(serverPrice && Number(serverPrice[1].replace(/,/g,'')) > pay && isPromoActive()) promoEndedByServer = true;
            refreshProfile().then(renderPricingPage);
          }
          return;
        }
        Track.push('buy_success', 'pricing', pay, planKey+':'+cycle);
        refreshProfile().then(renderPricingPage);
        toast((renewing ? 'ต่ออายุ ' : 'สมัคร ')+nameMain+(discount ? ' (ใช้โค้ด '+discount.code+' ลด '+discount.percent+'%)' : '')+' สำเร็จ — '+(planKey==='all'?'ใช้งานครบทุกระบบได้ถึง ':'ใช้งานได้ถึง ')+fmtDate(new Date(res.data).getTime()));
      }, function(err){ buyPlanBusy = false; console.warn('buy_plan', err); toast('ทำรายการไม่สำเร็จ ลองใหม่อีกครั้ง'); });
    }, restoreOk);
    document.getElementById('buyConfirmCodeBtn').addEventListener('click', applyCode);
    document.getElementById('buyConfirmCode').addEventListener('keydown', function(ev){
      if(ev.key==='Enter'){ ev.preventDefault(); applyCode(); }
    });
    document.getElementById('buyConfirmCode').addEventListener('input', function(){
      var typed = typedCode();
      if(discount && discount.code !== typed){ discount = null; }
      if(!discount) setCodeMsg(typed ? 'กด "ใช้โค้ด" เพื่อตรวจโค้ดก่อนยืนยัน' : '', '');
      refresh();
    });
    refresh();
  });

  // ---------- หน้า "ตั้งค่า": ข้อมูลบัญชี / เปลี่ยนรหัสผ่าน / ประวัติเติมแต้ม / ประวัติซื้อแพ็กเกจ ----------
  var fmtFullDate = function(v){ return new Date(v).toLocaleDateString('th-TH', { day:'numeric', month:'long', year:'numeric' }); };
  var TOPUP_STATUS = {
    credited:['สำเร็จ','ok'],
    reversed:['ยกเลิกแล้ว','expired'],
    pending:['รอชำระ','soon'],
    expired:['หมดอายุ','expired'],
    failed:['ไม่สำเร็จ','expired'],
    manual_review:['รอตรวจสอบ','soon']
  };
  var HIST_PAGE = 5;
  var stHistExpanded = { topup:false, purchase:false, points:false, promo:false };
  // Display only: derive package rows from existing entitlement expiries.
  function settingsPackageRows(profile, now){
    var p=profile||{}, scoped=p.feature_expiries||{};
    var expiry=function(value){ var t=new Date(value||0).getTime(); return t>now?t:0; };
    var bundle=expiry(p.plan_bundle_expires_at), timers=expiry(p.plan_timers_expires_at), rows=[];
    if(bundle && timers && bundle===timers) rows.push({name:'4 in 1 — ครบทั้ง 4 ระบบ',expiry:bundle});
    else {
      if(bundle) rows.push({name:'3 in 1',expiry:bundle});
      if(timers) rows.push({name:'จับเวลาบอส',expiry:timers});
    }
    [['farm','1 in 1 — ยอดนักฟาร์ม'],['accountItems','2 in 1 — บัญชีนักลงทุน + คลังไอเทม']].forEach(function(pair){
      var end=expiry(scoped[pair[0]]);
      if(end>bundle) rows.push({name:pair[1],expiry:end});
    });
    return rows.length?rows:[{name:'ฟรี',expiry:0}];
  }
  function renderSettingsPackages(){
    var root=document.getElementById('stPackageList');
    if(!root) return;
    var p=App.profile||{}, now=Date.now();
    root.replaceChildren();
    settingsPackageRows(p,now).forEach(function(plan){
      var row=document.createElement('div'); row.className='settings-package-row';
      var info=document.createElement('div');
      var name=document.createElement('div'); name.className='settings-package-name'; name.textContent=plan.name;
      var meta=document.createElement('div'); meta.className='settings-package-meta';
      var remaining=Math.max(0,plan.expiry-now), soon=plan.expiry && remaining<=7*86400000;
      var badge=document.createElement('span'); badge.className='membership-pill '+(soon?'soon':plan.expiry?'ok':'neutral');
      badge.textContent=plan.expiry?(soon?'ใกล้หมดอายุ':'ใช้งานอยู่'):'ใช้งานฟรี';
      var time=document.createElement('span'); time.className='settings-package-time'+(soon?' soon':'');
      time.textContent=plan.expiry?'คงเหลือ '+Math.floor(remaining/86400000)+' วัน '+(Math.floor(remaining/3600000)%24)+' ชม.':'คงเหลือ: ไม่จำกัด';
      meta.append(badge,time);
      if(plan.expiry){ var date=document.createElement('span'); date.className='settings-package-expiry'; date.textContent='หมดอายุ: '+fmtDate(plan.expiry); meta.append(date); }
      info.append(name,meta);
      var link=document.createElement('a'); link.className='btn btn-ghost btn-sm settings-package-link'+(plan.expiry?'':' settings-package-upgrade'); link.href='#pricing'; link.textContent=plan.expiry?'ดูแพ็กเกจ / ต่ออายุ':'อัปเกรดแพ็กเกจ';
      row.append(info,link); root.append(row);
    });
    var note=document.getElementById('stPackageAccessNote');
    note.hidden=!(p.role==='admin'||p.legacy_unlimited);
    note.textContent=p.role==='admin'?'บัญชีนี้มีสิทธิผู้ดูแลระบบเพิ่มเติมจากแพ็กเกจที่แสดง':'บัญชีนี้มีสิทธิเดิมแบบไม่จำกัดเพิ่มเติมจากแพ็กเกจที่แสดง';
  }
  setInterval(function(){ if(!document.getElementById('view-settings').hidden) renderSettingsPackages(); },60000);
  function renderSettingsPage(){
    renderSettingsPackages();
    var p = App.profile || {};
    document.getElementById('stUsername').textContent = p.username || '-';
    document.getElementById('stEmail').textContent = App.session ? App.session.email : '-';
    document.getElementById('stBirth').textContent = p.birth_date ? fmtFullDate(p.birth_date+'T00:00:00') : 'ยังไม่ได้กรอก';
    document.getElementById('stExpires').textContent = p.expires_at ? (isNoExpiry(p.expires_at) ? 'ไม่จำกัด' : fmtDate(new Date(p.expires_at).getTime())) : '-';
    document.getElementById('stDisplayName').value = p.display_name || '';
    document.getElementById('stFacebookUrl').value = p.facebook_url || '';
    // บัญชีเก่าที่สมัครก่อนมีช่องวันเกิด: กรอกได้ครั้งเดียว พอมีค่าแล้วช่องจะหายไป
    document.getElementById('stBirthField').hidden = !!p.birth_date;
    if(p.birth_date) document.getElementById('stBirthInput').value = '';
    renderServerChips(document.getElementById('stServerList'), p.servers||[]);
    updateServersSummary();
    renderRetiredServerVisibility();
    loadTopupHistory();
    loadPurchaseHistory();
    loadPointsHistory();
    loadPromoHistory();
  }
  // ---------- เซิร์ฟเวอร์เก่า (พัก) ที่มีประวัติ: ติ๊กเปิดกลับให้โผล่ใน dropdown ประวัติ/กราฟ ----------
  // (ค่าเริ่มต้นซ่อนหมด — ดู isHistoryServerShown, visibleRetiredServerIds) รวมทั้งเซิร์ฟที่เคยมีประวัติ
  // ซื้อ-ขาย และเคยมีประวัติฟาร์ม เข้าด้วยกัน เพราะติ๊กตัวเดียวคุมทั้งสองหน้า
  function retiredServerHistoryCandidates(){
    var ids = [];
    rawHistoryServerIds().concat(rawFarmServerIds()).forEach(function(id){
      if(isRetiredServer(id) && ids.indexOf(id)===-1) ids.push(id);
    });
    return ids;
  }
  function renderRetiredServerVisibility(){
    var card = document.getElementById('stRetiredServerCard');
    var root = document.getElementById('stRetiredServerList');
    card.hidden = false;
    var candidates = retiredServerHistoryCandidates();
    if(!candidates.length){ root.innerHTML = '<p class="empty-note">ยังไม่มีเซิร์ฟเวอร์เก่าที่มีประวัติ</p>'; return; }
    var visible = visibleRetiredServerIds();
    root.innerHTML = candidates.map(function(id){
      var on = visible.indexOf(id)!==-1;
      var sv = serverRateById(id);
      return '<button type="button" class="share-chip'+(on?' on':'')+'" data-retired-server-pick="'+id+'">'+(on?'✓ ':'')+escapeHtml(sv?sv.name:id)+'</button>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var chip = e.target.closest('[data-retired-server-pick]');
    if(!chip) return;
    var id = chip.dataset.retiredServerPick;
    var show = !chip.classList.contains('on');
    setRetiredServerVisible(id, show);
    chip.classList.toggle('on', show);
    chip.textContent = (show ? '✓ ' : '') + chip.textContent.replace(/^✓ /, '');
    // ไม่ต้องรีเฟรชหน้าอื่นตรงนี้ — หน้าประวัติ/กราฟ/ฟาร์ม อ่านค่านี้ใหม่เองทุกครั้งที่เข้าไปดู (populateHistoryServerFilter ฯลฯ)
  });
  // ---------- เซิร์ฟเวอร์ที่เล่น: ชิปเลือกได้หลายอัน ใช้ทั้ง popup ตอนสมัคร/ล็อกอินครั้งแรก และหน้าตั้งค่า ----------
  // ปิดให้บริการแล้ว = ไม่โชว์เป็นตัวเลือกใหม่ แต่ถ้าบัญชีนี้มีอยู่แล้วต้องยังเห็น/เอาออกเองได้
  // ✓ สีทอง (var(--warn)) แยกจากสีของชื่อเซิร์ฟ — เก็บชื่อดิบไว้ใน data-server-label เพื่อสลับ ✓
  // เข้า/ออกตอนคลิกโดยไม่ต้องแกะ textContent เดิม (กันเผลอทำ HTML ของ span เพี้ยน)
  function chipLabelHtml(on, label){
    return (on ? '<span class="chip-check-gold">✓</span> ' : '') + escapeHtml(label);
  }
  function renderServerChips(root, selected){
    if(!SERVER_RATES.length){ root.innerHTML = '<p class="empty-note">ยังไม่มีเซิร์ฟเวอร์ในระบบ</p>'; return; }
    var visible = SERVER_RATES.filter(function(s){ return s.active || selected.indexOf(s.id)!==-1; });
    root.innerHTML = visible.map(function(s){
      var on = selected.indexOf(s.id)!==-1;
      var label = s.name+(s.active?'':' (ปิดให้บริการ)');
      return '<button type="button" class="share-chip'+(on?' on':'')+'" data-server-pick="'+s.id+'" data-server-label="'+escapeHtml(label)+'">'+chipLabelHtml(on, label)+'</button>';
    }).join('');
    syncServerPickLimit(root);
  }
  // เลือกได้ไม่เกินโควต้า — พอครบแล้วปิดชิปที่ยังไม่ได้เลือกไว้ก่อน (ฝั่ง DB ก็กันซ้ำอีกชั้น)
  function syncServerPickLimit(root){
    var quota = serverQuota();
    var chips = Array.prototype.slice.call(root.querySelectorAll('[data-server-pick]'));
    var onCount = chips.filter(function(c){ return c.classList.contains('on'); }).length;
    chips.forEach(function(c){
      var full = onCount >= quota && !c.classList.contains('on');
      c.classList.toggle('chip-locked', full);
      c.disabled = full;
      c.title = full ? 'โควต้าเต็ม ('+quota+' เซิร์ฟเวอร์) — ซื้อเพิ่มได้ที่ปุ่ม "+ เพิ่มเซิร์ฟเวอร์" หน้าแรก' : '';
    });
    var hint = root.parentNode && root.parentNode.querySelector('[data-server-quota-hint]');
    if(hint) hint.textContent = 'เลือกได้ '+onCount+'/'+quota+' เซิร์ฟเวอร์';
  }
  function pickedServers(root){
    return Array.prototype.map.call(root.querySelectorAll('.share-chip.on'), function(b){ return b.dataset.serverPick; });
  }
  function updateServersSummary(){
    var el = document.getElementById('stServersSummary');
    var count = (App.profile && App.profile.servers || []).length;
    el.textContent = 'เล่นอยู่ '+count+'/'+serverQuota();
  }
  document.addEventListener('click', function(e){
    var chip = e.target.closest('[data-server-pick]');
    if(!chip) return;
    if(chip.disabled) return;
    var on = chip.classList.toggle('on');
    chip.innerHTML = chipLabelHtml(on, chip.dataset.serverLabel);
    if(chip.parentNode) syncServerPickLimit(chip.parentNode);
  });
  function saveServers(root, errEl, onDone){
    var ids = pickedServers(root);
    if(!ids.length){ if(errEl) errEl.textContent = 'เลือกอย่างน้อย 1 เซิร์ฟเวอร์'; else toast('เลือกอย่างน้อย 1 เซิร์ฟเวอร์'); return; }
    if(errEl) errEl.textContent = '';
    supa.rpc('set_my_servers', { p_servers: ids }).then(function(res){
      if(res.error){ if(errEl) errEl.textContent = 'บันทึกไม่สำเร็จ: '+res.error.message; else toast('บันทึกไม่สำเร็จ: '+res.error.message); return; }
      return refreshProfile().then(onDone);
    });
  }
  function openServerPick(){
    renderServerChips(document.getElementById('serverPickList'), (App.profile && App.profile.servers) || []);
    document.getElementById('serverPickError').textContent = '';
    document.getElementById('serverPickOverlay').hidden = false;
  }
  document.getElementById('serverPickSaveBtn').addEventListener('click', function(){
    saveServers(document.getElementById('serverPickList'), document.getElementById('serverPickError'), function(){
      document.getElementById('serverPickOverlay').hidden = true;
      updateServersSummary();
      // เหมือนปุ่มบันทึกในหน้าตั้งค่า: การ์ดราคา/ชิปประกาศ/เซิร์ฟของกล่องซื้อ-ขาย ตามเซิร์ฟที่เพิ่งเลือกทันที
      // (เดิมยังเป็นเซิร์ฟเริ่มต้นเดิม รายการซื้อ-ขายไปลงเซิร์ฟที่ผู้ใช้ไม่ได้เลือก)
      pruneServerSelections(true);
      renderAll();
      toast('บันทึกเซิร์ฟเวอร์ที่เล่นแล้ว');
    });
  });
  document.getElementById('stSaveServers').addEventListener('click', function(){
    saveServers(document.getElementById('stServerList'), null, function(){
      // เซิร์ฟที่เล่นเปลี่ยน = ทุก dropdown เลือกเซิร์ฟต้องอัปเดตตามทันที ไม่ต้องรีเฟรชหน้า
      pruneServerSelections(true);
      renderSettingsPage();
      renderAll();
      toast('บันทึกเซิร์ฟเวอร์ที่เล่นแล้ว');
    });
  });
  document.getElementById('stAddServerSlotBtn').addEventListener('click', function(){ buyServerSlotFlow(); });
  function loadTopupHistory(){
    var root = document.getElementById('stTopupList'), sum = document.getElementById('stTopupSummary'), moreWrap = document.getElementById('stTopupMoreWrap');
    root.innerHTML = '<p class="admin-topup-empty">กำลังโหลด...</p>'; sum.textContent = ''; moreWrap.hidden = true;
    if(!App.session || !App.session.id){ root.innerHTML = '<p class="admin-topup-empty">กรุณาเข้าสู่ระบบ</p>'; return; }
    supa.from('topup_transactions').select('id, requested_amount, received_amount, points, status, created_at')
      .eq('user_id', App.session.id).order('created_at', { ascending:false }).then(function(res){
        if(res.error){ root.innerHTML = '<p class="admin-topup-empty">โหลดไม่สำเร็จ: '+escapeHtml(res.error.message)+'</p>'; return; }
        var rows = res.data || [];
        if(!rows.length){ root.innerHTML = '<p class="admin-topup-empty">ยังไม่เคยเติมแต้ม</p>'; return; }
        var credited = rows.filter(function(r){ return r.status==='credited'; });
        sum.textContent = 'สำเร็จ '+credited.length+' ครั้ง · รวม '+fmtNum(credited.reduce(function(s,r){ return s+(r.points||0); }, 0))+' แต้ม';
        var shown = stHistExpanded.topup ? rows : rows.slice(0, HIST_PAGE);
        root.innerHTML = shown.map(function(r){
          var st = TOPUP_STATUS[r.status] || [r.status || '-', 'neutral'];
          var amount = r.status==='credited' && r.received_amount!=null ? r.received_amount : r.requested_amount;
          return '<div class="settings-row"><div class="settings-row-main">'+
            '<div class="settings-row-title">'+fmtNum(amount||0)+' บาท · +'+fmtNum(r.points||0)+' แต้ม</div>'+
            '<div class="settings-row-meta">'+fmtDateTime(new Date(r.created_at).getTime())+'</div></div>'+
            '<span class="membership-pill '+st[1]+'">'+st[0]+'</span></div>';
        }).join('');
        if(rows.length > HIST_PAGE){
          moreWrap.hidden = false;
          document.getElementById('stTopupMore').textContent = stHistExpanded.topup ? 'ย่อ' : 'ดูทั้งหมด ('+rows.length+')';
        }
      });
  }
  function loadPurchaseHistory(){
    var root = document.getElementById('stPurchaseList'), sum = document.getElementById('stPurchaseSummary'), moreWrap = document.getElementById('stPurchaseMoreWrap');
    root.innerHTML = '<p class="admin-topup-empty">กำลังโหลด...</p>'; sum.textContent = ''; moreWrap.hidden = true;
    // promo_code / discount_points = โค้ดส่วนลดที่ใช้ตอนซื้อ (ถ้าฐานข้อมูลยังไม่มีคอลัมน์นี้ ถอยไปอ่านแบบเดิม)
    var purchaseCols = 'id, plan_name, cycle, points_spent, days_added, expires_after, created_at';
    function fetchPurchases(withCode){
      return supa.from('package_purchases').select(purchaseCols+(withCode ? ', promo_code, discount_points' : ''))
        .eq('user_id', App.session.id).order('created_at', { ascending:false });
    }
    fetchPurchases(true).then(function(res){ return (res.error && res.error.code==='42703') ? fetchPurchases(false) : res; })
      .then(function(res){
        if(res.error){ root.innerHTML = '<p class="admin-topup-empty">โหลดไม่สำเร็จ: '+escapeHtml(res.error.message)+'</p>'; return; }
        var rows = res.data || [];
        if(!rows.length){ root.innerHTML = '<p class="admin-topup-empty">ยังไม่เคยซื้อแพ็กเกจ</p>'; return; }
        sum.textContent = rows.length+' รายการ · ใช้ไป '+fmtNum(rows.reduce(function(s,r){ return s+(r.points_spent||0); }, 0))+' แต้ม';
        var shown = stHistExpanded.purchase ? rows : rows.slice(0, HIST_PAGE);
        root.innerHTML = shown.map(function(r){
          return '<div class="settings-row"><div class="settings-row-main">'+
            '<div class="settings-row-title">'+r.plan_name+' <span class="membership-pill neutral">'+(r.cycle==='yearly' ? 'รายปี' : 'รายเดือน')+' +'+r.days_added+' วัน</span></div>'+
            '<div class="settings-row-meta">'+fmtDateTime(new Date(r.created_at).getTime())+' · ใช้งานได้ถึง '+fmtDate(new Date(r.expires_after).getTime())+
              (r.promo_code ? ' · โค้ดส่วนลด '+escapeHtml(r.promo_code)+(r.discount_points ? ' (−'+fmtNum(r.discount_points)+' แต้ม)' : '') : '')+'</div></div>'+
            '<b class="settings-row-amt">-'+fmtNum(r.points_spent)+' แต้ม</b></div>';
        }).join('');
        if(rows.length > HIST_PAGE){
          moreWrap.hidden = false;
          document.getElementById('stPurchaseMore').textContent = stHistExpanded.purchase ? 'ย่อ' : 'ดูทั้งหมด ('+rows.length+')';
        }
      });
  }
  // ประวัติการใช้แต้ม: ทุกครั้งที่แต้มเปลี่ยน (เติม/ซื้อแพ็กเกจ/ที่นั่งปาร์ตี้/ช่องเซิร์ฟเวอร์/ลงประกาศ/แอดมินปรับ) ฐานข้อมูลบันทึกให้เอง
  var POINTS_REASON = {
    topup:'เติมแต้ม (QR PromptPay)', slip_topup:'เติมแต้ม (สลิป)', admin_confirm_topup:'เติมแต้ม (แอดมินยืนยันรับเงิน)',
    admin_grant:'แอดมินเติมแต้มให้', admin_reverse:'แอดมินยกเลิกรายการเติมเงิน', admin_deduct:'แอดมินหักแต้ม',
    plan_purchase:'ซื้อแพ็กเกจ', server_slot:'ซื้อช่องเซิร์ฟเวอร์เพิ่ม', party_slot:'เพิ่มสมาชิกปาร์ตี้',
    announcement:'ลงประกาศรับ M', spend:'ใช้แต้ม', promo_code:'แลกโค้ดโปรโมชัน', other:'ปรับแต้ม'
  };
  function loadPointsHistory(){
    var root = document.getElementById('stPointsList'), sum = document.getElementById('stPointsSummary'), moreWrap = document.getElementById('stPointsMoreWrap');
    root.innerHTML = '<p class="admin-topup-empty">กำลังโหลด...</p>'; sum.textContent = ''; moreWrap.hidden = true;
    if(!App.session || !App.session.id){ root.innerHTML = '<p class="admin-topup-empty">กรุณาเข้าสู่ระบบ</p>'; return; }
    supa.from('points_ledger').select('id, delta, balance_after, reason, detail, created_at')
      .eq('user_id', App.session.id).order('created_at', { ascending:false }).limit(200).then(function(res){
        if(res.error){ root.innerHTML = '<p class="admin-topup-empty">โหลดไม่สำเร็จ: '+escapeHtml(res.error.message)+'</p>'; return; }
        var rows = res.data || [];
        if(!rows.length){ root.innerHTML = '<p class="admin-topup-empty">ยังไม่มีรายการเปลี่ยนแปลงแต้ม (เริ่มบันทึกตั้งแต่เปิดระบบนี้)</p>'; return; }
        sum.textContent = 'รายการล่าสุด '+fmtNum(rows.length)+' รายการ · แต้มคงเหลือหลังรายการล่าสุด '+fmtNum(rows[0].balance_after)+' แต้ม';
        var shown = stHistExpanded.points ? rows : rows.slice(0, HIST_PAGE);
        root.innerHTML = shown.map(function(r){
          var plus = r.delta > 0;
          var amtHtml = r.delta === 0 ? '' : '<b class="settings-row-amt" style="color:var(--'+(plus?'success':'danger')+')">'+(plus?'+':'')+fmtNum(r.delta)+' แต้ม</b>';
          return '<div class="settings-row"><div class="settings-row-main">'+
            '<div class="settings-row-title">'+escapeHtml(r.detail || POINTS_REASON[r.reason] || POINTS_REASON.other)+'</div>'+
            '<div class="settings-row-meta">'+fmtDateTime(new Date(r.created_at).getTime())+' · คงเหลือ '+fmtNum(r.balance_after)+' แต้ม</div></div>'+
            amtHtml+'</div>';
        }).join('');
        if(rows.length > HIST_PAGE){
          moreWrap.hidden = false;
          document.getElementById('stPointsMore').textContent = stHistExpanded.points ? 'ย่อ' : 'ดูทั้งหมด ('+rows.length+')';
        }
      });
  }
  // โค้ดโปรโมชันแบบแจกแพ็กเกจ: plan_key ว่าง = โค้ดรุ่นแรกที่แจกได้แค่ 4 in 1
  function promoPlanName(key){
    return ({ all:'4 in 1', bundle:'3 in 1', timers:'จับเวลาบอส', accountItems:'2 in 1', farm:'1 in 1' })[key || 'all'] || '4 in 1';
  }
  function loadPromoHistory(){
    var root = document.getElementById('stPromoHistList'), sum = document.getElementById('stPromoHistSummary'), moreWrap = document.getElementById('stPromoHistMoreWrap');
    root.innerHTML = '<p class="admin-topup-empty">กำลังโหลด...</p>'; sum.textContent = ''; moreWrap.hidden = true;
    if(!App.session || !App.session.id){ root.innerHTML = '<p class="admin-topup-empty">กรุณาเข้าสู่ระบบ</p>'; return; }
    supa.rpc('list_my_promo_redemptions').then(function(res){
      if(res.error){ root.innerHTML = '<p class="admin-topup-empty">โหลดไม่สำเร็จ: '+escapeHtml(res.error.message)+'</p>'; return; }
      var rows = res.data || [];
      if(!rows.length){ root.innerHTML = '<p class="admin-topup-empty">ยังไม่เคยใช้โค้ดโปรโมชัน</p>'; return; }
      sum.textContent = 'ใช้ไปแล้วทั้งหมด '+fmtNum(rows.length)+' โค้ด';
      var shown = stHistExpanded.promo ? rows : rows.slice(0, HIST_PAGE);
      root.innerHTML = shown.map(function(r){
        // โค้ดส่วนลด: plan_key ว่าง = ใช้ได้ทุกแพ็กเกจ (ใช้ไปแล้วตอนซื้อแพ็กเกจ)
        var amtHtml = r.reward_type==='plan_days'
          ? '<b class="settings-row-amt" style="color:#f3d48e">'+promoPlanName(r.plan_key)+' +'+fmtNum(r.plan_days)+' วัน</b>'
          : r.reward_type==='discount'
          ? '<b class="settings-row-amt" style="color:var(--accent)">ส่วนลด '+fmtNum(r.discount_percent)+'%'+(r.plan_key ? ' · '+promoPlanName(r.plan_key) : '')+'</b>'
          : '<b class="settings-row-amt" style="color:var(--success)">+'+fmtNum(r.points)+' แต้ม</b>';
        return '<div class="settings-row"><div class="settings-row-main">'+
          '<div class="settings-row-title">'+escapeHtml(r.code)+'</div>'+
          '<div class="settings-row-meta">'+fmtDateTime(new Date(r.redeemed_at).getTime())+'</div></div>'+
          amtHtml+'</div>';
      }).join('');
      if(rows.length > HIST_PAGE){
        moreWrap.hidden = false;
        document.getElementById('stPromoHistMore').textContent = stHistExpanded.promo ? 'ย่อ' : 'ดูทั้งหมด ('+rows.length+')';
      }
    });
  }
  document.getElementById('stTopupMore').addEventListener('click', function(){ stHistExpanded.topup = !stHistExpanded.topup; loadTopupHistory(); });
  document.getElementById('stPurchaseMore').addEventListener('click', function(){ stHistExpanded.purchase = !stHistExpanded.purchase; loadPurchaseHistory(); });
  document.getElementById('stPointsMore').addEventListener('click', function(){ stHistExpanded.points = !stHistExpanded.points; loadPointsHistory(); });
  document.getElementById('stPromoHistMore').addEventListener('click', function(){ stHistExpanded.promo = !stHistExpanded.promo; loadPromoHistory(); });
  var ST_HIST_TABS = {
    topup:['ประวัติการเติมแต้ม','sthtabTopup','stHistTopup'],
    purchase:['ประวัติการซื้อแพ็กเกจ','sthtabPurchase','stHistPurchase'],
    points:['ประวัติการใช้แต้ม','sthtabPoints','stHistPoints'],
    promo:['ประวัติการใช้โค้ดโปรโมชัน','sthtabPromo','stHistPromo']
  };
  function setStHistTab(tab){
    document.getElementById('stHistoryTitle').textContent = ST_HIST_TABS[tab][0];
    Object.keys(ST_HIST_TABS).forEach(function(k){
      document.getElementById(ST_HIST_TABS[k][1]).className = k===tab ? 'active' : '';
      document.getElementById(ST_HIST_TABS[k][2]).hidden = k!==tab;
    });
  }
  Object.keys(ST_HIST_TABS).forEach(function(k){
    document.getElementById(ST_HIST_TABS[k][1]).addEventListener('click', function(){ setStHistTab(k); });
  });
  var settingsBusy = false;
  // ต้องขึ้นต้นด้วย facebook.com หรือ fb.com เท่านั้น (มี/ไม่มี http(s):// หรือ www./m. นำหน้าก็ได้)
  // ตรวจซ้ำอีกชั้นฝั่ง DB ใน set_my_facebook_url() อยู่แล้ว อันนี้แค่เตือนไวๆ ก่อนส่ง
  var FB_URL_RE = /^(https?:\/\/)?(www\.|m\.)?(facebook\.com|fb\.com)\/.+/i;
  document.getElementById('stSaveProfile').addEventListener('click', function(){
    if(settingsBusy) return;
    var name = document.getElementById('stDisplayName').value.trim();
    var birthField = document.getElementById('stBirthField');
    var birth = birthField.hidden ? '' : document.getElementById('stBirthInput').value;
    var fbUrl = document.getElementById('stFacebookUrl').value.trim();
    if(!name){ toast('กรอกชื่อที่ใช้แสดง'); return; }
    if(/[<>]/.test(name)){ toast('ชื่อที่ใช้แสดงห้ามมีเครื่องหมาย < หรือ >'); return; }
    if(birth){ var bErr = birthDateError(birth); if(bErr){ toast(bErr); return; } }
    if(fbUrl && !FB_URL_RE.test(fbUrl)){ toast('ลิงก์ Facebook ต้องขึ้นต้นด้วย facebook.com หรือ fb.com เท่านั้น'); return; }
    var go = function(){
      settingsBusy = true;
      Promise.all([
        supa.rpc('update_my_profile', { p_display_name: name, p_birth_date: birth || null }),
        supa.rpc('set_my_facebook_url', { p_url: fbUrl || null })
      ]).then(function(results){
        settingsBusy = false;
        var failedRes = results.filter(function(r){ return r.error; })[0];
        if(failedRes){ toast('บันทึกไม่สำเร็จ: '+failedRes.error.message); return; }
        return refreshProfile().then(function(){ renderSettingsPage(); toast('บันทึกข้อมูลแล้ว'); });
      });
    };
    if(birth) showConfirm('ยืนยันวันเกิด '+fmtFullDate(birth+'T00:00:00')+'? บันทึกแล้วแก้ไขไม่ได้อีก', go); else go();
  });
  var promoCodeBusy = false;
  document.getElementById('stPromoCodeBtn').addEventListener('click', function(){
    if(promoCodeBusy) return;
    var input = document.getElementById('stPromoCodeInput');
    var errEl = document.getElementById('stPromoCodeError');
    var code = input.value.trim();
    errEl.textContent = '';
    if(!code){ errEl.textContent = 'กรุณากรอกโค้ด'; return; }
    promoCodeBusy = true;
    supa.rpc('redeem_promo_code', { p_code: code }).then(function(res){
      promoCodeBusy = false;
      if(res.error){ errEl.textContent = res.error.message; return; }
      input.value = '';
      var data = res.data || {};
      refreshProfile().then(function(){
        // แท็บประวัติโค้ด/ประวัติแต้มในหน้าเดียวกันต้องเห็นรายการที่เพิ่งใช้ทันที
        // (ไม่ใช้ renderSettingsPage — ตัวนั้นเขียนช่องชื่อ/ลิงก์ Facebook ทับจากโปรไฟล์ ของที่พิมพ์ค้างไว้หาย)
        loadPromoHistory(); loadPointsHistory();
        if(data.reward_type === 'plan_days'){
          toast('ใช้โค้ดสำเร็จ ได้รับแพ็กเกจ '+promoPlanName(data.plan_key)+' เพิ่ม '+fmtNum(data.plan_days)+' วัน');
        } else {
          toast('ใช้โค้ดสำเร็จ ได้รับ '+fmtNum(data.points)+' แต้ม');
        }
      });
    });
  });
  // ---------- แจ้งเตือนบอสเข้า Discord (ตั้งค่า) ----------
  // เซิร์ฟเวอร์เป็นคนส่ง (pg_cron ทุก 1 นาที ดู migration 20260926000300_discord_boss_alerts.sql) — หน้านี้แค่ตั้งค่า
  // ลิงก์ Webhook ส่งไปเก็บครั้งเดียว ไม่ถูกส่งกลับมาเต็มๆ: ช่องว่าง = ใช้ลิงก์เดิม
  var DISCORD_WEBHOOK_RE = /^https:\/\/((ptb|canary)\.)?discord(app)?\.com\/api\/webhooks\/[0-9]{15,25}\/[A-Za-z0-9_-]{20,200}$/;
  var discordBusy = false;
  function renderDiscordAlert(d){
    d = d || {};
    var configured = !!d.configured, hasPlan = !!d.has_plan;
    var st = document.getElementById('stDiscordStatus');
    var viewingParty = !!(App.session && App.viewingHostId && App.viewingHostId !== App.session.id);
    st.textContent = (viewingParty ? 'ของฉัน: ' : '') + (configured ? (d.enabled ? 'เปิดอยู่' : 'ปิดอยู่') : 'ยังไม่ได้ตั้ง');
    st.className = 'settings-discord-status' + (configured && d.enabled ? ' on' : '');
    document.getElementById('stDiscordLocked').hidden = hasPlan;
    document.querySelectorAll('#stDiscordForm input, #stDiscordForm select').forEach(function(el){ el.disabled = !hasPlan; });
    // ตั้งไว้แล้ว = โชว์ลิงก์แบบซ่อนรหัสค้างในช่อง (คลิกช่องเพื่อวางลิงก์ใหม่ · ปล่อยว่างแล้วคลิกออก = กลับเป็นลิงก์เดิม)
    var url = document.getElementById('stDiscordWebhook');
    url.dataset.saved = configured ? '✓ '+(d.webhook_hint || 'บันทึกลิงก์แล้ว') : '';
    url.value = url.dataset.saved;
    url.classList.toggle('is-saved', configured);
    url.placeholder = configured ? 'วางลิงก์ใหม่ หรือคลิกออกเพื่อใช้ลิงก์เดิม' : 'https://discord.com/api/webhooks/...';
    var cur = document.getElementById('stDiscordCurrent');
    cur.hidden = !configured;
    cur.textContent = configured ? 'บันทึกลิงก์แล้ว (ซ่อนรหัสไว้เพื่อความปลอดภัย) — คลิกที่ช่องถ้าจะเปลี่ยนลิงก์' : '';
    document.getElementById('stDiscordLead').value = String(d.lead_minutes == null ? 3 : d.lead_minutes); // 0 = ตอนบอสเกิด
    document.getElementById('stDiscordMention').value = d.mention || 'none';
    document.getElementById('stDiscordMentionId').value = d.mention_id || '';
    document.getElementById('stDiscordEnabled').checked = configured ? !!d.enabled : true;
    syncDiscordMentionField();
    document.getElementById('stDiscordSave').disabled = !hasPlan;
    document.getElementById('stDiscordTest').hidden = !configured;
    document.getElementById('stDiscordDelete').hidden = !configured;
    document.getElementById('discordAlertDot').hidden = !(configured && d.enabled);
    document.getElementById('stDiscordPartyNote').hidden = !(App.session && activeOwnerId() !== App.session.id);
  }
  function syncDiscordMentionField(){
    var m = document.getElementById('stDiscordMention').value;
    var field = document.getElementById('stDiscordMentionIdField');
    field.hidden = m!=='user' && m!=='role';
    field.querySelector('label').textContent = m==='role' ? 'Role ID ของยศที่จะแท็ก' : 'Discord ID ของคนที่จะแท็ก';
  }
  // สมาชิกที่ดูรายการบอสของหัวปาร์ตี้: จุดบนปุ่ม + บรรทัดในการ์ด = สถานะของหัวปาร์ตี้ (ฟอร์มยังเป็นของตัวเอง ไว้ใช้ตอนล่าเดี่ยว)
  function renderPartyDiscordStatus(ps){
    var el = document.getElementById('stDiscordHostStatus');
    if(!ps){ el.hidden = true; return; }
    el.hidden = false;
    var on = !!ps.enabled && !ps.error;
    el.className = 'settings-discord-host' + (on ? ' on' : '');
    el.textContent = ps.error ? 'ดูสถานะแจ้งเตือนของหัวปาร์ตี้ไม่ได้ในตอนนี้'
      : on ? 'หัวปาร์ตี้เปิดแจ้งเตือน Discord ไว้แล้ว ✓ ('+(ps.lead_minutes===0 ? 'แจ้งตอนบอสเกิด' : 'แจ้งก่อนบอสเกิด '+ps.lead_minutes+' นาที')+')'+' เข้าร่วม Discord กับหัวปาร์ตี้เพื่อรับการแจ้งเตือนแบบกลุ่ม'
      : 'หัวปาร์ตี้ยังไม่ได้เปิดแจ้งเตือน Discord';
    document.getElementById('discordAlertDot').hidden = !on;
  }
  function loadDiscordAlert(){
    var errEl = document.getElementById('stDiscordError');
    errEl.textContent = '';
    if(!App.session || !App.session.id) return;
    var host = (App.viewingHostId && App.viewingHostId !== App.session.id && !isPartyLocked()) ? App.viewingHostId : null;
    Promise.all([
      supa.rpc('get_my_discord_alert'),
      host ? supa.rpc('party_discord_alert_status', { p_host: host }) : Promise.resolve(null)
    ]).then(function(r){
      var res = r[0], ps = r[1];
      if(res.error){ errEl.textContent = 'โหลดการตั้งค่าไม่สำเร็จ: '+res.error.message; return; }
      renderDiscordAlert(res.data);
      renderPartyDiscordStatus(host ? (ps && !ps.error ? ps.data : { error:true }) : null);
    });
  }
  document.getElementById('stDiscordMention').addEventListener('change', syncDiscordMentionField);
  document.getElementById('stDiscordWebhook').addEventListener('focus', function(){
    if(this.dataset.saved && this.value === this.dataset.saved){ this.value = ''; this.classList.remove('is-saved'); }
  });
  document.getElementById('stDiscordWebhook').addEventListener('blur', function(){
    if(this.dataset.saved && !this.value.trim()){ this.value = this.dataset.saved; this.classList.add('is-saved'); }
  });
  document.getElementById('discordAlertToggle').addEventListener('click', function(){
    var card = document.getElementById('stDiscordCard');
    card.hidden = !card.hidden;
    this.setAttribute('aria-expanded', card.hidden ? 'false' : 'true');
    this.classList.toggle('active', !card.hidden);
    if(!card.hidden) loadDiscordAlert();
  });
  document.getElementById('stDiscordSave').addEventListener('click', function(){
    if(discordBusy) return;
    var errEl = document.getElementById('stDiscordError');
    errEl.textContent = '';
    var urlInput = document.getElementById('stDiscordWebhook');
    var url = urlInput.value.trim();
    if(urlInput.dataset.saved && url === urlInput.dataset.saved) url = ''; // ไม่ได้แตะช่อง = ใช้ลิงก์เดิม
    var mention = document.getElementById('stDiscordMention').value;
    var mentionId = document.getElementById('stDiscordMentionId').value.replace(/[^0-9]/g, '');
    if(url && !DISCORD_WEBHOOK_RE.test(url)){ errEl.textContent = 'ลิงก์ Webhook ไม่ถูกต้อง — ต้องขึ้นต้นด้วย https://discord.com/api/webhooks/'; return; }
    if((mention==='user' || mention==='role') && (mentionId.length<15 || mentionId.length>25)){ errEl.textContent = 'กรอก Discord ID ของคนหรือยศที่จะแท็ก (ตัวเลข 17–20 หลัก)'; return; }
    discordBusy = true;
    supa.rpc('save_my_discord_alert', {
      p_webhook_url: url || null,
      p_enabled: document.getElementById('stDiscordEnabled').checked,
      p_lead_minutes: Number(document.getElementById('stDiscordLead').value),
      p_mention: mention,
      p_mention_id: (mention==='user' || mention==='role') ? mentionId : null
    }).then(function(res){
      discordBusy = false;
      if(res.error){ errEl.textContent = res.error.message; return; }
      renderDiscordAlert(res.data);
      toast(url ? 'บันทึกแล้ว — กด "ส่งข้อความทดสอบ" เพื่อเช็คว่าเข้าห้อง Discord' : 'บันทึกการแจ้งเตือน Discord แล้ว');
    });
  });
  document.getElementById('stDiscordTest').addEventListener('click', function(){
    if(discordBusy) return;
    var errEl = document.getElementById('stDiscordError');
    errEl.textContent = '';
    discordBusy = true;
    supa.rpc('test_my_discord_alert').then(function(res){
      if(res.error){ discordBusy = false; errEl.textContent = res.error.message; return; }
      toast('กำลังส่งข้อความทดสอบ...');
      var tries = 0;
      (function check(){
        setTimeout(function(){
          supa.rpc('check_my_discord_test').then(function(r){
            var s = (r.data || {}).status;
            if(!r.error && s==='pending' && ++tries<4) return check();
            discordBusy = false;
            if(r.error){ errEl.textContent = 'ตรวจผลการส่งไม่สำเร็จ: '+r.error.message; return; }
            if(s==='ok'){ toast('ส่งถึง Discord แล้ว — ดูในห้องได้เลย'); return; }
            if(s==='failed'){
              var code = (r.data || {}).code;
              errEl.textContent = (code===401 || code===404)
                ? 'Discord ไม่รับข้อความ — ลิงก์ Webhook ถูกลบหรือไม่ถูกต้อง ลองสร้างใหม่แล้วบันทึกอีกครั้ง'
                : 'ส่งไม่สำเร็จ'+(code ? ' (Discord ตอบกลับ '+code+')' : ' (เชื่อมต่อไม่ได้)')+' ลองใหม่อีกครั้ง';
              return;
            }
            toast('ยังไม่ได้ผลการส่ง — ลองดูในห้อง Discord');
          });
        }, 1500);
      })();
    });
  });
  document.getElementById('stDiscordDelete').addEventListener('click', function(){
    if(discordBusy) return;
    showConfirm('ลบการตั้งค่าแจ้งเตือน Discord?<br>จะไม่มีข้อความเตือนบอสส่งเข้าห้องนั้นอีก (Webhook ใน Discord ยังอยู่ ลบเองได้ที่ Edit Channel → Integrations)', function(){
      discordBusy = true;
      supa.rpc('delete_my_discord_alert').then(function(res){
        discordBusy = false;
        if(res.error){ document.getElementById('stDiscordError').textContent = res.error.message; return; }
        toast('ลบการตั้งค่าแจ้งเตือน Discord แล้ว');
        loadDiscordAlert();
      });
    });
  });
  document.getElementById('stSavePass').addEventListener('click', function(){
    if(settingsBusy) return;
    var oldP = document.getElementById('stPassOld').value, newP = document.getElementById('stPassNew').value, newP2 = document.getElementById('stPassNew2').value;
    if(!oldP || !newP || !newP2){ toast('กรอกรหัสผ่านให้ครบทุกช่อง'); return; }
    if(newP.length < 6){ toast('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร'); return; }
    if(newP !== newP2){ toast('รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน'); return; }
    if(newP === oldP){ toast('รหัสผ่านใหม่ต้องต่างจากรหัสเดิม'); return; }
    settingsBusy = true;
    // เช็ครหัสเดิมที่ฐานข้อมูล (verify_my_password) → เปลี่ยนรหัส → เตะเครื่องอื่นออกตามกติกา 1 เครื่อง
    // เดิมเช็คด้วยการล็อกอินซ้ำ แต่พอเปิด Captcha ใน Supabase การล็อกอินต้องมีกล่อง Captcha ซึ่งหน้านี้ไม่มี
    // (ถ้ายังไม่ได้รัน SQL ติดตั้ง verify_my_password → ใช้วิธีล็อกอินซ้ำแบบเดิมไปก่อน)
    withSkewRetry(function(){ return supa.rpc('verify_my_password', { p_password: oldP }); }).then(function(r){
      if(r.error){
        if(/verify_my_password|PGRST202|Could not find the function/i.test((r.error.message||'')+' '+(r.error.code||''))){
          return supa.auth.signInWithPassword({ email: App.session.email, password: oldP }).then(function(res){
            if(res.error) throw new Error('รหัสผ่านเดิมไม่ถูกต้อง');
          });
        }
        throw new Error(r.error.message);
      }
      var d = r.data || {};
      if(d.error === 'locked') throw new Error('ใส่รหัสเดิมผิดหลายครั้ง กรุณารอ '+Math.max(1, Math.ceil((Number(d.wait_seconds)||60)/60))+' นาทีแล้วลองใหม่');
      if(!d.ok) throw new Error('รหัสผ่านเดิมไม่ถูกต้อง');
    }).then(function(){
      return supa.auth.updateUser({ password: newP });
    }).then(function(res){
      if(res.error) throw new Error(mapAuthError(res.error.message));
      return supa.auth.signOut({ scope: 'others' });
    }).then(function(){
      settingsBusy = false;
      ['stPassOld','stPassNew','stPassNew2'].forEach(function(id){ document.getElementById(id).value = ''; });
      toast('เปลี่ยนรหัสผ่านแล้ว');
    }).catch(function(err){
      settingsBusy = false;
      toast(err.message || String(err));
    });
  });

  // ---------- บัญชีหมดอายุ = โหมดดูอย่างเดียว + แจ้งเตือนก่อนหมดอายุ 3/2/1 วัน ----------
  // แอดมินไม่ติดกติกา · ยังทำได้: เติมแต้ม ซื้อแพ็กเกจ ตั้งค่า ออกจากระบบ และการเปลี่ยนมุมมอง/ตัวกรองทุกอย่าง
  // การเขียนข้อมูลบอส/ประวัติ/ปาร์ตี้ถูกกันซ้ำที่ฐานข้อมูล (is_active()) ส่วนข้อมูลในเครื่อง (นักลงทุน/ฟาร์ม/คลัง) กันที่นี่
  // วันหมดอายุบัญชีตั้งเป็นปี 2099 = ไม่จำกัด (คอลัมน์ profiles.expires_at ห้ามเป็นค่าว่าง จึงใช้วันไกลๆ แทน)
  function isNoExpiry(ts){ return !ts || new Date(ts).getFullYear() >= 2090; }
  function accountDaysLeft(){
    if(!App.profile || !App.profile.expires_at) return null;
    return Math.ceil((new Date(App.profile.expires_at).getTime() - Date.now())/86400000);
  }
  function isExpiredAccount(){
    if(!App.profile || App.profile.role === 'admin' || !App.profile.expires_at) return false;
    return new Date(App.profile.expires_at).getTime() <= Date.now();
  }
  // สิทธิแยกตามแพ็กเกจ (คนละเรื่องกับ isExpiredAccount ด้านบน — นั่นคือ "บัญชีหมดอายุ = อ่าน
  // อย่างเดียวทั้งหมด" ส่วนนี่คือ "บัญชีฟรี (ไม่เคยซื้อแพ็กเกจนี้) = ใช้ได้แต่จำกัดจำนวน/ช่วงเวลา")
  // legacy_unlimited === undefined หมายถึงยังไม่ได้รัน SQL เพิ่มคอลัมน์ — fail open ไม่จำกัดไปก่อน
  function hasBundlePlan(){
    if(!App.profile) return false;
    if(App.profile.role === 'admin' || App.profile.legacy_unlimited === undefined || App.profile.legacy_unlimited) return true;
    return !!(App.profile.plan_bundle_expires_at && new Date(App.profile.plan_bundle_expires_at).getTime() > Date.now());
  }
  function hasTimersPlan(){
    if(!App.profile) return false;
    if(App.profile.role === 'admin' || App.profile.legacy_unlimited === undefined || App.profile.legacy_unlimited) return true;
    return !!(App.profile.plan_timers_expires_at && new Date(App.profile.plan_timers_expires_at).getTime() > Date.now());
  }
  // สมาชิกปาร์ตี้ (ไม่ใช่หัวปาร์ตี้เอง) ที่บัญชีตัวเองไม่มีแพ็กเกจ "จับเวลาบอส" — เพิ่มบอส/กดตายแล้ว/
  // แก้ไข-ลบประวัติไม่ได้ (ดูอย่างเดียว) ต่างจากเดิมที่ยึดสิทธิตามแพ็กเกจของหัวปาร์ตี้ล้วนๆ — หัวปาร์ตี้
  // เองไม่โดนกฎนี้ ยึดแพ็กเกจของตัวเองตามปกติ (ฝั่งเซิร์ฟเวอร์บังคับจริงด้วย ดู add_boss_capped/record_kill/
  // kill_items_write/kills_party_delete — จุดนี้แค่กันไม่ให้กดง่ายๆ ฝั่งหน้าเว็บ)
  function isFreePartyMember(){ return !!App.viewingHostId && !hasTimersPlan(); }
  function hasScopedPlan(feature){
    if(hasBundlePlan()) return true;
    var expiry = App.profile && App.profile.feature_expiries && App.profile.feature_expiries[feature];
    return !!(expiry && new Date(expiry).getTime()>Date.now());
  }
  function hasFarmPlan(){ return hasScopedPlan('farm'); }
  function hasTradePlan(){ return hasScopedPlan('accountItems'); }
  // สิ่งที่ยังกดได้ตอนหมดอายุ (นอกจากนี้ = ทำรายการ → กัน)
  var RO_ALLOW = [
    '#expiryOverlay', '#expiryBanner', '#serverPickOverlay', '#topupOverlay', '#confirmOverlay', '#farmOcHintOverlay', '#farmRateRequiredOverlay', '#mrRateRequiredOverlay', '#forgotPasswordOverlay', '#recoveryPasswordOverlay',
    '.rail', '.util-bar', '#view-pricing', '#view-settings', '#view-admin',
    // ดูอย่างเดียว: วิธีใช้ทุกหน้า + ปุ่มลัดไปหน้าอื่นบนหน้าบัญชีนักลงทุน
    '[data-howto]', '#howtoOverlay', '[data-dashboard-page]',
    // ประวัติการล่า: เปลี่ยนแท็บ/ตัวกรอง/ปิดได้ แต่ลบ/หาร/ขาย/เก็บไว้ไม่ได้
    '.slideover-head', '[data-htab]', '.h-filter', '[data-close-history]', '[data-loot-filter]', '[data-boss-killer]', '[data-history-more]',
    // บัญชีนักลงทุน: กราฟ/ตัวกรอง/ค้นหา/กางการ์ดประวัติ (ไม่รวมฟอร์มรับ-ขาย, ลงประกาศ, แก้/ลบรายการ)
    '#mrChartCategoryToggle', '#mrChartTypeToggle', '#mrChartServerSelect', '#mrChartTimeframeSelect', '#mrSeriesDropdownBtn', '#mrSeriesDropdown', '#mrSeriesChips', '#mrChartLegend',
    '#historyCategoryToggle', '#historyServerFilter', '#mrHistorySearch', '#mrHistoryRange', '#mrItSoldToggle', '.mr-ic-head', '.mr-ic-day-head', '.mr-rate-hover', '.mr-edited-hover', '.mr-history-pager',
    '#tickerServerChips', '#rateChips',
    // รูปไอเทม: กดไอคอนดูรูปในประวัติ/คลังได้ (แนบ/เปลี่ยน/เอารูปออกในฟอร์ม = ทำรายการ → กัน)
    '.item-img-ico', '#itemImageLightbox',
    // ยอดนักฟาร์ม: เปลี่ยนเซิร์ฟเวอร์/หน่วย/ช่วงเวลา/กราฟ/หน้าประวัติ (ไม่รวมฟอร์มบันทึก, ต้นทุน, เรท, แก้/ลบ)
    '#farmServerSelect', '#farmUnitToggle', '#farmChartTypeToggle', '#farmTimeframeSelect', '#farmSeriesDropdownBtn', '#farmSeriesDropdown', '#farmSeriesChips', '#farmChartLegend',
    '#farmHistoryRange', '#farmHistoryPagination', '[data-farm-day-toggle]', '.farm-cost-hover', '.farm-profit-hover', '.farm-income-hover',
    // จับเวลาบอส: เปิดปาร์ตี้ดู/เปิดประวัติ/พิมพ์ค้นหาได้ (เลือกผลค้นหา = เพิ่มบอส → กัน)
    '#partyPanelToggle', '[data-open-history]', '#searchInput', '#bossSoundControl', '#discordAlertToggle',
    // คลังไอเทม: ดูตามระดับ/เปลี่ยนเซิร์ฟเวอร์
    '[data-view-tier]', '#itemsServerSelect', '#itemsServerPicker'
  ].join(',');
  function roAllowed(target){
    if(!target || !target.closest) return true;
    if(document.getElementById('appScreen').hidden) return true;
    return !!target.closest(RO_ALLOW);
  }
  var roNoticeAt = 0;
  function roNotice(){
    var now = Date.now();
    if(now - roNoticeAt < 2500) return;
    roNoticeAt = now;
    toast('บัญชีหมดอายุแล้ว ดูข้อมูลได้อย่างเดียว — สมัครแพ็กเกจเพื่อใช้งานต่อ');
  }
  function roBlock(e){
    if(!isExpiredAccount() || roAllowed(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    roNotice();
  }
  // ดักตั้งแต่ชั้น document (capture) ก่อนถึง handler ของแต่ละปุ่ม: คลิก/ลาก/เปลี่ยนค่า/พิมพ์
  ['click','dragstart','drop','change','input','submit'].forEach(function(ev){ document.addEventListener(ev, roBlock, true); });
  document.addEventListener('mousedown', function(e){ // กันเปิด dropdown ของ select ที่ใช้ไม่ได้
    if(isExpiredAccount() && e.target && e.target.tagName === 'SELECT' && !roAllowed(e.target)){ e.preventDefault(); roNotice(); }
  }, true);
  document.addEventListener('focus', function(e){ // ช่องกรอกที่ใช้ไม่ได้: โฟกัสไม่ได้ พิมพ์ไม่ได้ (capture ดักก่อน handler ของช่องนั้นเอง)
    var t = e.target;
    if(!isExpiredAccount() || !t || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || roAllowed(t)) return;
    e.stopImmediatePropagation();
    setTimeout(function(){ t.blur(); }, 0); // blur ทันทีในจังหวะ focus ไม่มีผล ต้องรอให้ focus จบก่อน
    roNotice();
  }, true);
  document.addEventListener('keydown', function(e){
    if(isExpiredAccount() && e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && !roAllowed(e.target) && e.key !== 'Tab' && e.key !== 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // ---------- โหมดผู้เยี่ยมชม (ยังไม่ล็อกอิน): ดูได้เฉพาะที่ระบุไว้ ที่เหลือกดแล้วเด้ง popup login ทันที ----------
  // GUEST_ALLOW = ตัวฟอร์มล็อกอิน/สมัคร · GUEST_VIEW_ALLOW = ที่ผู้เยี่ยมชมกดดูได้: เมนูซ้ายทุกหน้า (ยกเว้นตั้งค่า),
  // สลับรายเดือน/รายปี + ดูรายละเอียดแพ็กในหน้าเติมแพ็กเกจ, ช่องค้นหาบอส, วิธีใช้ · ปุ่มซื้อแพ็กเกจ/บันทึก/เพิ่มบอส/ตัวกรอง ยังเด้งล็อกอิน
  // (เพิ่มรายการที่ให้ผู้เยี่ยมชมกดได้ ต้องเพิ่มที่นี่เท่านั้น — ค่าเริ่มต้นคือกันทั้งหมด)
  var GUEST_ALLOW = '#authModal, #forgotPasswordOverlay, #recoveryPasswordOverlay, #guestLoginBtn, #guestRegisterBtn';
  var GUEST_VIEW_ALLOW = '.rail-btn:not([data-page="settings"]), #pricingCycleToggle, .pricing-details-toggle, #searchInput, .rail-logo-fb, [data-howto], #howtoOverlay';
  function guestBlock(e){
    if(!App.isGuest || e.target.closest(GUEST_ALLOW) || e.target.closest(GUEST_VIEW_ALLOW)) return;
    // ผู้เยี่ยมชมกดซื้อแพ็กเกจ (ถูกพาไปล็อกอิน) — นับเป็นขั้น "กดซื้อ" ในเส้นทางการซื้อด้วย
    var guestCta = e.type === 'click' && e.target.closest('.pricing-cta[data-plan-key]');
    if(guestCta) Track.push('buy_click_guest', 'pricing', parseInt(guestCta.dataset.price,10)||0, guestCta.dataset.planKey+':'+guestCta.dataset.cycle);
    e.preventDefault();
    e.stopImmediatePropagation();
    openAuthModal(false);
  }
  ['click','dragstart','drop','change','input','submit'].forEach(function(ev){ document.addEventListener(ev, guestBlock, true); });
  document.addEventListener('mousedown', function(e){
    if(App.isGuest && e.target && e.target.tagName === 'SELECT' && !e.target.closest(GUEST_ALLOW)){ e.preventDefault(); openAuthModal(false); }
  }, true);
  document.addEventListener('focus', function(e){
    var t = e.target;
    if(!App.isGuest || !t || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.closest(GUEST_ALLOW) || t.closest(GUEST_VIEW_ALLOW)) return;
    e.stopImmediatePropagation();
    setTimeout(function(){ t.blur(); }, 0);
    openAuthModal(false);
  }, true);
  document.getElementById('guestLoginBtn').addEventListener('click', function(){ openAuthModal(false); });
  document.getElementById('guestRegisterBtn').addEventListener('click', function(){ openAuthModal(true); });

  function renderExpiryState(){
    var banner = document.getElementById('expiryBanner');
    var expired = isExpiredAccount();
    document.body.classList.toggle('ro-mode', expired);
    var days = accountDaysLeft();
    var bannerBtn = banner.querySelector('[data-go-pricing]');
    if(!App.profile || App.profile.role === 'admin'){ banner.hidden = true; return; }
    if(days !== null){
      var expText = fmtDate(new Date(App.profile.expires_at).getTime());
      if(expired){
        banner.hidden = false; banner.className = 'expiry-banner expired'; bannerBtn.textContent = 'สมัครแพ็กเกจ';
        document.getElementById('expiryBannerText').textContent = 'บัญชีหมดอายุเมื่อ '+expText+' — ตอนนี้ดูข้อมูลได้อย่างเดียว ทำรายการไม่ได้ สมัครแพ็กเกจเพื่อกลับมาใช้งานได้เต็มรูปแบบ';
        return;
      }
      if(days <= 3){
        banner.hidden = false; banner.className = 'expiry-banner soon'; bannerBtn.textContent = 'สมัครแพ็กเกจ';
        document.getElementById('expiryBannerText').textContent = 'เหลืออีก '+days+' วัน บัญชีจะหมดอายุ ('+expText+') — ต่ออายุตอนนี้ วันที่เหลือจะถูกนับต่อ ไม่เสียเปล่า';
        return;
      }
    }
    // วันหมดอายุรวมของบัญชียังไม่ใกล้ (บัญชีใหม่ = 2099) → เช็คแพ็กเกจที่ซื้อไว้แทน
    var soon = packageExpiringSoon();
    // หน้าจับเวลาบอส: แถบในการ์ดปาร์ตี้ (แพ็กใกล้หมด/ปาร์ตี้ถูกล็อก + ปุ่มต่ออายุ) ขึ้นอยู่แล้ว → ไม่โชว์แถบบนสุดซ้ำ เหลือแถบเดียว
    // (หน้าอื่นยังเห็นแถบบนสุดตามเดิม)
    var partyNote = document.getElementById('partyPanelNote');
    if(soon.length && partyNote && !partyNote.hidden && !document.getElementById('view-timers').hidden) soon = [];
    if(soon.length){
      banner.hidden = false; banner.className = 'expiry-banner soon'; bannerBtn.textContent = 'ต่ออายุแพ็กเกจ';
      document.getElementById('expiryBannerText').textContent = 'แพ็กเกจใกล้หมดอายุ: '+soon.map(function(s){ return s.name+' เหลืออีก '+s.days+' วัน'; }).join(' · ')+' — ต่ออายุตอนนี้ วันที่เหลือจะถูกนับต่อ ไม่เสียเปล่า';
    } else banner.hidden = true;
  }

  // ---------- เตือนแพ็กเกจที่ซื้อไว้ ----------
  // แยกจากวันหมดอายุรวมของบัญชีด้านบน (บัญชีใหม่ตั้งเป็น 2099 จึงไม่เคยเข้าเงื่อนไขนั้น)
  //   ใกล้หมด = แพ็กที่เหลือไม่เกิน 3 วัน · ใช้รายการชุดเดียวกับหน้าตั้งค่า (แพ็กเล็กที่แพ็กใหญ่ครอบยาวกว่าไม่นับ)
  //   หมดแล้ว = แพ็กที่หมดภายใน 30 วันที่ผ่านมาและยังไม่ได้ต่อ · แจ้งครั้งเดียวต่อการหมดอายุแต่ละครั้ง (จำในเครื่อง)
  // บัญชีรุ่นเดิม (legacy_unlimited) และแอดมินได้สิทธิไม่จำกัดอยู่แล้ว จึงไม่เตือน
  var PKG_WARN_DAYS = 3, PKG_EXPIRED_WINDOW = 30*86400000;
  function packageReminderApplies(){
    return !!App.profile && !App.isGuest && App.profile.role !== 'admin' && !App.profile.legacy_unlimited;
  }
  function packageExpiringSoon(){
    if(!packageReminderApplies()) return [];
    var now = Date.now();
    return settingsPackageRows(App.profile, now).filter(function(r){ return r.expiry > now; }).map(function(r){
      return { name:r.name, expiry:r.expiry, days:Math.ceil((r.expiry-now)/86400000) };
    }).filter(function(r){ return r.days <= PKG_WARN_DAYS; });
  }
  function packageJustExpired(){
    if(!packageReminderApplies()) return [];
    var now = Date.now(), p = App.profile, sc = p.feature_expiries || {};
    var ts = function(v){ return new Date(v||0).getTime() || 0; };
    var b = ts(p.plan_bundle_expires_at), t = ts(p.plan_timers_expires_at), f = ts(sc.farm), a = ts(sc.accountItems);
    var recent = function(x){ return x > 0 && x <= now && now-x <= PKG_EXPIRED_WINDOW; };
    var out = [];
    if(recent(b) && recent(t) && b === t) out.push({ key:'all', name:'4 in 1 — ครบทั้ง 4 ระบบ', expiry:b });
    else {
      if(recent(b)) out.push({ key:'bundle', name:'3 in 1', expiry:b });
      if(recent(t)) out.push({ key:'timers', name:'จับเวลาบอส', expiry:t });
    }
    // ยอดฟาร์ม / 2 in 1 ที่ยังถูก 3 in 1 ครอบอยู่ = ยังใช้ได้ ไม่ต้องแจ้ง
    if(recent(f) && b <= now) out.push({ key:'farm', name:'1 in 1 — ยอดนักฟาร์ม', expiry:f });
    if(recent(a) && b <= now) out.push({ key:'accountItems', name:'2 in 1 — บัญชีนักลงทุน + คลังไอเทม', expiry:a });
    return out;
  }
  function checkPackageReminder(){
    if(!packageReminderApplies()) return;
    // ป๊อปอัปเตือนบัญชีหมดอายุแสดงอยู่ → รอรอบถัดไป (ยังไม่จดว่าแจ้งแล้ว)
    if(!document.getElementById('expiryOverlay').hidden) return;
    var now = Date.now();
    var soon = packageExpiringSoon();
    var seen = store(App.keys.pkgExpiredSeen, []);
    if(!Array.isArray(seen)) seen = [];
    var gone = packageJustExpired().filter(function(g){ return seen.indexOf(g.key+':'+g.expiry) === -1; });
    var soonStamp = soon.length ? todayKey(now)+':'+soon.map(function(s){ return s.name+'='+s.days; }).join('|') : '';
    var showSoon = soon.length > 0 && store(App.keys.pkgWarn, '') !== soonStamp;
    if(!showSoon && !gone.length) return;
    var parts = [];
    // เป็นหัวปาร์ตี้ที่มีสมาชิก: แพ็ก "จับเวลาบอส" หมด = ปาร์ตี้ถูกล็อกทั้งปาร์ตี้ → บอกในกรอบเด่นกลางป๊อปอัป
    var hostedN = hostedMemberCount(), ownTimersExp = ownTimersExpiry();
    var timersGone = gone.some(function(g){ return g.key === 'timers' || g.key === 'all'; }) && !hasTimersPlan();
    var timersSoon = !!ownTimersExp && Math.ceil((ownTimersExp-now)/86400000) <= PKG_WARN_DAYS;
    if(gone.length){
      parts.push(gone.map(function(g){ return pkgPopItem(g.name, 'หมดอายุแล้วเมื่อ '+fmtDate(g.expiry)); }).join('')+
        (hostedN && timersGone ? pkgPopAlert('danger', 'ปาร์ตี้ของคุณถูกล็อกแล้ว', 'สมาชิก '+hostedN+' คนใช้จับเวลาบอสของปาร์ตี้ไม่ได้ จนกว่าคุณจะต่ออายุ') : '')+
        pkgPopNote('ตอนนี้ใช้สิทธิแบบฟรี ข้อมูลเดิมของคุณไม่ถูกลบ', 'ต่ออายุเมื่อไหร่ก็กลับมาใช้ได้เต็มที่'));
    }
    if(showSoon){
      parts.push(soon.map(function(s){ return pkgPopItem(s.name, 'เหลืออีก '+s.days+' วัน · หมด '+fmtDate(s.expiry)); }).join('')+
        (hostedN && timersSoon ? pkgPopAlert('warn', 'ปาร์ตี้ของคุณจะถูกล็อก',
          (soon.length === 1 ? 'ถ้าแพ็กเกจหมดอายุ' : 'ถ้าแพ็กเกจ "จับเวลาบอส" หมดอายุ')+' สมาชิก '+hostedN+' คนจะใช้จับเวลาบอสของปาร์ตี้ไม่ได้ จนกว่าคุณจะต่ออายุ') : '')+
        pkgPopNote('ต่ออายุตอนนี้ วันที่เหลือจะถูกนับต่อ ไม่เสียเปล่า', 'ถ้าปล่อยให้หมด จะกลับไปใช้สิทธิแบบฟรี'));
    }
    showExpiryPopup(gone.length && showSoon ? 'แจ้งเตือนแพ็กเกจ' : gone.length ? 'แพ็กเกจหมดอายุแล้ว' : 'แพ็กเกจใกล้หมดอายุ',
      parts.join('<span class="pkg-pop-sep"></span>'), false, true);
    if(showSoon) persist(App.keys.pkgWarn, soonStamp);
    if(gone.length) persist(App.keys.pkgExpiredSeen, seen.concat(gone.map(function(g){ return g.key+':'+g.expiry; })).slice(-20));
  }
  // ชิ้นส่วนของป๊อปอัปแพ็กเกจ (ใช้ span ทั้งหมด เพราะกล่องข้อความเป็น <p>) — ข้อความจากผู้ใช้ต้องผ่าน escapeHtml
  function pkgPopItem(name, detail){ return '<span class="pkg-pop-item"><b>'+escapeHtml(name)+'</b><span>'+escapeHtml(detail)+'</span></span>'; }
  function pkgPopAlert(tone, head, body){ return '<span class="pkg-pop-alert is-'+tone+'"><b>⚠ '+escapeHtml(head)+'</b><span>'+escapeHtml(body)+'</span></span>'; }
  function pkgPopNote(line1, line2){ return '<span class="pkg-pop-note">'+escapeHtml(line1)+(line2 ? '<br>'+escapeHtml(line2) : '')+'</span>'; }
  function showExpiryPopup(title, msg, noPricing, html){
    document.getElementById('expiryTitle').textContent = title;
    var msgEl = document.getElementById('expiryMsg');
    msgEl.classList.toggle('is-rich', !!html);
    if(html) msgEl.innerHTML = msg; else msgEl.textContent = msg;
    var ov = document.getElementById('expiryOverlay');
    ov.querySelector('[data-go-pricing]').hidden = !!noPricing;
    ov.querySelector('.confirm-actions [data-expiry-close]:not([data-go-pricing])').textContent = noPricing ? 'รับทราบ' : 'ไว้ก่อน';
    ov.hidden = false;
  }
  // ---------- แพ็กเกจของหัวปาร์ตี้ (ปาร์ตี้ถูกล็อกเมื่อแพ็ก "จับเวลาบอส" ของหัวปาร์ตี้หมดอายุ) ----------
  // จำนวนสมาชิกในปาร์ตี้ที่ฉันเป็นหัว (จาก my_party_status) · วันหมดแพ็ก "จับเวลาบอส" ของฉัน (ไม่จำกัด/หมดแล้ว = null)
  function hostedMemberCount(){ return App.partyStatus && App.partyStatus.role === 'host' ? (Number(App.partyStatus.member_count) || 0) : 0; }
  function ownTimersExpiry(){
    var p = App.profile;
    if(!p || p.role === 'admin' || p.legacy_unlimited === undefined || p.legacy_unlimited) return null;
    var t = new Date(p.plan_timers_expires_at || 0).getTime();
    return t > Date.now() ? t : null;
  }
  // วันหมดแพ็กของหัวปาร์ตี้ที่ฉันเป็นสมาชิก (ยังไม่หมด + ไม่ใช่แบบไม่จำกัด) — ไม่มี = null
  function hostTimersExpiry(){
    var st = App.partyStatus;
    if(!App.viewingHostId || !st || st.role !== 'member' || App.hostHasTimers === false || st.host_unlimited || !st.host_timers_expires_at) return null;
    var t = new Date(st.host_timers_expires_at).getTime();
    return t > Date.now() ? t : null;
  }
  // แถบในการ์ดปาร์ตี้: หัวปาร์ตี้ = ปาร์ตี้ถูกล็อก (แดง) / แพ็กใกล้หมด 3 วัน (เหลือง) · สมาชิก = แพ็กของหัวปาร์ตี้ใกล้หมด (เหลือง)
  var partyNoteHostLocked = null;
  function renderPartyNote(){
    var el = document.getElementById('partyPanelNote'); if(!el) return;
    if(!App.viewingHostId && App.session && !App.isGuest && App.profile){
      var hl = myPartyLockedByHost();
      var flipped = partyNoteHostLocked !== null && hl !== partyNoteHostLocked;
      partyNoteHostLocked = hl;
      if(flipped && !document.getElementById('view-timers').hidden) renderPartyPanel();
    } else partyNoteHostLocked = null;
    var text = '', tone = '', renew = false, now = Date.now();
    if(App.session && App.session.id && !App.isGuest && App.profile){
      if(App.viewingHostId){
        var hx = hostTimersExpiry(), hd = hx ? Math.ceil((hx-now)/86400000) : 0;
        if(hx && hd <= PKG_WARN_DAYS){
          tone = 'soon';
          text = 'แพ็กเกจ "จับเวลาบอส" ของหัวปาร์ตี้ '+(App.viewingHostName||'-')+' เหลืออีก '+hd+' วัน (หมด '+fmtDate(hx)+') — ถ้าไม่ต่ออายุ ปาร์ตี้จะถูกล็อก ทุกคนในปาร์ตี้ใช้จับเวลาบอสของปาร์ตี้ไม่ได้จนกว่าหัวปาร์ตี้จะต่ออายุ';
        }
      } else {
        var n = hostedMemberCount();
        if(n && !hasTimersPlan()){
          tone = 'locked'; renew = true;
          text = 'ปาร์ตี้ถูกล็อก — แพ็กเกจ "จับเวลาบอส" ของคุณหมดอายุ สมาชิก '+n+' คนใช้จับเวลาบอสของปาร์ตี้ไม่ได้จนกว่าคุณจะต่ออายุ';
        } else if(n){
          var ox = ownTimersExpiry(), od = ox ? Math.ceil((ox-now)/86400000) : 0;
          if(ox && od <= PKG_WARN_DAYS){
            tone = 'soon'; renew = true;
            text = 'แพ็กเกจ "จับเวลาบอส" ของคุณเหลืออีก '+od+' วัน (หมด '+fmtDate(ox)+') — ถ้าหมดอายุ ปาร์ตี้ (สมาชิก '+n+' คน) จะถูกล็อกจนกว่าจะต่ออายุ';
          }
        }
      }
    }
    el.hidden = !text;
    el.className = 'party-panel-note'+(tone ? ' is-'+tone : '');
    document.getElementById('partyPanelNoteText').textContent = text;
    document.getElementById('partyPanelNoteBtn').hidden = !renew;
    renderAddPartyBtnState(); // แพ็กเปลี่ยน → ปุ่มเพิ่มเพื่อนกดได้/ไม่ได้ตาม
    if(App.session && App.profile) renderExpiryState(); // แถบในการ์ดปาร์ตี้ขึ้น = ซ่อนแถบบนสุดที่ซ้ำกัน (หน้าจับเวลาบอส)
  }
  document.getElementById('partyPanelNoteBtn').addEventListener('click', function(){ switchPage('pricing'); });
  // ป๊อปอัปเตือนสมาชิก: แพ็กของหัวปาร์ตี้เหลือไม่เกิน 3 วัน — วันละครั้งต่อหัวปาร์ตี้/จำนวนวันที่เหลือ (จำในเครื่อง)
  function checkHostPlanReminder(){
    if(!App.session || App.isGuest || !App.keys || !App.profile) return;
    var hx = hostTimersExpiry(); if(!hx) return;
    var now = Date.now(), d = Math.ceil((hx-now)/86400000);
    if(d > PKG_WARN_DAYS) return;
    // ป๊อปอัปอื่นแสดงอยู่ → รอรอบถัดไป (ยังไม่จดว่าแจ้งแล้ว)
    if(!document.getElementById('expiryOverlay').hidden) return;
    var stamp = todayKey(now)+':'+App.viewingHostId+':'+d;
    if(store(App.keys.hostPlanWarn, '') === stamp) return;
    persist(App.keys.hostPlanWarn, stamp);
    showExpiryPopup('แพ็กเกจหัวปาร์ตี้ใกล้หมดอายุ',
      pkgPopItem('หัวปาร์ตี้ '+(App.viewingHostName||'-'), 'แพ็กเกจ "จับเวลาบอส" เหลืออีก '+d+' วัน · หมด '+fmtDate(hx))+
      pkgPopAlert('warn', 'ถ้าหัวปาร์ตี้ไม่ต่ออายุ ปาร์ตี้จะถูกล็อก', 'ทุกคนในปาร์ตี้ใช้จับเวลาบอสของปาร์ตี้ไม่ได้ จนกว่าหัวปาร์ตี้จะต่ออายุ')+
      pkgPopNote('ข้อมูลบอสและประวัติไม่หาย'), true, true);
  }
  var expiryPopupShownForSession = false;
  // หมดอายุ: popup ทุกครั้งที่เข้าแอป · ใกล้หมด 3/2/1 วัน: popup วันละครั้งต่อบัญชี (จำในเครื่อง)
  function checkExpiryReminder(){
    if(!App.profile || App.profile.role === 'admin') return;
    var days = accountDaysLeft();
    if(days === null) return;
    var expText = fmtDate(new Date(App.profile.expires_at).getTime());
    if(isExpiredAccount()){
      if(expiryPopupShownForSession) return;
      expiryPopupShownForSession = true;
      showExpiryPopup('บัญชีหมดอายุแล้ว', 'บัญชีของคุณหมดอายุเมื่อ '+expText+' ตอนนี้เข้าดูข้อมูลเดิมได้อย่างเดียว ทำรายการใด ๆ ไม่ได้ สมัครแพ็กเกจเพื่อกลับมาใช้งานได้เต็มรูปแบบ');
      return;
    }
    if(days > 3) return;
    var stamp = todayKey(Date.now())+':'+days;
    if(store(App.keys.expiryWarn, '') === stamp) return;
    persist(App.keys.expiryWarn, stamp);
    showExpiryPopup('บัญชีใกล้หมดอายุ', 'เหลืออีก '+days+' วัน บัญชีจะหมดอายุ ('+expText+') ต่ออายุตอนนี้ วันที่เหลือจะถูกนับต่อ ไม่เสียเปล่า ถ้าปล่อยให้หมดอายุจะเข้าดูข้อมูลได้อย่างเดียว');
  }
  document.addEventListener('click', function(e){
    if(e.target.closest('[data-go-pricing]')){ document.getElementById('expiryOverlay').hidden = true; switchPage('pricing'); return; }
    if(e.target.closest('[data-expiry-close]')) document.getElementById('expiryOverlay').hidden = true;
  });
  // เปิดแอปค้างไว้ข้ามวัน: เช็คทุกนาที แถบ/โหมดดูอย่างเดียวจะอัปเดตเอง
  setInterval(function(){ if(App.session && App.profile){ renderExpiryState(); checkExpiryReminder(); checkPackageReminder(); checkHostPlanReminder(); renderPartyNote(); renderPartyLock(); } }, 60000);

  // ---------- อัปเดตแต้ม/แพ็กเกจเบื้องหลัง ----------
  // เดิมโปรไฟล์โหลดใหม่แค่ตอนล็อกอิน/หลังทำรายการเอง — แอดมินยืนยันรายการเติมเงินที่ค้างตรวจ, เติม/หักแต้ม,
  // ยกเลิกรายการ หน้าจอของผู้ใช้คนนั้นไม่รู้จนกว่าจะรีโหลด (เห็นแต้มเก่า กดซื้อแล้วขึ้นแต้มไม่พอ ฯลฯ)
  // ตอนนี้เช็คใหม่ทุก 60 วิ ระหว่างเปิดแท็บดูอยู่ + ทันทีที่กลับมาที่แท็บ (เว้นอย่างน้อย 15 วิ ยกเว้นสั่ง force)
  // สร้างโปรไฟล์ใหม่ให้ครบรวมสิทธิแพ็กย่อย (1 in 1 / 2 in 1) ก่อน แล้วค่อยสลับเข้า App.profile ทีเดียว —
  // ไม่ใช้ refreshProfile() ตรงนี้ เพราะตัวนั้นล้าง feature_expiries ก่อนโหลดเสร็จ ช่วงสั้นๆ นั้นคนที่มีแพ็กย่อย
  // จะถูกมองเป็นบัญชีฟรี ถ้ากดบันทึกพอดีจะโดนลิมิตผิดๆ (ของเดิมเกิดแค่ตอนทำรายการเอง ตัวนี้วิ่งทุกนาทีจึงต้องกัน)
  var profileSyncBusy = false, profileSyncAt = 0;
  function profileSyncKey(p){
    return p ? JSON.stringify([p.points, p.role, p.expires_at, p.legacy_unlimited, p.plan_bundle_expires_at,
                               p.plan_timers_expires_at, p.feature_expiries, p.server_quota, p.servers]) : '';
  }
  function profilePlanKey(p){
    return p ? JSON.stringify([p.role, p.expires_at, p.legacy_unlimited, p.plan_bundle_expires_at, p.plan_timers_expires_at, p.feature_expiries]) : '';
  }
  function syncProfileQuietly(force){
    if(!App.session || !App.session.id || App.isGuest) return Promise.resolve(false);
    if(profileSyncBusy || (!force && Date.now() - profileSyncAt < 15000)) return Promise.resolve(false);
    profileSyncBusy = true;
    profileSyncAt = Date.now();
    var uid = App.session.id;
    // ไม่มีโปรไฟล์ = โหลดตอนล็อกอินไม่สำเร็จ (enterApp) → รอบนี้ลองโหลดใหม่ด้วย refreshProfile (มีทางสำรองของตัวเอง)
    // เดิมไม่เคยลองใหม่: แอปทำงานแบบไม่มีโปรไฟล์ (ถือเป็นบัญชีฟรี ไม่รู้เซิร์ฟที่เลือกไว้) จนกว่าจะรีเฟรชหน้า
    if(!App.profile){
      return refreshProfile().then(function(){
        profileSyncBusy = false;
        if(!App.profile || !App.session || App.session.id !== uid) return false;
        // เพิ่งรู้เซิร์ฟ/สิทธิแพ็กของบัญชี → จัดการ์ดราคา/กล่องซื้อ-ขายให้ตรง แล้ววาดส่วนที่ขึ้นกับโปรไฟล์ใหม่
        // (ไม่ใช้ renderAll — ตัวนั้นล้างแถวที่กำลังกรอกในกล่องซื้อ-ขายทิ้ง)
        var prevServer = App.currentServerId;
        pruneServerSelections();
        renderUser(); renderStats(); renderRoster(); renderRateChips(); renderTickerServerChips(); renderMerchantServers();
        refreshMerchantFormAfterServerSwitch(prevServer);
        renderMerchantHistory(); renderMerchantSummary(); renderMrChart(); updateItemsRailBadge();
        renderExpiryState(); renderFreeQuotaNotes();
        if(!document.getElementById('view-farm').hidden){ renderFarmHistory(); renderFarmChart(); }
        if(!document.getElementById('view-items').hidden) renderItemsPage();
        if(!document.getElementById('view-pricing').hidden) renderPricingPage();
        if(!document.getElementById('view-settings').hidden) renderSettingsPage();
        if(!(App.profile.servers||[]).length) openServerPick();
        return true;
      }, function(err){
        profileSyncBusy = false;
        console.warn('profile retry', err);
        return false;
      });
    }
    // withSkewRetry: นาฬิกาเครื่องผู้ใช้เร็วกว่าเซิร์ฟเวอร์ → token "issued at future" ได้ 401 ชั่วคราว ให้ลองซ้ำเหมือน refreshProfile
    return withSkewRetry(function(){ return supa.rpc('my_profile'); }).then(function(res){
      if(res.error || !res.data) return null;
      var data = res.data;
      data.feature_expiries = {};
      return supa.from('package_feature_entitlements').select('feature,expires_at').eq('user_id', uid).then(function(ent){
        if(ent.error) return null; // สิทธิแพ็กย่อยโหลดไม่ได้ = ไม่สลับ (ข้อมูลไม่ครบห้ามใช้) รอบหน้าลองใหม่
        (ent.data || []).forEach(function(e){
          if(e.feature==='farm' || e.feature==='accountItems') data.feature_expiries[e.feature] = e.expires_at;
        });
        return data;
      });
    }).then(function(data){
      profileSyncBusy = false;
      if(!data || !App.session || App.session.id !== uid || !App.profile) return false;
      if(profileSyncKey(data) === profileSyncKey(App.profile)) return false;
      var planChanged = profilePlanKey(data) !== profilePlanKey(App.profile);
      App.profile = data;
      document.getElementById('railAdminBtn').hidden = data.role !== 'admin';
      renderUser();
      renderExpiryState();
      renderFreeQuotaNotes();
      if(!document.getElementById('view-pricing').hidden) renderPricingPage();
      if(!document.getElementById('view-settings').hidden) renderSettingsPackages();
      if(planChanged){
        // สิทธิแพ็กเปลี่ยน (ซื้อ/หมดอายุ/แอดมินแจกวัน) → วาดส่วนที่ล็อกตามแพ็กของหน้าที่เปิดอยู่ใหม่
        // กราฟใช้กติกาเดียวกับประวัติ (บัญชีฟรีดูได้แค่วันนี้) → วาดใหม่ด้วย ไม่งั้นล็อก/ปลดล็อกของกราฟค้างสถานะเก่า
        if(!document.getElementById('view-home').hidden){ renderMerchantHistory(); renderMrChart(); }
        if(!document.getElementById('view-farm').hidden){ renderFarmHistory(); renderFarmChart(); }
        if(!document.getElementById('view-items').hidden) renderItemsPage();
        if(!document.getElementById('view-timers').hidden) renderRoster();
      }
      return true;
    }, function(err){
      profileSyncBusy = false;
      console.warn('profile sync', err);
      return false;
    });
  }
  setInterval(function(){ if(!document.hidden) syncProfileQuietly(); }, 60000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) syncProfileQuietly(); });

  // ---------- เติมแต้ม: QR PromptPay ผ่าน TMWEASY Edge Function ----------
  var topupAmount = 500;
  var TOPUP_MIN_AMOUNT = 50; // ต้องตรงกับ topup_rate_guard() ใน DB (migration 20260927000900) — เดิม 20
  var TOPUP_MAX_AMOUNT = 100000; // ต้องตรงกับ Edge Function tmweasy-create-pay (เกินนี้ได้ 400) — เดิมหน้าเว็บไม่เช็ค
  var topupQrPollTimer = null;
  var topupQrClockTimer = null;
  // QR หมดเวลาแล้วยังเช็คผลต่ออีก 2 นาที: จ่ายช่วงวินาทีท้ายๆ ข้อความยืนยันจาก TMWEASY อาจมาช้ากว่านาฬิกา
  var TOPUP_QR_GRACE_MS = 120000;
  var TOPUP_QR_GRACE_MSG = 'QR หมดเวลาแล้ว — ถ้าเพิ่งโอนไป ระบบกำลังตรวจสอบ รอสักครู่ (ไม่ต้องโอนซ้ำ)';
  var topupQrGraceTimer = null;
  var topupQrInGrace = false;
  var topupQrTransactionId = null;
  var topupQrExpiresAt = 0;
  // เติมสำเร็จแล้ว: ซ่อน "ยกเลิก" และเปลี่ยนปุ่มหลักเป็น "เสร็จสิ้น" (กดแล้วปิดหน้าต่าง) กันผู้ใช้เข้าใจว่ายังรอจ่ายอยู่
  var topupDone = false;
  function showTopupDone(){
    topupDone = true;
    document.getElementById('topupCancelBtn').hidden = true;
    var doneButton = document.getElementById('topupCreateQrBtn');
    doneButton.disabled = false; doneButton.textContent = 'เสร็จสิ้น';
  }
  document.getElementById('topupCustomAmount').min = String(TOPUP_MIN_AMOUNT);
  document.getElementById('topupCustomAmount').max = String(TOPUP_MAX_AMOUNT);
  function stopTopupQrWatch(){
    clearInterval(topupQrPollTimer); clearInterval(topupQrClockTimer); clearTimeout(topupQrGraceTimer);
    topupQrPollTimer = null; topupQrClockTimer = null; topupQrGraceTimer = null; topupQrInGrace = false;
  }
  // ปิดรูป QR เมื่อใช้ต่อไม่ได้แล้ว (หมดอายุ / ไม่สำเร็จ / จ่ายแล้ว) กันลูกค้าสแกน QR เก่าจ่ายซ้ำ
  // ซึ่งเงินอาจเข้าแต่ระบบไม่เติมแต้มให้ — label = ข้อความที่แสดงแทนรูป, '' = แสดงรูปตามปกติ
  function setTopupQrCover(label){
    var frame = document.querySelector('#topupQrPanel .topup-qr-frame');
    frame.classList.toggle('is-covered', !!label);
    frame.setAttribute('data-label', label || '');
    document.getElementById('topupQrImage').setAttribute('aria-hidden', label ? 'true' : 'false');
  }
  function setTopupPaymentStatus(kind, text){
    var el = document.getElementById('topupPaymentStatus');
    el.className = 'topup-payment-status '+kind;
    el.textContent = text;
  }
  function resetTopupQrPanel(){
    stopTopupQrWatch();
    topupQrTransactionId = null; topupQrExpiresAt = 0;
    topupDone = false;
    document.getElementById('topupCancelBtn').hidden = false;
    document.getElementById('topupQrPanel').hidden = true;
    document.getElementById('topupQrImage').removeAttribute('src');
    document.getElementById('topupQrExpiry').textContent = '--:--';
    setTopupQrCover('');
    setTopupPaymentStatus('pending','กำลังรอการชำระเงิน...');
  }
  function topupQrSource(value){
    var qr = String(value||'').trim();
    if(!qr) return '';
    if(/^data:image\//i.test(qr) || /^(https?:|blob:)/i.test(qr)) return qr;
    return 'data:image/png;base64,'+qr.replace(/^base64,/i,'').replace(/\s+/g,'');
  }
  function topupPayload(data){
    var outer = data && typeof data==='object' ? data : {};
    return outer.data && typeof outer.data==='object' ? Object.assign({},outer,outer.data) : outer;
  }
  function readTopupCreateResult(data){
    var payload = topupPayload(data), tx = payload.transaction && typeof payload.transaction==='object' ? payload.transaction : {};
    var qrData = payload.qr && typeof payload.qr==='object' ? payload.qr : {};
    var timeout = Number(payload.time_out!=null ? payload.time_out : tx.time_out);
    var expiryRaw = payload.expires_at || payload.qr_expires_at || tx.expires_at || tx.qr_expires_at;
    var expiry = new Date(expiryRaw||0).getTime() || 0;
    if(!expiry && isFinite(timeout) && timeout>0) expiry = Date.now()+timeout*1000;
    var amount = payload.amount_baht!=null ? payload.amount_baht : payload.amount!=null ? payload.amount : tx.amount_baht!=null ? tx.amount_baht : null;
    if(amount==null && payload.amount_check!=null) amount=Number(payload.amount_check)/100;
    return {
      id:payload.transaction_id || payload.transactionId || payload.topup_transaction_id || tx.id || payload.id || payload.id_pay || '',
      qr:payload.qr_image_base64 || payload.qr_base64_image || payload.qr_code_base64 || payload.qr_image || payload.qr_url || payload.qrCode || qrData.image_base64 || qrData.url || tx.qr_image_base64 || tx.qr_code || '',
      amount:Number(amount==null ? topupAmount : amount),
      points:Number(payload.points_added!=null ? payload.points_added : payload.points!=null ? payload.points : tx.points_added!=null ? tx.points_added : topupAmount),
      expiresAt:expiry
    };
  }
  function updateTopupQrClock(){
    if(!topupQrExpiresAt) return;
    var remaining = Math.max(0,topupQrExpiresAt-Date.now());
    var totalSeconds = Math.ceil(remaining/1000);
    document.getElementById('topupQrExpiry').textContent = pad2(Math.floor(totalSeconds/60))+':'+pad2(totalSeconds%60);
    if(remaining<=0){
      clearInterval(topupQrClockTimer); topupQrClockTimer = null;
      setTopupQrCover('QR หมดอายุ');
      var button=document.getElementById('topupCreateQrBtn'); button.disabled=false; button.textContent='สร้าง QR ใหม่';
      if(topupQrPollTimer && !topupQrInGrace){
        topupQrInGrace = true;
        setTopupPaymentStatus('pending', TOPUP_QR_GRACE_MSG);
        topupQrGraceTimer = setTimeout(function(){
          stopTopupQrWatch();
          setTopupPaymentStatus('expired','QR หมดอายุ กรุณาสร้างใหม่');
        }, TOPUP_QR_GRACE_MS);
      } else if(!topupQrPollTimer){
        setTopupPaymentStatus('expired','QR หมดอายุ กรุณาสร้างใหม่');
      }
    }
  }
  function handleTopupTransaction(row){
    if(!row) return;
    if(!topupQrExpiresAt){
      var rowExpiry=new Date(row.expires_at||row.qr_expires_at||0).getTime()||0;
      if(rowExpiry){ topupQrExpiresAt=rowExpiry; updateTopupQrClock(); }
    }
    var status=String(row.status||'pending').toLowerCase();
    if(status==='credited'){
      stopTopupQrWatch();
      setTopupQrCover('✓ ชำระแล้ว');
      var creditedPoints=Number(row.points);
      setTopupPaymentStatus('credited','✓ เติมแต้มสำเร็จ'+(creditedPoints>0 ? ' ได้รับ '+fmtNum(creditedPoints)+' แต้ม' : ''));
      showTopupDone();
      refreshProfile().then(function(){ renderUser(); loadTopupHistory(); });
    } else if(status==='failed'){
      stopTopupQrWatch();
      setTopupQrCover('ใช้ QR นี้ไม่ได้');
      setTopupPaymentStatus('failed','เติมแต้มไม่สำเร็จ กรุณาลองใหม่หรือติดต่อ Admin');
      var failedButton=document.getElementById('topupCreateQrBtn'); failedButton.disabled=false; failedButton.textContent='สร้าง QR ใหม่';
    } else if(status==='manual_review'){
      // จ่ายแล้วแต่ยอดไม่ตรงกับ QR (credit_tmweasy_topup ตั้งสถานะนี้กรณีเดียว) — หยุดนาฬิกา/รอบรอ ไม่งั้นครบเวลาแล้ว
      // ข้อความ "QR หมดอายุ กรุณาสร้างใหม่" ขึ้นทับ คนที่จ่ายไปแล้วเข้าใจว่าต้องจ่ายใหม่ · ปิดรูป QR กันสแกนจ่ายซ้ำ
      stopTopupQrWatch();
      setTopupQrCover('รอตรวจสอบ');
      setTopupPaymentStatus('review','ได้รับการชำระเงินแล้ว ยอดไม่ตรงกับที่สร้าง QR — รอแอดมินตรวจสอบและเติมแต้มให้ (ไม่ต้องโอนซ้ำ)');
      showTopupDone(); // ปุ่มหลักเป็น "เสร็จสิ้น" แทน "สร้าง QR ใหม่"
      loadTopupHistory();
    } else if(status==='expired'){
      stopTopupQrWatch();
      setTopupQrCover('QR หมดอายุ');
      setTopupPaymentStatus('expired','QR หมดอายุ กรุณาสร้างใหม่');
      var expiredButton=document.getElementById('topupCreateQrBtn'); expiredButton.disabled=false; expiredButton.textContent='สร้าง QR ใหม่';
    } else {
      setTopupPaymentStatus('pending', topupQrInGrace ? TOPUP_QR_GRACE_MSG : 'กำลังรอการชำระเงิน...');
    }
  }
  function pollTopupTransaction(){
    if(!topupQrTransactionId || !App.session){ stopTopupQrWatch(); return; }
    var txId = topupQrTransactionId; // ผลที่กลับมาหลังเปลี่ยนไปรายการอื่น/ปิดหน้าต่างแล้ว ทิ้งไป ไม่ให้ทับสถานะของ QR ใหม่
    supa.from('topup_transactions').select('*').eq('id',txId).eq('user_id',App.session.id).maybeSingle().then(function(res){
      if(txId !== topupQrTransactionId) return;
      if(res.error){ console.warn('poll topup_transactions',res.error); return; }
      handleTopupTransaction(res.data);
    });
  }
  function startTopupQrWatch(){
    stopTopupQrWatch();
    updateTopupQrClock(); pollTopupTransaction();
    topupQrClockTimer=setInterval(updateTopupQrClock,1000);
    topupQrPollTimer=setInterval(pollTopupTransaction,3000);
  }
  function updateTopupPreview(){
    var input = document.getElementById('topupCustomAmount');
    var error = document.getElementById('topupAmountError');
    var valid = Number.isSafeInteger(topupAmount) && topupAmount>=TOPUP_MIN_AMOUNT && topupAmount<=TOPUP_MAX_AMOUNT;
    var hasInput = input.value!=='' || input.validity.badInput;
    var message = hasInput && !valid ? 'กรุณาระบุจำนวนเต็ม '+TOPUP_MIN_AMOUNT+' - '+fmtNum(TOPUP_MAX_AMOUNT)+' บาท' : '';
    error.textContent = message;
    error.hidden = !message;
    input.setAttribute('aria-invalid',message ? 'true' : 'false');
    // QR ยังรอจ่ายอยู่ (ยังไม่หมดเวลา) หรือกำลังสร้าง QR → ปุ่ม "กำลังรอชำระเงิน" ต้องกดไม่ได้ แม้เลือกจำนวนใหม่
    // (เดิมเลือกจำนวนใหม่แล้วปุ่มกดได้ กดแล้ว QR ที่รออยู่หายไปเงียบๆ) · หมดเวลา/ไม่สำเร็จ/หยุดรอแล้ว = กดสร้างใหม่ได้ตามเดิม
    var qrWaiting = !!topupQrTransactionId && !!topupQrPollTimer && !topupQrInGrace;
    document.getElementById('topupCreateQrBtn').disabled = topupDone ? false : (topupBusy || qrWaiting || !valid);
    document.getElementById('topupBahtPreview').textContent = fmtNum(topupAmount);
    document.getElementById('topupPointsPreview').textContent = fmtNum(topupAmount);
  }
  function openTopup(){
    resetTopupQrPanel();
    topupAmount = 500;
    document.getElementById('topupCustomAmount').value = '';
    document.getElementById('topupSlipInput').value = '';
    document.querySelectorAll('.topup-preset-btn').forEach(function(b){ b.classList.toggle('active', parseInt(b.dataset.amount,10)===topupAmount); });
    document.querySelectorAll('.topup-method-btn').forEach(function(b, i){ b.classList.toggle('active', i===0); });
    updateTopupPreview();
    var createButton=document.getElementById('topupCreateQrBtn'); createButton.textContent='สร้าง QR PromptPay';
    document.getElementById('topupOverlay').hidden = false;
  }
  function closeTopup(){ document.getElementById('topupOverlay').hidden = true; }
  document.getElementById('pointsTopupBtn').addEventListener('click', openTopup);
  document.getElementById('topupCancelBtn').addEventListener('click', closeTopup);
  document.querySelector('#topupOverlay .confirm-backdrop').addEventListener('click', closeTopup);

  document.getElementById('topupPresets').addEventListener('click', function(e){
    var btn = e.target.closest('[data-amount]');
    if(!btn) return;
    topupAmount = parseInt(btn.dataset.amount, 10);
    document.getElementById('topupCustomAmount').value = '';
    document.querySelectorAll('.topup-preset-btn').forEach(function(b){ b.classList.toggle('active', b===btn); });
    updateTopupPreview();
  });
  document.getElementById('topupCustomAmount').addEventListener('input', function(){
    var raw = this.value;
    var n = /^\d+$/.test(raw) ? Number(raw) : NaN;
    document.querySelectorAll('.topup-preset-btn').forEach(function(b){ b.classList.remove('active'); });
    topupAmount = Number.isSafeInteger(n) && n>0 ? n : 0;
    updateTopupPreview();
  });
  document.getElementById('topupMethods').addEventListener('click', function(e){
    var btn = e.target.closest('[data-method]');
    if(!btn) return;
    document.querySelectorAll('.topup-method-btn').forEach(function(b){ b.classList.toggle('active', b===btn); });
  });
  document.getElementById('topupCreateQrBtn').addEventListener('click', function(){
    var button=this;
    if(topupDone){ closeTopup(); return; }
    if(topupBusy || button.disabled) return;
    if(!App.session){ toast('กรุณาเข้าสู่ระบบก่อนเติมแต้ม'); return; }
    if(!Number.isSafeInteger(topupAmount) || topupAmount<TOPUP_MIN_AMOUNT || topupAmount>TOPUP_MAX_AMOUNT){ updateTopupPreview(); return; }
    topupBusy=true; resetTopupQrPanel();
    button.disabled=true; button.textContent='กำลังสร้าง QR...';
    // สร้าง QR ได้ไม่เกิน 5 ครั้งต่อชั่วโมง (ฐานข้อมูลบังคับจริง) — เช็กก่อนตรงนี้เพื่อขึ้นข้อความให้เข้าใจ
    // ถ้าเช็กไม่ได้ (เช่นฟังก์ชันยังไม่ถูกสร้าง) ปล่อยผ่านไปให้ฐานข้อมูลตัดสินเอง
    supa.rpc('topup_attempts_left').then(function(lim){
      if(!lim.error && typeof lim.data==='number' && lim.data<=0){ var limitErr = new Error('TOPUP_LIMIT'); limitErr.limit = true; throw limitErr; }
      return supa.functions.invoke('tmweasy-create-pay',{body:{amount:topupAmount,amount_baht:topupAmount}});
    }).then(function(res){
      if(res.error) throw res.error;
      if(res.data && (res.data.status===0 || res.data.success===false)) throw new Error(res.data.msg||res.data.message||'สร้างรายการชำระเงินไม่สำเร็จ');
      var result=readTopupCreateResult(res.data), src=topupQrSource(result.qr);
      if(!result.id) throw new Error((res.data&&res.data.msg)||'Edge Function ไม่ได้ส่ง transaction_id กลับมา');
      if(!src) throw new Error((res.data&&res.data.msg)||'Edge Function ไม่ได้ส่งรูป QR กลับมา');
      topupQrTransactionId=result.id; topupQrExpiresAt=result.expiresAt;
      document.getElementById('topupQrImage').src=src;
      document.getElementById('topupQrAmount').textContent=fmtNum(result.amount);
      document.getElementById('topupQrPoints').textContent=fmtNum(result.points);
      document.getElementById('topupQrPanel').hidden=false;
      setTopupPaymentStatus('pending','กำลังรอการชำระเงิน...');
      button.textContent='กำลังรอชำระเงิน';
      startTopupQrWatch();
    }).catch(function(err){
      button.disabled=false; button.textContent='สร้าง QR PromptPay';
      if(err && err.limit){ showConfirm('<b>คุณทำรายการมากเกินไป</b><br>ติดต่อแอดมินเพื่อทำรายการ', function(){}); return; }
      console.error('tmweasy-create-pay',err);
      // Edge Function ตอบ 4xx/5xx → supabase-js ให้แค่ "Edge Function returned a non-2xx status code" (อังกฤษ)
      // ข้อความภาษาไทยจริงอยู่ใน body ของคำตอบ (err.context) → อ่านมาโชว์ · ข้อความอาจมาจาก TMWEASY → ใช้ toast (textContent) เท่านั้น
      var ctx = err && err.context;
      if(ctx && typeof ctx.json==='function'){
        (typeof ctx.clone==='function' ? ctx.clone() : ctx).json().then(function(b){
          if(b && b.code==='rate_limited'){ showConfirm('<b>คุณทำรายการมากเกินไป</b><br>ติดต่อแอดมินเพื่อทำรายการ', function(){}); return; }
          toast('สร้าง QR ไม่สำเร็จ: '+((b && (b.error || b.msg || b.message)) || err.message));
        }, function(){ toast('สร้าง QR ไม่สำเร็จ: '+(err.message||err)); });
        return;
      }
      toast('สร้าง QR ไม่สำเร็จ: '+((err && err.message)||err));
    }).finally(function(){ topupBusy=false; });
  });
  var topupBusy = false;
  document.getElementById('topupSubmitBtn').addEventListener('click', function(){
    if(topupBusy) return;
    if(!(topupAmount>0)){ toast('กรุณาระบุจำนวนเงิน'); return; }
    var file = document.getElementById('topupSlipInput').files[0];
    if(!file){ toast('กรุณาแนบรูปสลิปโอนเงิน'); return; }
    topupBusy = true;
    var path = App.session.id + '/' + Date.now() + '-' + file.name;
    supa.storage.from('topup-slips').upload(path, file).then(function(uploadRes){
      if(uploadRes.error) throw uploadRes.error;
      return supa.from('topup_requests').insert({
        user_id: App.session.id,
        amount_baht: topupAmount,
        points_added: topupAmount,
        slip_image_url: path
      });
    }).then(function(res){
      topupBusy = false;
      if(res && res.error){ toast('ส่งคำขอไม่สำเร็จ: '+res.error.message); return; }
      closeTopup();
      toast('ส่งคำขอเติมเงินแล้ว รอแอดมินตรวจสอบ');
    }).catch(function(err){
      topupBusy = false;
      toast('ส่งคำขอไม่สำเร็จ: '+(err.message||err));
    });
  });

  // ---------- แอดมิน: โค้ดอยู่ที่ assets/admin-panel.js (โหลดเฉพาะตอนแอดมินเปิดหน้าแอดมินครั้งแรก) ----------
  // ผู้ใช้ทั่วไปไม่ต้องโหลดโค้ดส่วนนี้ · ของที่หน้าแอดมินใช้จาก app.js ส่งไปทาง ctx
  // แก้ admin-panel.js แล้วเปลี่ยนเลข v ใน import ข้างล่าง + เลข v ของ app.js ใน app.html
  var adminPanel = null, adminPanelLoading = null;
  function openAdminPage(){
    if(adminPanel){ adminPanel.openAdminPage(); return; }
    if(!adminPanelLoading){
      adminPanelLoading = import('./admin-panel.js?v=20261012-promogroups').then(function(mod){
        adminPanel = mod.initAdminPanel({
          supa:supa, escapeHtml:escapeHtml, fmtNum:fmtNum, fmtDate:fmtDate, fmtDateTime:fmtDateTime,
          toast:toast, showConfirm:showConfirm, loadServers:loadServers,
          settingsPackageRows:settingsPackageRows, POINTS_REASON:POINTS_REASON,
          // หลังแอดมินทำรายการที่แต้มเปลี่ยน — อัปเดตแต้ม/แพ็กของแอดมินเองทันที (เผื่อทำกับบัญชีตัวเอง)
          syncProfile:function(){ syncProfileQuietly(true); },
          // ตัวแปรเดียวกับของ app.js (หน้าแอดมินจัดลำดับเซิร์ฟเวอร์แล้วเขียนกลับ) — ห้ามส่งเป็นค่าคัดลอก
          get SERVER_RATES(){ return SERVER_RATES; },
          set SERVER_RATES(v){ SERVER_RATES = v; }
        });
        return adminPanel;
      });
    }
    adminPanelLoading.then(function(p){ p.openAdminPage(); }, function(err){
      adminPanelLoading = null;
      console.error('admin panel load failed', err);
      Track.error('load', err);
      toast('โหลดหน้าแอดมินไม่สำเร็จ ลองเปิดหน้าแอดมินอีกครั้ง');
    });
  }

  // ---------- การ์ด "ปาร์ตี้" บนหน้าจับเวลาบอส (พับได้) ----------
  // ลิสต์เดียวรวมหัวปาร์ตี้+สมาชิกทั้งหมด — แสดงปาร์ตี้ที่ตัวเองอยู่ตอนนี้เท่านั้น (คนละ 1 ปาร์ตี้ต่อครั้ง)
  var partyPanelMemberCount = 0;
  // ปาร์ตี้ของฉันถูกล็อกไหม: สมาชิก = แพ็กของหัวปาร์ตี้หมด · หัวปาร์ตี้ = แพ็กตัวเองหมดทั้งที่มีสมาชิกอยู่
  function myPartyLockedByHost(){
    if(App.viewingHostId) return partyLockReason() === 'host';
    return !!App.profile && hostedMemberCount() > 0 && !hasTimersPlan();
  }
  function updatePartyPanelSummary(){
    var prefix = App.viewingHostId ? ('กำลังดูปาร์ตี้ของ '+(App.viewingHostName||'-')+' · ') : '';
    // สมาชิกที่ถูกล็อกไม่ได้โหลดรายชื่อปาร์ตี้ (ฐานข้อมูลไม่ให้ดู) → ไม่โชว์จำนวนคน
    document.getElementById('partyPanelSummary').textContent = (App.viewingHostId && isPartyLocked())
      ? prefix+'ปาร์ตี้ถูกล็อก'
      : prefix+'สมาชิกในปาร์ตี้ '+partyPanelMemberCount+' คน'+(myPartyLockedByHost() ? ' · ปาร์ตี้ถูกล็อก' : '');
    document.getElementById('partyPanel').classList.toggle('viewing-party', !!App.viewingHostId);
    renderPartyNote();
  }
  // ป้ายสิทธิสมาชิกในแผงปาร์ตี้ (ข้อมูลจาก party_roster)
  // ป้ายแรก = เข้าปาร์ตี้แบบไหน · ป้ายสอง = ใช้งานได้แค่ไหน (ตามแพ็กเกจ "จับเวลาบอส" ของคนนั้นเอง)
  function partySeatPillHtml(r){
    // ป้ายเขียว = ได้สิทธิเข้าปาร์ตี้เพราะมีแพ็กเกจ (เดิมเขียน "เข้าฟรี" — ผู้ใช้ขอเปลี่ยน 27 ก.ย. 2569)
    if(r.seat === 'plan') return '<span class="party-pill party-pill-free">'+(r.has_timers ? 'สิทธิ · มีแพ็กจับเวลาบอส' : 'สิทธิ · แพ็กหมดอายุ')+'</span>';
    return '<span class="party-pill party-pill-paid">จ่าย 50 แต้ม · ถาวร (ห้ามกดออก)</span>';
  }
  // hostLocked = หัวปาร์ตี้ไม่มีแพ็ก "จับเวลาบอส" แล้วยังมีสมาชิก → ทั้งปาร์ตี้ถูกล็อกจนกว่าหัวปาร์ตี้จะต่ออายุ
  function partyRightsPillHtml(r, hostLocked){
    var label = escapeHtml(r.timers_label || 'จับเวลาบอส');
    // หัวปาร์ตี้: แพ็กของหัวปาร์ตี้กำหนดจำนวนบอสที่ทั้งปาร์ตี้เพิ่มได้ + เพิ่มเพื่อนได้ไหม
    if(r.is_host) return r.has_timers
      ? '<span class="party-pill party-pill-full">'+label+' · เพิ่มบอสได้ไม่จำกัด</span>'
      : (hostLocked ? '<span class="party-pill party-pill-locked">แพ็กหมดอายุ — ปาร์ตี้ถูกล็อก</span>'
                    : '<span class="party-pill party-pill-view">แพ็กฟรี · เพิ่มบอสได้ 1 ตัว · เพิ่มเพื่อนไม่ได้</span>');
    if(hostLocked) return '<span class="party-pill party-pill-locked">ถูกล็อก — รอหัวปาร์ตี้ต่ออายุ</span>';
    if(r.has_timers) return '<span class="party-pill party-pill-full">'+label+' · ใช้ได้เต็ม'+
      (r.timers_expires_at ? ' · ถึง '+fmtDate(new Date(r.timers_expires_at).getTime()) : '')+'</span>';
    // เข้าฟรีแล้วแพ็กหมด = ถูกพักสิทธิ (หน้าจับเวลาบอสของคนนั้นล็อกอยู่)
    if(r.seat === 'plan') return '<span class="party-pill party-pill-locked">แพ็กหมดอายุ — ถูกพักสิทธิ (ต่ออายุ หรือจ่าย 50 แต้ม)</span>';
    return '<span class="party-pill party-pill-view">แพ็กฟรี · ดูเวลาบอสอย่างเดียว</span>';
  }
  function renderPartyPanel(){
    var listEl = document.getElementById('myPartyList');
    if(!App.session || !App.session.id){
      partyPanelMemberCount = 0;
      if(listEl) listEl.innerHTML = '';
      updatePartyPanelSummary();
      return;
    }
    renderAddPartyBtnState();
    // สมาชิกของปาร์ตี้ที่ถูกล็อก: ฐานข้อมูลไม่ให้ดูรายชื่อปาร์ตี้ (หน้าล็อกบังอยู่แล้ว)
    if(isPartyLocked()){
      listEl.innerHTML = '<p class="admin-topup-empty">ปาร์ตี้ถูกล็อก</p>';
      updatePartyPanelSummary();
      return;
    }
    listEl.innerHTML = '<p class="admin-topup-empty">กำลังโหลด...</p>';
    var amHost = !App.viewingHostId;
    var contextHostId = App.viewingHostId || App.session.id;
    var contextHostName = App.viewingHostId ? App.viewingHostName : ((App.profile && App.profile.display_name) || '-');

    // withRights = มีข้อมูลสิทธิจาก party_roster (ป้ายเข้าแบบไหน + ใช้งานได้แค่ไหน) · ไม่มี = รายชื่ออย่างเดียวแบบเดิม
    function draw(hostInfo, members, withRights){
      partyPanelMemberCount = members.length + 1;
      // หัวปาร์ตี้เปิดดูเอง: จำนวนสมาชิกล่าสุดใช้กับแถบ/สรุป "ปาร์ตี้ถูกล็อก" ทันที ไม่ต้องรอเช็ครอบถัดไป
      if(amHost && App.partyStatus) App.partyStatus = Object.assign({}, App.partyStatus, { role: members.length ? 'host' : 'none', member_count: members.length });
      updatePartyPanelSummary();
      var hostLocked = !!(withRights && hostInfo && !hostInfo.has_timers && members.length);
      var hostName = (hostInfo && hostInfo.display_name) || contextHostName;
      var hostRow = '<div class="admin-topup-row party-member-row">'+
        '<div class="admin-topup-main"><div class="admin-topup-user">'+escapeHtml(hostName)+' <span class="party-role-tag">หัวปาร์ตี้'+(amHost?' · คุณ':'')+'</span></div>'+
          (withRights && hostInfo ? '<div class="party-pills">'+partyRightsPillHtml(hostInfo, hostLocked)+'</div>' : '')+'</div>'+
        '<div class="admin-topup-actions">'+(!amHost ? '<button type="button" class="btn btn-ghost btn-sm" data-leave-party="'+contextHostId+'">ออกจากปาร์ตี้</button>' : '')+'</div>'+
      '</div>';
      var memberRows = members.map(function(m){
        var name = m.display_name || 'ไม่ทราบชื่อ';
        var isMe = m.member_id === App.session.id;
        return '<div class="admin-topup-row party-member-row">'+
          '<div class="admin-topup-main"><div class="admin-topup-user">'+escapeHtml(name)+(isMe?' <span class="party-role-tag">คุณ</span>':'')+'</div>'+
            (withRights ? '<div class="party-pills">'+partySeatPillHtml(m)+partyRightsPillHtml(m, hostLocked)+'</div>' : '')+'</div>'+
          '<div class="admin-topup-actions">'+(amHost ? '<button type="button" class="btn btn-ghost btn-sm" data-remove-member="'+m.member_id+'">เอาออก</button>' : '')+'</div>'+
        '</div>';
      }).join('');
      listEl.innerHTML = hostRow + memberRows;
    }
    supa.rpc('party_roster', { p_host: contextHostId }).then(function(res){
      // ยังไม่ได้รัน SQL ฟังก์ชันป้ายสิทธิ → โหลดรายชื่อแบบเดิม (ไม่มีป้าย)
      if(res.error && /party_roster|PGRST202/.test((res.error.message||'')+' '+(res.error.code||''))){
        return supa.from('party_members').select('member_id, profiles!member_id(display_name)').eq('host_id', contextHostId).is('removed_at', null).then(function(r2){
          if(r2.error){ listEl.innerHTML = '<p class="admin-topup-empty">โหลดไม่สำเร็จ: '+escapeHtml(r2.error.message)+'</p>'; return; }
          draw(null, (r2.data||[]).map(function(m){ return { member_id:m.member_id, display_name:m.profiles && m.profiles.display_name }; }), false);
        });
      }
      if(res.error){ listEl.innerHTML = '<p class="admin-topup-empty">โหลดไม่สำเร็จ: '+escapeHtml(res.error.message)+'</p>'; return; }
      var rows = res.data || [];
      draw(rows.find(function(r){ return r.is_host; }) || null, rows.filter(function(r){ return !r.is_host; }), true);
    });
  }
  // รูปไอเทมโหลดไม่ได้ (ลิงก์ผิด/ไฟล์ถูกลบ) → กลับไปใช้ช่องติ๊ก ✓ แบบเดิม ไม่ให้เหลือช่องว่างเปล่า
  document.getElementById('roster').addEventListener('error', function(e){
    var img = e.target;
    if(!(img && img.tagName==='IMG' && img.parentNode && img.parentNode.classList && img.parentNode.classList.contains('has-img'))) return;
    var dot = img.parentNode;
    dot.classList.remove('has-img');
    dot.textContent = dot.closest('.item-chip').classList.contains('selected') ? '✓' : '';
  }, true);
  // รูปในการ์ดสถิติโหลดไม่ได้ (ลิงก์เสีย) → ซ่อนช่องรูปไปเลย ไม่ทิ้งกรอบว่างไว้
  document.querySelector('.stats-row').addEventListener('error', function(e){
    var img = e.target;
    if(!(img && img.tagName==='IMG' && img.parentNode && img.parentNode.classList && img.parentNode.classList.contains('stat-thumb'))) return;
    img.parentNode.hidden = true; img.parentNode.innerHTML = '';
  }, true);

  document.getElementById('partyPanelToggle').addEventListener('click', function(){
    var body = document.getElementById('partyPanelBody');
    body.hidden = !body.hidden;
    this.textContent = body.hidden ? 'จัดการปาร์ตี้' : 'ซ่อน';
  });

  document.getElementById('myPartyList').addEventListener('click', function(e){
    var removeBtn = e.target.closest('[data-remove-member]');
    if(removeBtn){
      var memberId = removeBtn.dataset.removeMember;
      var memberRow = removeBtn.closest('.party-member-row');
      var memberNameEl = memberRow && memberRow.querySelector('.admin-topup-user');
      var memberName = memberNameEl && memberNameEl.firstChild ? memberNameEl.firstChild.textContent.trim() : '';
      showConfirm('เอา'+(memberName ? ' <b>'+escapeHtml(memberName)+'</b> ' : 'เพื่อนคนนี้')+'ออกจากปาร์ตี้?<br>ถ้าจะเพิ่มกลับเข้ามาอีก คิดค่าใหม่ — ฟรีถ้าเพื่อนมีแพ็กเกจ "จับเวลาบอส" ไม่มีแพ็กเกจจ่าย 50 แต้ม', function(){
        supa.rpc('remove_party_member', { target_member_id: memberId }).then(function(res){
          if(res.error){ toast('ทำรายการไม่สำเร็จ: '+res.error.message); return; }
          toast('เอาออกจากปาร์ตี้แล้ว');
          renderPartyPanel();
        });
      });
      return;
    }
    var leaveBtn = e.target.closest('[data-leave-party]');
    if(leaveBtn) confirmLeaveParty(leaveBtn.dataset.leaveParty);
  });
  // ออกจากปาร์ตี้ (ปุ่มในแผงปาร์ตี้ + ปุ่มในหน้าล็อกของสมาชิกที่แพ็กหมดอายุ)
  function confirmLeaveParty(hostId){
    showConfirm('ออกจากปาร์ตี้ของ '+escapeHtml(App.viewingHostName||'-')+'?<br>ถ้าจะกลับเข้ามาอีก ต้องให้หัวปาร์ตี้หรือสมาชิกที่มีแพ็กเกจ "จับเวลาบอส" กดเพิ่มใหม่ — ฟรีถ้าคุณมีแพ็กเกจ ไม่มีแพ็กเกจใช้ 50 แต้ม'+
      (App.partySeat === 'paid' ? '<br>ที่นั่งถาวร 50 แต้มที่จ่ายไว้จะหายไปด้วย' : ''), function(){
      supa.rpc('leave_party', { target_host_id: hostId }).then(function(res){
        if(res.error){ toast('ทำรายการไม่สำเร็จ: '+res.error.message); return; }
        toast('ออกจากปาร์ตี้แล้ว');
        resolvePartyContext().then(function(){
          // ออกจากปาร์ตี้แล้ว = กลับมาดูข้อมูลของตัวเอง
          return Promise.all([ loadUserBosses(), loadKills() ]);
        }).then(function(){ renderRoster(); renderStats(); updatePartyPanelSummary(); renderPartyPanel(); loadDiscordAlert(); });
      });
    });
  }
  // ---------- หน้าล็อก: สมาชิกที่เข้าปาร์ตี้ฟรี (มีแพ็กเกจจับเวลาบอส) แล้วแพ็กหมดอายุ ----------
  var PARTY_SEAT_COST = 50;
  document.getElementById('partyLockRenewBtn').addEventListener('click', function(){ switchPage('pricing'); });
  document.getElementById('partyLockLeaveBtn').addEventListener('click', function(){ if(App.viewingHostId) confirmLeaveParty(App.viewingHostId); });
  document.getElementById('partyLockHistoryBtn').addEventListener('click', function(){ openHistory('items'); });
  document.getElementById('partyLockRecheckBtn').addEventListener('click', function(){
    var btn = this; btn.disabled = true;
    refreshPartyAccess().then(function(){
      btn.disabled = false;
      if(partyLockReason() === 'host') toast('ยังล็อกอยู่ — รอหัวปาร์ตี้ต่ออายุแพ็กเกจ "จับเวลาบอส"');
    });
  });
  document.getElementById('partyLockSeatBtn').addEventListener('click', function(){
    var have = (App.profile && App.profile.points) || 0;
    var hostName = App.viewingHostName && App.viewingHostName !== '-' ? App.viewingHostName : '';
    function row(label, value){ return '<span class="buy-confirm-row"><span>'+label+'</span><span>'+value+'</span></span>'; }
    showConfirm('<span class="buy-confirm-title">ยืนยันอยู่ปาร์ตี้ถาวร</span>'+
      '<span class="buy-confirm-plan">'+(hostName ? 'ปาร์ตี้ของ '+escapeHtml(hostName) : 'ปาร์ตี้เดิม')+'</span>'+
      '<span class="buy-confirm-rows">'+row('ราคา', '<b>'+PARTY_SEAT_COST+' แต้ม</b>')+
        (have >= PARTY_SEAT_COST ? row('แต้มคงเหลือหลังจ่าย', fmtNum(have-PARTY_SEAT_COST)+' แต้ม')
          : row('แต้มไม่พอ', '<span class="buy-confirm-short">ขาดอีก '+fmtNum(PARTY_SEAT_COST-have)+' แต้ม</span>'))+'</span>'+
      '<span class="buy-confirm-notes"><span>อยู่ปาร์ตี้ถาวร (ใช้ได้เมื่อหัวปาร์ตี้มีแพ็กเกจ) ใช้แบบแพ็กฟรี: ดูเวลาบอสได้ เพิ่ม/บันทึก/แก้ไขไม่ได้</span>'+
        '<span>ต่ออายุแพ็กเกจ "จับเวลาบอส" เมื่อไหร่ ก็กลับมาใช้ได้เต็มทันที</span></span>', function(){
      if(have < PARTY_SEAT_COST){ openTopup(); return; }
      supa.rpc('buy_party_seat').then(function(res){
        if(res.error){ toast('ทำรายการไม่สำเร็จ: '+res.error.message); if(/ปาร์ตี้ถูกล็อก/.test(res.error.message||'')) refreshPartyAccess(); return; }
        toast('อยู่ปาร์ตี้ถาวรแล้ว — ใช้แบบแพ็กฟรี (ดูเวลาบอส)');
        refreshProfile();
        resolvePartyContext().then(function(){ return Promise.all([ loadUserBosses(), loadKills() ]); })
          .then(function(){ renderRoster(); renderStats(); updatePartyPanelSummary(); renderPartyPanel(); });
      });
    }, null, { ok: have >= PARTY_SEAT_COST ? CONFIRM_OK_TEXT : 'เติมแต้ม' });
  });

  // ---------- เพิ่มเพื่อนเข้าปาร์ตี้ 2 ขั้น: ตรวจชื่อ + ค่าเข้าปาร์ตี้ (party_add_quote) → ยืนยัน (add_party_member) ----------
  // เพื่อนมีแพ็กเกจ "จับเวลาบอส" = ฟรี · ไม่มี = คนกดเพิ่มจ่าย 50 แต้ม — ราคาจริงคิดที่ฐานข้อมูล และส่งราคาที่เห็น
  // ไปด้วย (p_expected_cost) ถ้าระหว่างนั้นแพ็กเกจเพื่อนเปลี่ยน ฐานข้อมูลจะไม่เพิ่มให้ กันเสียแต้มโดยไม่รู้ตัว
  var addPartyQuote = null; // {ident, name, cost}
  function resetAddPartyQuote(){
    addPartyQuote = null;
    var q = document.getElementById('addPartyMemberQuote');
    q.hidden = true; q.innerHTML = '';
    document.getElementById('addPartyMemberConfirmBtn').textContent = 'ตรวจสอบ';
  }
  function closeAddPartyMember(){ document.getElementById('addPartyMemberOverlay').hidden = true; }
  // ใครเพิ่มเพื่อนเข้าปาร์ตี้ได้ (ต้องตรงกับ add_party_member / party_add_quote ในฐานข้อมูล — migration 20260928000100):
  // หัวปาร์ตี้ต้องมีแพ็กเกจ "จับเวลาบอส" · สมาชิกที่กดเพิ่มต้องมีแพ็กเกจด้วย และปาร์ตี้ต้องไม่ถูกล็อก
  function addPartyBlockReason(){
    if(App.viewingHostId){
      if(isPartyLocked()) return 'locked';
      if(isFreePartyMember()) return 'view';
      return null;
    }
    return hasTimersPlan() ? null : 'need-plan';
  }
  function renderAddPartyBtnState(){
    var btn = document.getElementById('addPartyMemberBtn');
    var why = addPartyBlockReason();
    btn.textContent = why ? '🔒 เพิ่มเพื่อน' : '+ เพิ่มเพื่อน';
    btn.title = why === 'need-plan' ? 'ต้องมีแพ็กเกจ "จับเวลาบอส" ก่อน ถึงจะเพิ่มเพื่อนเข้าปาร์ตี้ได้'
      : why === 'view' ? 'สมาชิกแพ็กฟรี (ดูอย่างเดียว) เพิ่มเพื่อนไม่ได้'
      : why === 'locked' ? 'ปาร์ตี้ถูกล็อก' : '';
  }
  function showNeedTimersPlanForParty(){
    showConfirm('<span class="buy-confirm-title">ต้องมีแพ็กเกจก่อน</span>ต้องมีแพ็กเกจ "จับเวลาบอส" (หรือ 4 in 1) ก่อน ถึงจะเพิ่มเพื่อนเข้าปาร์ตี้ได้<br>แพ็กเกจหมดอายุเมื่อไหร่ ปาร์ตี้จะถูกล็อกจนกว่าจะต่ออายุ',
      function(){ switchPage('pricing'); }, null, { ok:'ดูแพ็กเกจ' });
  }
  // error จากฐานข้อมูลตอนเพิ่มเพื่อน: สิทธิเปลี่ยนระหว่างเปิดหน้าต่าง (แพ็กหมด/ปาร์ตี้ถูกล็อก) → บอกแบบเดียวกับตอนกดปุ่ม
  function addPartyErrorHandled(msg){
    if(/ถึงจะเพิ่มเพื่อนเข้าปาร์ตี้ได้/.test(msg)){ closeAddPartyMember(); showNeedTimersPlanForParty(); return true; }
    if(/ปาร์ตี้ถูกล็อก/.test(msg)){ closeAddPartyMember(); toast(msg); refreshPartyAccess(); return true; }
    return false;
  }
  document.getElementById('addPartyMemberBtn').addEventListener('click', function(){
    var why = addPartyBlockReason();
    if(why === 'need-plan'){ showNeedTimersPlanForParty(); return; }
    if(why === 'locked'){ toast('ปาร์ตี้ถูกล็อก — แพ็กเกจ "จับเวลาบอส" ของหัวปาร์ตี้หมดอายุ'); return; }
    if(why === 'view'){ toast('แพ็กเกจฟรี เข้าร่วมปาร์ตี้ เยี่ยมชมเท่านั้น'); return; }
    document.getElementById('addPartyMemberEmail').value = '';
    resetAddPartyQuote();
    document.getElementById('addPartyMemberOverlay').hidden = false;
  });
  document.getElementById('addPartyMemberCancelBtn').addEventListener('click', closeAddPartyMember);
  document.querySelector('#addPartyMemberOverlay .confirm-backdrop').addEventListener('click', closeAddPartyMember);
  document.getElementById('addPartyMemberEmail').addEventListener('input', function(){
    if(addPartyQuote && addPartyQuote.ident !== this.value.trim().toLowerCase()) resetAddPartyQuote();
  });
  document.getElementById('addPartyMemberEmail').addEventListener('keydown', function(e){
    if(e.key==='Enter'){ e.preventDefault(); document.getElementById('addPartyMemberConfirmBtn').click(); }
  });
  var addPartyMemberBusy = false;
  document.getElementById('addPartyMemberConfirmBtn').addEventListener('click', function(){
    if(addPartyMemberBusy) return;
    // รับได้ทั้งอีเมลหรือ username — ฝั่งเซิร์ฟเวอร์หาบัญชีจากทั้งสองอย่างเอง
    var ident = document.getElementById('addPartyMemberEmail').value.trim().toLowerCase();
    if(!ident){ toast('กรุณากรอกอีเมล หรือ Username ของเพื่อน'); return; }
    var have = (App.profile && App.profile.points) || 0;
    var confirmBtn = this;
    addPartyMemberBusy = true;
    if(!addPartyQuote || addPartyQuote.ident !== ident){
      // ขั้น 1: ตรวจว่าเพิ่มได้ไหม + ชื่อที่แสดง + ค่าเข้าปาร์ตี้
      supa.rpc('party_add_quote', { member_email: ident }).then(function(res){
        addPartyMemberBusy = false;
        if(res.error){ if(!addPartyErrorHandled(res.error.message||'')) toast('เพิ่มไม่สำเร็จ: '+res.error.message); return; }
        var d = res.data || {};
        addPartyQuote = { ident: ident, name: d.display_name || ident, cost: Number(d.cost) || 0 };
        var q = document.getElementById('addPartyMemberQuote');
        q.innerHTML = '<b>'+escapeHtml(addPartyQuote.name)+'</b><span>'+(addPartyQuote.cost === 0
          ? '<span class="party-add-free">ฟรี</span> — มีแพ็กเกจ "จับเวลาบอส"'
          : '<b>จ่าย '+addPartyQuote.cost+' แต้ม</b> — ไม่มีแพ็กเกจ "จับเวลาบอส"'+(have < addPartyQuote.cost ? ' <span class="party-add-short">แต้มไม่พอ ขาดอีก '+fmtNum(addPartyQuote.cost-have)+' แต้ม</span>' : ''))+'</span>';
        q.hidden = false;
        confirmBtn.textContent = addPartyQuote.cost === 0 ? 'ยืนยันเพิ่ม · ฟรี'
          : (have < addPartyQuote.cost ? 'เติมแต้ม' : 'ยืนยันเพิ่ม · จ่าย '+addPartyQuote.cost+' แต้ม');
      });
      return;
    }
    if(addPartyQuote.cost > have){ addPartyMemberBusy = false; closeAddPartyMember(); openTopup(); return; }
    // ขั้น 2: เพิ่มจริง (ส่งราคาที่เห็นไปด้วย)
    var quote = addPartyQuote;
    supa.rpc('add_party_member', { member_email: ident, p_expected_cost: quote.cost }).then(function(res){
      addPartyMemberBusy = false;
      if(res.error){ if(!addPartyErrorHandled(res.error.message||'')) toast('เพิ่มไม่สำเร็จ: '+res.error.message); resetAddPartyQuote(); return; }
      closeAddPartyMember();
      refreshProfile();
      renderPartyPanel();
      toast('เพิ่ม '+quote.name+' เข้าปาร์ตี้แล้ว'+(quote.cost === 0 ? ' (ฟรี — มีแพ็กเกจจับเวลาบอส)' : ' (จ่าย '+quote.cost+' แต้ม)'));
    });
  });

  document.querySelectorAll('.rail-btn[data-page]').forEach(function(btn){
    btn.addEventListener('click', function(){ switchPage(btn.dataset.page); });
  });
  // Dashboard shortcuts only forward existing navigation or reveal the existing form.
  document.querySelector('#view-home .dashboard-shortcuts').addEventListener('click', function(e){
    var pageButton = e.target.closest('[data-dashboard-page]');
    if(pageButton){
      var navButton = document.querySelector('.rail .rail-btn[data-page="'+pageButton.dataset.dashboardPage+'"]');
      if(navButton) navButton.click();
      return;
    }
    if(e.target.closest('[data-dashboard-section="mrEntryPanel"]')){
      document.getElementById('mrEntryPanel').scrollIntoView({ block:'start', behavior:'auto' });
    }
  });
  // ---------- ticker: which servers' announcements to show (mirrors the rate-chip cards) ----------
  document.getElementById('tickerServerChips').addEventListener('click', function(e){
    var chip = e.target.closest('[data-ticker-server]');
    if(!chip) return;
    var id = chip.dataset.tickerServer;
    var idx = App.tickerSelectedServers.indexOf(id);
    if(idx===-1) App.tickerSelectedServers.push(id); else App.tickerSelectedServers.splice(idx,1);
    saveTickerSelectedServers();
    renderTickerServerChips();
  });

  // ---------- post a rate announcement ----------
  var editingAnnouncementId = null;

  function openPostAnnouncement(entry){
    editingAnnouncementId = entry ? entry.id : null;
    var sel = document.getElementById('postAnnounceServer');
    // แก้ไขประกาศของเซิร์ฟที่ไม่มีการ์ดราคาแล้ว (ลบ/เปลี่ยนการ์ดไป) → ใส่เซิร์ฟเดิมของประกาศไว้ในตัวเลือกด้วย
    // ไม่งั้นช่องว่างเปล่า แล้วกดบันทึกส่งเซิร์ฟว่างไป = บันทึกไม่สำเร็จแบบไม่รู้สาเหตุ
    var serverIds = App.tickerServers.slice();
    if(entry && entry.serverId && serverIds.indexOf(entry.serverId)===-1) serverIds.push(entry.serverId);
    sel.innerHTML = serverIds.map(function(id){
      var s = serverRateById(id);
      return '<option value="'+id+'">'+(s?s.name:id)+'</option>';
    }).join('');
    var durSel = document.getElementById('postAnnounceDuration');
    // แก้ไขประกาศเดิมไม่เสียแต้ม (ระยะเวลาถูกล็อกไว้ไม่ให้แก้อยู่แล้ว) เลยไม่ต้องโชว์ราคาต่อท้าย
    // ตัวเลือกฟรี (cost 0) ของคนที่ไม่มีแพ็กเกจ = ขึ้น 🔒 กดแล้วบอกว่าไม่มีแพ็กเกจ (ดู showNoPackagePopup)
    var freeLocked = !entry && !hasAnyPaidPlan();
    durSel.innerHTML = ANNOUNCE_DURATION_OPTIONS.map(function(o){
      var locked = freeLocked && !o.cost;
      return '<button type="button" class="announce-duration-btn" data-value="'+o.value+'"'+(locked ? ' data-locked="1"' : '')+'>'+o.label+(entry ? '' : '<span class="announce-duration-cost">('+(o.cost ? o.cost+' แต้ม' : 'ฟรี'+(locked ? ' 🔒' : ''))+')</span>')+'</button>';
    }).join('');

    if(entry){
      sel.value = entry.serverId;
      // durationMs คำนวณจาก (expires_at - created_at) ซึ่งคลาดจากค่าใน dropdown อยู่หลักมิลลิวินาที
      // เพราะเวลาเริ่มนับใช้นาฬิกาของเซิร์ฟเวอร์ ไม่ใช่ของเครื่อง — เลยต้องเลือกตัวเลือกที่ใกล้ที่สุด
      // ไม่งั้นช่องนี้จะโชว์ว่างเปล่าตอนกดแก้ไข
      setAnnounceDuration(durSel, ANNOUNCE_DURATION_OPTIONS.reduce(function(a,b){
        return Math.abs(b.value-entry.durationMs) < Math.abs(a.value-entry.durationMs) ? b : a;
      }).value, true);
      document.querySelector('#postAnnounceTitle span').textContent = 'แก้ไขประกาศ';
      document.getElementById('postAnnounceSubmitBtn').textContent = 'บันทึกการแก้ไข';
      document.getElementById('postAnnounceBuyPrice').value = entry.buy!=null ? fmtNum(entry.buy) : '';
    } else {
      setAnnounceDuration(durSel, ANNOUNCE_DEFAULT_DURATION, false);
      document.querySelector('#postAnnounceTitle span').textContent = 'ลงประกาศ รับ M';
      document.getElementById('postAnnounceSubmitBtn').textContent = 'ลงประกาศ';
      document.getElementById('postAnnounceBuyPrice').value = '';
    }
    document.getElementById('postAnnouncementOverlay').hidden = false;
  }
  // เลือกระยะเวลาด้วยปุ่มแทน <select> เพราะ option ปกติลงสีแค่บางส่วนของข้อความไม่ได้
  function setAnnounceDuration(container, value, disabled){
    container.dataset.value = value;
    container.querySelectorAll('.announce-duration-btn').forEach(function(b){
      b.classList.toggle('active', b.dataset.value===String(value));
      b.disabled = !!disabled;
    });
  }
  document.getElementById('postAnnounceDuration').addEventListener('click', function(e){
    var btn = e.target.closest('.announce-duration-btn');
    if(!btn || btn.disabled) return;
    if(btn.dataset.locked){ showNoPackagePopup(); return; }
    setAnnounceDuration(this, btn.dataset.value, false);
  });
  // ประกาศฟรี 12 ชม. เฉพาะคนที่มีแพ็กเกจที่ยังไม่หมดอายุ — แพ็กไหนก็ได้ (ผู้ใช้กำหนด 9 ต.ค. 2569)
  // ต้องตรงกับ post_announcement() ฝั่ง DB (has_bundle/timers/trade/farm_plan · แอดมิน / บัญชีเก่าไม่จำกัด นับว่ามี)
  function hasAnyPaidPlan(){ return hasBundlePlan() || hasTimersPlan() || hasTradePlan() || hasFarmPlan(); }
  function showNoPackagePopup(){
    showConfirm('<b>คุณไม่มีแพ็กเกจ</b><br>ประกาศฟรี 12 ชม. สำหรับสมาชิกที่มีแพ็กเกจ', function(){
      closePostAnnouncement();
      switchPage('pricing');
    }, null, { ok:'ดูแพ็กเกจ', cancel:'ปิด' });
  }
  function closePostAnnouncement(){
    editingAnnouncementId = null;
    document.getElementById('postAnnouncementOverlay').hidden = true;
  }

  document.getElementById('postAnnouncementBtn').addEventListener('click', function(){ openPostAnnouncement(null); });
  document.getElementById('postAnnounceCancelBtn').addEventListener('click', closePostAnnouncement);
  document.querySelector('#postAnnouncementOverlay .confirm-backdrop').addEventListener('click', closePostAnnouncement);

  document.getElementById('postAnnounceBuyPrice').addEventListener('input', function(){
    var digits = this.value.replace(/[^\d]/g,'');
    this.value = digits ? Number(digits).toLocaleString('th-TH') : '';
  });

  // ลงประกาศใหม่ต้องมีลิงก์ Facebook ก่อน (ให้คนที่สนใจติดต่อได้) — ฐานข้อมูลเช็คซ้ำใน post_announcement()
  function hasFacebookUrl(){ return !!(App.profile && String(App.profile.facebook_url||'').trim()); }
  function showFacebookRequiredPopup(){
    showConfirm('<b>กรุณาใส่ลิงก์ Facebook ที่หน้า "ตั้งค่า" ก่อนลงประกาศ</b><br>เพื่อให้คนที่สนใจติดต่อคุณได้', function(){
      closePostAnnouncement();
      switchPage('settings');
      var fb = document.getElementById('stFacebookUrl');
      if(fb){ fb.scrollIntoView({ block:'center' }); fb.focus(); }
    }, null, { ok:'ไปหน้าตั้งค่า', cancel:'ปิด' });
  }

  // ราคาอ้างอิงของตัวกันราคา (รับถูกลงได้ไม่เกิน 50%) — ต้องคิดแบบเดียวกับ announcements_guard (migration 20260929000500 / 000600)
  // แก้ไขในเซิร์ฟเดิม = ราคาอ้างอิงที่ล็อกไว้ตอนลงประกาศ (ref_buy) · ลงใหม่ / ย้ายเซิร์ฟ / ref_buy เป็น 0 หรือว่าง = คิดตามลำดับ
  //   1) ประกาศล่าสุดที่ยังไม่หมดอายุของเซิร์ฟนี้ "ของคนอื่น"  2) ราคาตั้งต้นของแอดมินถ้ามากกว่า 0
  //   3) ประกาศล่าสุดของเซิร์ฟนี้ของใครก็ได้ ภายใน 7 วัน  4) ไม่มีเลย: แก้ไขในเซิร์ฟเดิม = ราคาก่อนแก้ · ลงใหม่ = ไม่ตรวจ
  // ข้อ 1 และ 3 อ่านประกาศของเซิร์ฟนี้ภายใน 7 วันจากฐานข้อมูลตอนกดบันทึก (รวมที่หมดอายุแล้ว — App.rateAnnouncements
  // มีแค่ที่ยังไม่หมดอายุ ใช้แทนไม่ได้ จะเลือกคนละแถวกับฐานข้อมูลแล้วบล็อกราคาที่ฐานข้อมูลยอม) · อ่านไม่สำเร็จ = ไม่ตรวจ
  // ที่หน้าเว็บ ปล่อยให้ฐานข้อมูลตรวจ (ปฏิเสธพร้อมเหตุผลภาษาไทย ลงใหม่ไม่เสียแต้ม) — หน้าเว็บต้องไม่เข้มกว่าฐานข้อมูล
  var REF_RECENT_MS = 7 * 86400000;
  function announcementRefBuy(serverId, editing){
    if(editing && editing.serverId===serverId && editing.refBuy>0) return Promise.resolve(editing.refBuy);
    var now = Date.now(), me = App.session && App.session.id;
    return supa.from('announcements').select('id, buy, user_id, created_at, expires_at')
      .eq('server_id', serverId).gt('created_at', new Date(now - REF_RECENT_MS).toISOString())
      .order('created_at', { ascending:false }).limit(200)
      .then(function(res){
        if(res.error){ console.warn('announcementRefBuy', res.error); return null; }
        var rows = (res.data||[]).filter(function(a){
          var b = Number(a.buy);
          return b>0 && b<1000000 && !(editing && a.id===editing.id);
        });
        // 1) ล่าสุดที่ยังไม่หมดอายุ ของคนอื่น (ประกาศมีอายุไม่เกิน 24 ชม. จึงอยู่ในช่วง 7 วันที่ดึงมาเสมอ)
        var other = rows.filter(function(a){ return Date.parse(a.expires_at) > now && a.user_id !== me; })[0];
        if(other) return Number(other.buy);
        // 2) ราคาตั้งต้นของแอดมิน
        var sv = serverRateById(serverId);
        if(sv && Number(sv.defaultBuy)>0) return Number(sv.defaultBuy);
        // 3) ล่าสุดของเซิร์ฟนี้ ของใครก็ได้ ภายใน 7 วัน
        if(rows.length) return Number(rows[0].buy);
        // 4) ไม่มีเลย: แก้ไขในเซิร์ฟเดิม = ราคาก่อนแก้ · ลงใหม่ = ไม่ตรวจ (ฐานข้อมูลใช้ราคาของประกาศเอง)
        if(editing && editing.serverId===serverId && editing.buy>0 && editing.buy<1000000) return editing.buy;
        return null;
      }, function(err){ console.warn('announcementRefBuy', err); return null; });
  }
  document.getElementById('postAnnounceSubmitBtn').addEventListener('click', function(){
    if(!editingAnnouncementId && !hasFacebookUrl()){ showFacebookRequiredPopup(); return; }
    // เลือกแบบฟรีไว้แต่ไม่มีแพ็กเกจแล้ว (แพ็กหมดระหว่างเปิดหน้าต่าง) — ฐานข้อมูลก็ปฏิเสธเหมือนกัน
    if(!editingAnnouncementId){
      var pickedMs = parseInt(document.getElementById('postAnnounceDuration').dataset.value, 10);
      var picked = ANNOUNCE_DURATION_OPTIONS.filter(function(o){ return o.value===pickedMs; })[0];
      if(picked && !picked.cost && !hasAnyPaidPlan()){ showNoPackagePopup(); return; }
    }
    var serverId = document.getElementById('postAnnounceServer').value;
    if(!serverId){ toast('กรุณาเลือกเซิร์ฟเวอร์'); return; }
    var buyVal = parseFloat(document.getElementById('postAnnounceBuyPrice').value.replace(/,/g,''));
    if(!(buyVal>0)){ toast('กรอกราคารับ M'); return; }
    var editing = editingAnnouncementId ? App.rateAnnouncements.filter(function(a){ return a.id===editingAnnouncementId; })[0] : null;
    // แก้ไขโดยไม่ได้เปลี่ยนราคา/เซิร์ฟ = ฐานข้อมูลไม่ตรวจราคา → หน้าเว็บก็ไม่ตรวจ
    var unchanged = editing && editing.serverId===serverId && editing.buy===buyVal;
    var btn = this;
    if(btn.disabled) return; // กำลังตรวจราคา/บันทึกอยู่ — กดซ้ำไม่ส่งซ้ำ
    btn.disabled = true;
    // จำประกาศที่กำลังแก้ไว้ตั้งแต่ตอนกด — ระหว่างรอตรวจราคา ถ้าปิดหน้าต่าง/เปิดแก้ประกาศอื่น ต้องไม่บันทึก
    // (เดิมอ่าน editingAnnouncementId ตอนบันทึก → ปิดหน้าต่างระหว่างรอ = กลายเป็นลงประกาศใหม่ เสียแต้ม)
    var editId = editingAnnouncementId;
    (unchanged ? Promise.resolve(null) : announcementRefBuy(serverId, editing)).then(function(refBuy){
      if(document.getElementById('postAnnouncementOverlay').hidden || editingAnnouncementId !== editId){ btn.disabled = false; return; }
      var minBuy = refBuy>0 ? refBuy*(1-RATE_MAX_DROP) : 0;
      if(refBuy>0 && buyVal < minBuy){
        btn.disabled = false;
        toast('ราคารับต่ำกว่าราคาปัจจุบัน ('+fmtNum(refBuy)+'บ) เกิน '+Math.round(RATE_MAX_DROP*100)+'% — ต้องไม่ต่ำกว่า '+fmtNum(minBuy)+'บ', 5000);
        return;
      }
      var maxBuy = refBuy>0 ? refBuy*RATE_MAX_RISE : 0;
      if(refBuy>0 && buyVal > maxBuy){
        btn.disabled = false;
        toast('ราคารับสูงกว่าราคาปัจจุบัน ('+fmtNum(refBuy)+'บ) เกิน '+RATE_MAX_RISE+' เท่า — ต้องไม่เกิน '+fmtNum(maxBuy)+'บ', 5000);
        return;
      }
      saveAnnouncement(btn, serverId, buyVal, editId);
    });
  });
  function saveAnnouncement(btn, serverId, buyVal, editId){
    var done = function(msg){
      btn.disabled = false;
      closePostAnnouncement();
      refreshAnnouncementsIfChanged(true);
      toast(msg);
    };
    var failed = function(err){
      btn.disabled = false;
      console.warn('announcement save', err);
      toast('บันทึกประกาศไม่สำเร็จ ลองใหม่อีกครั้ง');
    };
    if(editId){
      // แก้ได้แค่เซิร์ฟเวอร์กับราคา — นาฬิกานับถอยหลังไม่รีเซ็ต (ฝั่ง DB ก็ล็อกไว้ด้วย trigger) ไม่เสียแต้มเพิ่ม
      supa.from('announcements').update({ server_id:serverId, buy:buyVal })
        .eq('id', editId)
        // ฐานข้อมูลปฏิเสธ (P0001 เช่น ราคารับต่ำกว่าราคาปัจจุบันเกิน 50%) → โชว์เหตุผลจริง ลองซ้ำก็ไม่ผ่าน (5 วิ เท่าตัวเช็คในหน้าเว็บ)
        // เน็ตหลุด/โทเค็นหมดอายุ (supabase-js ไม่ reject แต่ส่ง error ภาษาอังกฤษมา) → ข้อความไทยเดิม
        .then(function(res){ if(res.error){ btn.disabled = false; console.warn('announcement save', res.error); toast(res.error.code === 'P0001' ? res.error.message : 'บันทึกประกาศไม่สำเร็จ ลองใหม่อีกครั้ง', res.error.code === 'P0001' ? 5000 : undefined); return; } done('แก้ไขประกาศแล้ว'); }, failed);
    } else {
      var durationMs = parseInt(document.getElementById('postAnnounceDuration').dataset.value, 10);
      // ลงประกาศใหม่เสียแต้มตามระยะเวลา — หักแต้ม+บันทึกประกาศทำในฟังก์ชันเดียวกันฝั่ง DB (atomic)
      // กันแต้มถูกหักแต่ประกาศไม่ขึ้น หรือประกาศขึ้นฟรีโดยไม่หักแต้ม
      supa.rpc('post_announcement', { p_server_id:serverId, p_buy:buyVal, p_duration_ms:durationMs }).then(function(res){
        if(res.error){ btn.disabled = false; toast(res.error.message, 5000); return; }
        refreshProfile();
        done('ลงประกาศแล้ว');
      }, failed);
    }
  }

  // ---------- "ลงประกาศ" dropdown → manage my own announcements ----------
  document.getElementById('tickerPostMenuToggle').addEventListener('click', function(e){
    e.stopPropagation();
    var menu = document.getElementById('tickerPostMenu');
    menu.hidden = !menu.hidden;
  });
  document.addEventListener('click', function(e){
    if(!e.target.closest('.ticker-post-group')) document.getElementById('tickerPostMenu').hidden = true;
  });

  function renderMyAnnouncements(){
    var list = document.getElementById('myAnnouncementsList');
    var mine = App.session ? App.session.id : null;
    var now = Date.now();
    // แอดมินเห็นประกาศของทุกคน ลบได้ทุกอัน (RLS announcements_delete ให้ is_admin ลบได้อยู่แล้ว) — ของคนอื่นแก้ไม่ได้
    // (RLS แก้ได้เฉพาะเจ้าของ) จึงมีแค่ปุ่มลบ · ผู้ใช้ขอ 9 ต.ค. 2569 ไว้ลบประกาศป่วน/ไม่เหมาะสม
    var isAdmin = !!(App.profile && App.profile.role === 'admin');
    document.getElementById('myAnnouncementsTitle').textContent = isAdmin ? 'ประกาศทั้งหมด (แอดมิน)' : 'ประกาศของฉัน';
    var posts = App.rateAnnouncements.filter(function(a){ return (isAdmin || a.userId===mine) && (a.expiresAt==null || a.expiresAt>now); })
                                      .slice().sort(function(a,b){ return b.ts-a.ts; });
    if(!posts.length){
      list.innerHTML = '<p class="my-announce-empty">'+(isAdmin ? 'ยังไม่มีประกาศที่ใช้งานอยู่' : 'คุณยังไม่มีประกาศที่ใช้งานอยู่')+'</p>';
      return;
    }
    list.innerHTML = posts.map(function(a){
      var sv = serverRateById(a.serverId);
      var parts = [];
      if(a.buy!=null) parts.push('<span class="buy">รับ '+fmtNum(a.buy)+'บ</span>');
      var own = a.userId===mine;
      return '<div class="my-announce-row" data-my-announce-id="'+a.id+'">'+
        '<div class="my-announce-row-top"><span>'+(sv?sv.name:a.serverId)+' '+parts.join(' / ')+(own ? '' : ' <span class="my-announce-owner">('+escapeHtml(a.userName||'สมาชิก')+')</span>')+'</span>'+
          '<span class="mr-entry-actions">'+
            (own ? '<button type="button" class="mr-edit" data-my-announce-edit="'+a.id+'" title="แก้ไข">✎</button>' : '')+
            '<button type="button" class="mr-del" data-my-announce-del="'+a.id+'" title="'+(own ? 'ยกเลิกประกาศ' : 'ลบประกาศนี้ (แอดมิน)')+'">🗑</button>'+
          '</span>'+
        '</div>'+
        // data-expires-at → tickTickerCountdowns เดินเวลานี้ทุกวินาทีระหว่างเปิดหน้าต่าง
        (a.expiresAt!=null ? '<div class="my-announce-row-sub" data-expires-at="'+a.expiresAt+'">เหลือเวลา '+fmtDuration(a.expiresAt-now)+'</div>' : '')+
      '</div>';
    }).join('');
  }

  document.getElementById('openMyAnnouncementsBtn').addEventListener('click', function(){
    document.getElementById('tickerPostMenu').hidden = true;
    renderMyAnnouncements();
    document.getElementById('myAnnouncementsOverlay').hidden = false;
  });
  function closeMyAnnouncements(){ document.getElementById('myAnnouncementsOverlay').hidden = true; }
  document.getElementById('myAnnouncementsCloseBtn').addEventListener('click', closeMyAnnouncements);
  document.querySelector('#myAnnouncementsOverlay .confirm-backdrop').addEventListener('click', closeMyAnnouncements);

  document.getElementById('myAnnouncementsList').addEventListener('click', function(e){
    var editBtn = e.target.closest('[data-my-announce-edit]');
    if(editBtn){
      var entry = App.rateAnnouncements.filter(function(a){ return a.id===editBtn.dataset.myAnnounceEdit; })[0];
      if(entry){ closeMyAnnouncements(); openPostAnnouncement(entry); }
      return;
    }
    var delBtn = e.target.closest('[data-my-announce-del]');
    if(delBtn){
      var id = delBtn.dataset.myAnnounceDel;
      // แอดมินลบประกาศของคนอื่น → บอกชื่อเจ้าของในกล่องยืนยัน (ชื่อผ่าน escapeHtml — กล่องยืนยันแสดงเป็น HTML)
      var target = App.rateAnnouncements.filter(function(a){ return a.id===id; })[0];
      var othersPost = !!(target && App.session && target.userId!==App.session.id);
      showConfirm(othersPost ? 'ยืนยันลบประกาศของ <b>'+escapeHtml(target.userName||'สมาชิก')+'</b>? (แอดมิน)' : 'ยืนยันยกเลิกประกาศนี้?', function(){
        supa.from('announcements').delete().eq('id', id).then(function(res){
          if(res.error){ console.warn('announcement delete', res.error); toast('ยกเลิกประกาศไม่สำเร็จ ลองใหม่อีกครั้ง'); return; }
          refreshAnnouncementsIfChanged(true).then(renderMyAnnouncements);
          toast(othersPost ? 'ลบประกาศแล้ว' : 'ยกเลิกประกาศแล้ว');
        }, function(err){ console.warn('announcement delete', err); toast('ยกเลิกประกาศไม่สำเร็จ ลองใหม่อีกครั้ง'); });
      });
    }
  });

  // ---------- ยอดนักฟาร์ม wiring ----------
  document.getElementById('farmServerSelect').addEventListener('change', function(e){
    // กำลังแก้รายการอยู่ → ไม่ให้เปลี่ยนเซิร์ฟ (ไม่งั้นฟอร์มเป็นต้นทุน/เรทของเซิร์ฟอื่น แล้ว "บันทึกการแก้ไข" ย้ายรายการไปเซิร์ฟนั้น)
    if(editingFarmId && farmEditCostBackup && e.target.value !== farmEditCostBackup.serverId){
      e.target.value = farmEditCostBackup.serverId;
      toast('กำลังแก้ไขรายการอยู่ — กดบันทึกการแก้ไขหรือยกเลิกก่อนเปลี่ยนเซิร์ฟเวอร์', 4000);
      return;
    }
    App.farmServerId = e.target.value;
    saveFarmServer();
    farmHistoryPage = 0; // ช่วงเวลา (TF) ที่เลือกไว้คงเดิม — เปลี่ยนเซิร์ฟแค่กลับไปหน้าแรกของประวัติ
    renderFarmExchangeRate();
    renderFarmMapName();
    renderFarmCostItems();
    farmRareLoadForServer(App.farmServerId); // ไอเทมหายากที่จำไว้ของเซิร์ฟที่เลือกใหม่
    renderFarmRareItems();
    renderFarmChart();
    renderFarmHistory();
    // สลับเซิร์ฟแล้วต้องคำนวณใหม่ว่าเซิร์ฟนี้ยังเล่นอยู่ไหม (เปิด/ปิดช่องกรอกตามนั้น)
    renderFarmRetiredState();
  });

  document.getElementById('farmExRateInput').addEventListener('input', function(){
    var digits = this.value.replace(/[^\d]/g,'');
    this.value = digits ? Number(digits).toLocaleString('th-TH') : '';
    App.farmExchangeRates[App.farmServerId] = digits || '';
    saveFarmExchangeRates();
    this.classList.remove('farm-exrate-invalid');
    document.getElementById('farmExRateError').hidden = true;
    updateFarmCostSummary();
  });

  document.getElementById('farmMapInput').addEventListener('input', function(){
    App.farmMapNames[App.farmServerId] = this.value;
    saveFarmMapNames();
  });

  document.getElementById('farmTimeframeSelect').addEventListener('change', function(e){
    farmTimeframe = e.target.value;
    saveTfPick('farmChart', farmTimeframe);
    renderFarmChart();
  });

  document.getElementById('farmUnitToggle').addEventListener('click', function(e){
    var btn = e.target.closest('[data-unit]');
    if(!btn) return;
    farmChartUnit = btn.dataset.unit;
    document.querySelectorAll('#farmUnitToggle .seg-btn').forEach(function(b){ b.classList.toggle('active', b===btn); });
    renderFarmChart();
  });
  // แท่ง/เส้น — จำไว้ในเครื่องนี้ · ปุ่มที่เลือกอัปเดตใน renderFarmChart
  document.getElementById('farmChartTypeToggle').addEventListener('click', function(e){
    var btn = e.target.closest('[data-charttype]');
    if(!btn) return;
    setChartType('farm', btn.dataset.charttype);
    renderFarmChart();
  });

  document.getElementById('farmHistoryRange').addEventListener('change', function(e){
    farmHistoryRange = e.target.value;
    saveTfPick('farmHistory', farmHistoryRange);
    farmHistoryPage = 0;
    renderFarmHistory();
  });
  document.getElementById('farmHistoryPagination').addEventListener('click', function(e){
    if(e.target.closest('#farmHistPrev')){ farmHistoryPage--; renderFarmHistory(); return; }
    if(e.target.closest('#farmHistNext')){ farmHistoryPage++; renderFarmHistory(); return; }
  });
  document.getElementById('farmHistoryPagination').addEventListener('change', function(e){
    if(e.target.id==='farmHistPageSize'){
      FARM_HISTORY_PAGE_SIZE = parseInt(e.target.value, 10) || 5;
      farmHistoryPage = 0;
      renderFarmHistory();
    }
  });

  document.getElementById('farmChartLegend').addEventListener('click', function(e){
    var btn = e.target.closest('[data-farm-legend]');
    if(!btn) return;
    hiddenFarmSeries[btn.dataset.farmLegend] = !hiddenFarmSeries[btn.dataset.farmLegend];
    renderFarmChart();
  });

  document.getElementById('farmSeriesChips').addEventListener('click', function(e){
    var btn = e.target.closest('[data-farm-legend-remove]');
    if(!btn) return;
    hiddenFarmSeries[btn.dataset.farmLegendRemove] = true;
    renderFarmChart();
  });

  document.getElementById('farmSeriesDropdown').addEventListener('click', function(e){
    var btn = e.target.closest('[data-farm-legend-add]');
    if(!btn) return;
    hiddenFarmSeries[btn.dataset.farmLegendAdd] = false;
    renderFarmChart();
    document.getElementById('farmSeriesDropdown').hidden = true;
  });

  document.getElementById('farmSeriesDropdownBtn').addEventListener('click', function(e){
    e.stopPropagation();
    var dd = document.getElementById('farmSeriesDropdown');
    dd.hidden = !dd.hidden;
  });

  document.addEventListener('click', function(e){
    if(!e.target.closest('#farmSeriesFilter')) document.getElementById('farmSeriesDropdown').hidden = true;
  });

  document.getElementById('farmChartSvg').addEventListener('mousemove', handleFarmChartHover);
  document.getElementById('farmChartSvg').addEventListener('mouseleave', hideFarmChartHover);

  document.getElementById('farmCostItems').addEventListener('input', function(e){
    var row = e.target.closest('[data-row-id]');
    if(!row) return;
    var r = farmCostRows(App.farmServerId).filter(function(x){ return x.id===row.dataset.rowId; })[0];
    if(!r) return;
    if(e.target.classList.contains('farm-cost-name')) r.name = e.target.value;
    if(e.target.classList.contains('farm-cost-price')){
      var digits = e.target.value.replace(/[^\d]/g,'');
      r.price = digits;
      e.target.value = digits ? Number(digits).toLocaleString('th-TH') : '';
    }
    if(e.target.classList.contains('farm-cost-qty')) r.qty = e.target.value;
    saveFarmCostItems();
    updateFarmCostSummary();
  });

  document.getElementById('farmCostItems').addEventListener('change', function(e){
    if(!e.target.classList.contains('farm-cost-currency')) return;
    var row = e.target.closest('[data-row-id]');
    if(!row) return;
    var r = farmCostRows(App.farmServerId).filter(function(x){ return x.id===row.dataset.rowId; })[0];
    if(!r) return;
    r.currency = e.target.value;
    saveFarmCostItems();
    updateFarmCostSummary();
  });

  document.getElementById('farmCostItems').addEventListener('click', function(e){
    var btn = e.target.closest('[data-remove-row]');
    if(!btn || btn.disabled) return;
    App.farmCostItems[App.farmServerId] = farmCostRows(App.farmServerId).filter(function(r){ return r.id!==btn.dataset.removeRow; });
    saveFarmCostItems();
    renderFarmCostItems();
  });

  document.getElementById('farmAddCostRowBtn').addEventListener('click', function(){
    farmCostRows(App.farmServerId).push({ id:uid(), name:'', price:'', qty:'', currency:'zeny' });
    saveFarmCostItems();
    renderFarmCostItems();
  });

  document.getElementById('farmRareItems').addEventListener('input', function(e){
    var row = e.target.closest('[data-row-id]');
    if(!row) return;
    var r = farmRareItemRows.filter(function(x){ return x.id===row.dataset.rowId; })[0];
    if(!r) return;
    if(e.target.classList.contains('farm-rare-name')) r.name = e.target.value;
    if(e.target.classList.contains('farm-rare-price')){
      var digits = e.target.value.replace(/[^\d]/g,'');
      e.target.value = digits ? Number(digits).toLocaleString('th-TH') : '';
      r.price = digits;
    }
    if(e.target.classList.contains('farm-rare-qty')){
      r.qty = e.target.value;
      row.classList.toggle('farm-rare-off', farmRareQty(r) === 0);
    }
    saveFarmRareItems();
  });

  document.getElementById('farmRareItems').addEventListener('change', function(e){
    if(!e.target.classList.contains('farm-rare-currency')) return;
    var row = e.target.closest('[data-row-id]');
    if(!row) return;
    var r = farmRareItemRows.filter(function(x){ return x.id===row.dataset.rowId; })[0];
    if(!r) return;
    r.currency = e.target.value;
    saveFarmRareItems();
  });

  document.getElementById('farmRareItems').addEventListener('click', function(e){
    var btn = e.target.closest('[data-remove-rare-row]');
    if(!btn || btn.disabled) return;
    farmRareItemRows = farmRareItemRows.filter(function(r){ return r.id!==btn.dataset.removeRareRow; });
    if(!farmRareItemRows.length) farmRareItemRows = [{ id:uid(), name:'', price:'', qty:'', currency:'zeny' }];
    saveFarmRareItems();
    renderFarmRareItems();
  });

  document.getElementById('farmAddRareItemBtn').addEventListener('click', function(){
    farmRareItemRows.push({ id:uid(), name:'', price:'', qty:'', currency:'zeny' });
    saveFarmRareItems();
    renderFarmRareItems();
  });

  // คำใบ้กันกรอกผิดช่อง: ช่องนี้คือยอดรวมทั้งรอบ โชว์ค่าเฉลี่ยต่อกั้มให้เห็นทันทีถ้ากรอกจำนวนกั้ม > 1
  function updateFarmEarnedHint(){
    var hint = document.getElementById('farmEarnedHint');
    var count = parseInt(document.getElementById('farmCountInput').value, 10) || 1;
    var val = parseFloat((document.getElementById('farmEarnedInput').value||'').replace(/,/g,'')) || 0;
    hint.hidden = !(val>0 && count>1);
    if(!hint.hidden) hint.textContent = '≈ '+fmtNum(Math.round(val/count))+' z/กั้ม (ยอดรวม ÷ '+count+' กั้ม)';
  }
  document.getElementById('farmEarnedInput').addEventListener('input', function(){
    var digits = this.value.replace(/[^\d]/g,'');
    this.value = digits ? Number(digits).toLocaleString('th-TH') : '';
    updateFarmEarnedHint();
  });
  document.getElementById('farmCountInput').addEventListener('input', updateFarmEarnedHint);

  document.getElementById('farmEarnedInput').addEventListener('focus', showFarmOcHint);

  document.getElementById('farmOcHintOkBtn').addEventListener('click', function(){
    farmOcHintAcknowledged = true;
    if(document.getElementById('farmOcHintDontShow').checked){
      persist(App.keys.farmOcHint, true);
    }
    document.getElementById('farmOcHintOverlay').hidden = true;
  });
  document.getElementById('farmOcHintCancelBtn').addEventListener('click', function(){
    document.getElementById('farmOcHintOverlay').hidden = true;
  });
  document.querySelector('#farmOcHintOverlay .confirm-backdrop').addEventListener('click', function(){
    document.getElementById('farmOcHintOverlay').hidden = true;
  });

  document.getElementById('farmOcToggle').addEventListener('click', function(){
    farmOcHintAcknowledged = false;
    farmOcActive = !farmOcActive;
    this.classList.toggle('active', farmOcActive);
    var earnedInput = document.getElementById('farmEarnedInput');
    var raw = parseFloat(earnedInput.value.replace(/,/g,'')) || 0;
    if(farmOcActive){
      var boosted = Math.round(raw * 1.24);
      earnedInput.value = boosted ? fmtNum(boosted) : '';
    } else {
      var base = Math.round(raw / 1.24);
      earnedInput.value = base ? fmtNum(base) : '';
    }
    updateFarmEarnedHint();
  });

  document.getElementById('farmLogConfirm').addEventListener('click', function(){
    // บัญชีฟรี: บันทึกใหม่ได้วันละ 3 ครั้ง (แก้ไขรายการเดิมไม่นับ)
    if(!editingFarmId && freeFarmLeft() <= 0){
      showFreeLimitPopup('บัญชีฟรีบันทึกต้นทุนต่อกั้มได้ '+FREE_FARM_DAILY_MAX+' ครั้งต่อวัน — วันนี้ครบแล้ว'+
        '<span class="confirm-detail">สมัครแพ็กเกจ 1 in 1, 3 in 1 หรือ 4 in 1 เพื่อบันทึกได้ไม่จำกัด (พรุ่งนี้บันทึกแบบฟรีได้อีก '+FREE_FARM_DAILY_MAX+' ครั้ง)</span>');
      return;
    }
    var countInput = document.getElementById('farmCountInput');
    var earnedInput = document.getElementById('farmEarnedInput');
    var count = parseInt(countInput.value, 10) || 1;
    var val = parseFloat(earnedInput.value.replace(/,/g,''));
    if(!val || val<=0){ toast('กรอกยอดที่ฟาร์มได้ก่อน'); return; }
    var costBd = farmCostBreakdown(App.farmServerId);
    if(!(costBd.rate>0)){
      var exRateInput = document.getElementById('farmExRateInput');
      exRateInput.classList.add('farm-exrate-invalid');
      document.getElementById('farmExRateError').hidden = false;
      exRateInput.focus();
      showFarmRateRequiredPopup();
      return;
    }
    if(count<1) count = 1;
    var cost = farmCostTotal(App.farmServerId) * count;
    // แถวที่จำนวนเป็น 0 = รอบนี้ไม่ดรอป → ไม่ลงรายการ (ว่าง = 1 เหมือนเดิม)
    var rareItemsSnapshot = farmRareItemRows
      .filter(function(r){ return ((r.name||'').trim() || (parseFloat(r.price)||0)>0) && farmRareQty(r) > 0; })
      .map(function(r){ return { id:r.id, name:(r.name||'').trim(), price: r.price===''||r.price==null?null:parseFloat(r.price), qty: farmRareQty(r), currency: r.currency||'zeny' }; });
    var rareTotal = rareItemsSnapshot.reduce(function(s,r){
      var lineTotal = (r.price||0)*r.qty;
      return s + (r.currency==='baht' ? farmBahtToZeny(lineTotal, costBd.rate) : lineTotal);
    }, 0);
    var totalEarned = val + rareTotal;
    // จำรายการที่แก้ + ค่าในฟอร์มไว้ตั้งแต่ตอนกด — ระหว่างกล่องยืนยันเปิด ถ้าโหมดแก้ไขหลุด (เดิมอ่าน editingFarmId ตอนยืนยัน
    // หลุดแล้ว = ตกไปทางบันทึกรายการใหม่) ก็ยังแก้รายการเดิมด้วยค่าที่เห็นตอนกด ไม่มีทางกลายเป็นรายการใหม่
    var editId = editingFarmId, ocAtClick = farmOcActive, sidAtClick = App.farmServerId;
    var costItemsAtClick = farmSnapshotCostRows(sidAtClick), exRateAtClick = farmExchangeRate(sidAtClick) || null, mapAtClick = App.farmMapNames[sidAtClick] || '';

    function commitFarmLog(){
      var scrollX = window.scrollX, scrollY = window.scrollY;
      if(editId){
        var entry = App.farmLog.filter(function(e){ return e.id===editId; })[0];
        if(!entry){
          toast('ไม่พบรายการที่แก้ไข (อาจถูกลบไปแล้ว) — ไม่ได้บันทึก');
          if(editingFarmId === editId) cancelFarmEdit();
          return;
        }
        entry.serverId = sidAtClick;
        entry.count = count;
        entry.cost = cost;
        entry.earnedBase = val;
        entry.ocApplied = ocAtClick;
        entry.rareItems = rareItemsSnapshot;
        entry.earned = totalEarned;
        entry.profit = totalEarned-cost;
        entry.costItems = costItemsAtClick;
        entry.exchangeRate = exRateAtClick;
        entry.mapName = mapAtClick;
        saveFarmLog();
        // ยังแก้รายการนี้อยู่ = คืนชุดต้นทุนปัจจุบัน + ล้างฟอร์ม · หลุดไปแล้ว = ถูกคืน/ล้างไปตอนหลุดแล้ว ไม่แตะซ้ำ
        if(editingFarmId === editId){
          restoreFarmEditCostBackup();
          resetFarmEditState();
        }
        renderFarmHistory();
        renderFarmChart();
        preserveFarmViewport(scrollX, scrollY);
        toast('แก้ไขรายการแล้ว');
      } else {
        var newFarmEntry = { id:uid(), ts:Date.now(), serverId:App.farmServerId, count:count, cost:cost, earnedBase:val, ocApplied:farmOcActive, rareItems: rareItemsSnapshot, earned:totalEarned, profit:totalEarned-cost, costItems: farmSnapshotCostRows(App.farmServerId), exchangeRate: farmExchangeRate(App.farmServerId) || null, mapName: App.farmMapNames[App.farmServerId] || '' };
        App.farmLog.push(newFarmEntry);
        saveFarmLog();
        // บันทึกกั้มใหม่: เปิดการ์ดของวันนั้นให้เห็นทุกรายการ + ติดป้าย "ล่าสุด" ที่ใบใหม่ + กลับหน้าแรกของประวัติ
        farmNewEntryId = newFarmEntry.id;
        farmHistoryDayCollapsed[mrDateStr(new Date(newFarmEntry.ts))] = false;
        farmHistoryPage = 0;
        farmOcHintAcknowledged = false;
        earnedInput.value = '';
        countInput.value = '1';
        updateFarmEarnedHint();
        // ไอเทมหายาก: จำชื่อ/ราคาไว้รอบหน้า จำนวนกลับเป็น 0 (= ยังไม่ดรอป) · ตัดแถวว่างเปล่าทิ้ง (เหลืออย่างน้อย 1 แถว)
        farmRareItemRows = farmRareItemRows
          .filter(function(r){ return (r.name||'').trim() || String(r.price==null ? '' : r.price).trim(); })
          .map(function(r){ return { id:r.id, name:(r.name||'').trim(), price:r.price==null ? '' : r.price, qty:'0', currency:r.currency||'zeny' }; });
        if(!farmRareItemRows.length) farmRareItemRows = [{ id:uid(), name:'', price:'', qty:'', currency:'zeny' }];
        saveFarmRareItems();
        renderFarmRareItems();
        renderFarmHistory();
        renderFarmChart();
        toast('บันทึก '+count+' กั้มแล้ว');
      }
    }

    if(editId){
      showConfirm('ยืนยันบันทึกการแก้ไขรายการนี้?', commitFarmLog);
    } else {
      commitFarmLog();
    }
  });

  document.getElementById('farmCancelEdit').addEventListener('click', cancelFarmEdit);

  // Capture phase, not bubble — so this runs before an in-panel click handler
  // (e.g. "+เพิ่ม Slot") re-renders and detaches e.target from the live document,
  // which would otherwise fail every closest() check below and wrongly treat an
  // inside click as "outside". Clicking anywhere outside the farm-cost panel / the
  // history row being edited while an edit is in progress cancels it.
  // ที่ที่คลิกแล้วไม่นับว่า "คลิกนอกการ์ด" (การ์ดต้นทุน / ปุ่มแก้-ลบในประวัติ / กล่องยืนยันและหน้าต่างที่เด้งจากการ์ด)
  function farmEditAllowedTarget(t){
    return !!(t && t.closest && (t.closest('[data-farm-edit]') || t.closest('[data-farm-del]') || t.closest('.panel-farm-cost') ||
      t.closest('#confirmOverlay') || t.closest('#farmRateRequiredOverlay') || t.closest('#farmOcHintOverlay')));
  }
  // ลากเมาส์เลือกตัวเลขในการ์ดแล้วปล่อยนอกการ์ด → เบราว์เซอร์ยิง click ที่พื้นที่ร่วมของจุดกดกับจุดปล่อย (นอกการ์ด)
  // เดิมนับเป็นคลิกนอกการ์ด = ยกเลิกการแก้ไข แล้วพิมพ์ตัวเลขใหม่ + บันทึก กลายเป็นรายการใหม่ (ผู้ใช้เจอจริง 29 ก.ย.)
  // → จำจุดที่เริ่มกด เริ่มกดในการ์ด/ที่ที่อนุญาต = ไม่นับว่าคลิกนอก
  // + จุดที่ปล่อย: ลากจากนอกการ์ดมาปล่อยในการ์ด ก็ไม่นับเป็นคลิกนอก
  var farmPressStartedInside = false, farmPressEndedInside = false;
  document.addEventListener('pointerdown', function(e){ farmPressStartedInside = farmEditAllowedTarget(e.target); farmPressEndedInside = false; }, true);
  document.addEventListener('pointerup', function(e){ farmPressEndedInside = farmEditAllowedTarget(e.target); }, true);
  document.addEventListener('click', function(e){
    if(!editingFarmId) return;
    // นับเฉพาะคลิกภายในหน้ายอดนักฟาร์ม — ไปหน้าอื่น / แถบเมนู / แถบบน (เติมแต้ม การ์ดเรท) / หน้าต่างที่เด้งทับ (เติมแต้ม
    // ลงประกาศ วิธีใช้ เลือกเซิร์ฟ …) อยู่นอก #view-farm = โหมดแก้ไขค้างไว้ ใช้หน้าต่างเหล่านั้นได้ปกติ แล้วกลับมาแก้ต่อได้
    // (เดิมทุกคลิกในหน้าต่างที่เด้งจากหน้านี้ถูกนับเป็นคลิกนอกการ์ด → ถามซ้ำทุกคลิก ใช้หน้าต่างนั้นไม่ได้)
    if(document.getElementById('view-farm').hidden || !e.target.closest('#view-farm')) return;
    // กดช่องยอดที่ฟาร์มได้ → หน้าต่างเตือน OC เด้งขึ้นตอนกดเมาส์ลง แล้วคลิกไปจบบนหน้าต่างนั้น เบราว์เซอร์จึงนับว่าคลิกที่ body
    // (นอกฟอร์ม) — ห้ามถือเป็นการคลิกออกนอกฟอร์ม ไม่งั้นการแก้ไขถูกยกเลิกเองทุกครั้งที่กดช่องยอด
    if(!document.getElementById('farmOcHintOverlay').hidden) return;
    if(farmEditAllowedTarget(e.target) || farmPressStartedInside || farmPressEndedInside) return;
    // เดิมยกเลิกเงียบๆ → ไม่รู้ตัวว่าหลุดโหมดแก้ไข กรอกแล้วกด "บันทึก" กลายเป็นรายการใหม่ (ผู้ใช้ทดสอบ 29 ก.ย.)
    // แก้ค่าไปแล้ว = ถามก่อน (ค่าเริ่มต้นของกล่อง = แก้ต่อ) · ยังไม่ได้แก้อะไร = ยกเลิกพร้อมแจ้ง
    if(farmEditBaseline != null && farmEditFormState() !== farmEditBaseline){
      var askId = editingFarmId;
      showConfirm('<b>ยกเลิกการแก้ไขรายการนี้?</b><br>ค่าที่แก้ไว้จะหายไป', function(){
        if(editingFarmId !== askId) return;
        cancelFarmEdit();
        toast('ยกเลิกการแก้ไขแล้ว');
      }, null, { ok:'ยกเลิกการแก้ไข', cancel:'แก้ต่อ' });
      return;
    }
    cancelFarmEdit();
    toast('ยกเลิกการแก้ไขแล้ว');
  }, true);

  document.getElementById('farmHistoryList').addEventListener('click', function(e){
    var dayToggleBtn = e.target.closest('[data-farm-day-toggle]');
    if(dayToggleBtn){
      var dk = decodeURIComponent(dayToggleBtn.dataset.farmDayToggle);
      var curCollapsed = farmHistoryDayCollapsed.hasOwnProperty(dk) ? farmHistoryDayCollapsed[dk] : true;
      farmHistoryDayCollapsed[dk] = !curCollapsed;
      renderFarmHistory();
      return;
    }
    var editBtn = e.target.closest('[data-farm-edit]');
    if(editBtn){
      var nextEditId = editBtn.dataset.farmEdit;
      // แก้รายการหนึ่งค้างอยู่ (มีค่าที่เปลี่ยน) แล้วกด ✎ อีกรายการ → ถามก่อน ค่าที่แก้ไว้จะหาย
      if(editingFarmId && editingFarmId !== nextEditId && farmEditBaseline != null && farmEditFormState() !== farmEditBaseline){
        showConfirm('<b>แก้รายการอื่นแทน?</b><br>ค่าที่แก้ไว้ในรายการเดิมจะหายไป', function(){ startEditFarmEntry(nextEditId); }, null,
          { ok:'แก้รายการใหม่', cancel:'แก้รายการเดิมต่อ' });
        return;
      }
      startEditFarmEntry(nextEditId);
      return;
    }
    var btn = e.target.closest('[data-farm-del]');
    if(!btn) return;
    var id = btn.dataset.farmDel;
    showConfirm('ยืนยันลบรายการนี้?', function(){
      App.farmLog = App.farmLog.filter(function(x){ return x.id!==id; });
      saveFarmLog();
      if(editingFarmId===id) cancelFarmEdit();
      renderFarmHistory();
      renderFarmChart();
      toast('ลบรายการแล้ว');
    });
  });

  document.getElementById('farmHistoryList').addEventListener('mouseover', function(e){
    var costEl = e.target.closest('.farm-cost-hover');
    if(costEl){ showFarmCostTooltip(costEl); return; }
    var profitEl = e.target.closest('.farm-profit-hover');
    if(profitEl){ showFarmProfitTooltip(profitEl); return; }
    var incomeEl = e.target.closest('.farm-income-hover');
    if(incomeEl){ showFarmIncomeTooltip(incomeEl); return; }
  });
  document.getElementById('farmHistoryList').addEventListener('mouseout', function(e){
    var el = e.target.closest('.farm-cost-hover, .farm-profit-hover, .farm-income-hover');
    if(!el) return;
    document.getElementById('farmCostTooltip').hidden = true;
  });

  // ---------- search & add from catalog ----------
  var searchInput = document.getElementById('searchInput');
  var searchResults = document.getElementById('searchResults');
  // ปุ่มสร้างบอสเอง (Custom) เป็นทางสำรอง — ปุ่มขอบใสไม่เด่นเท่าช่องค้นหา (ผู้ใช้ขอ 12 ต.ค. 2569: เดิม "+ เพิ่มบอส" สีฟ้าเด่นสุด
  // คนเข้าใจผิดว่าเป็นวิธีเพิ่มบอสปกติ แทนที่จะกดเลือกจากช่องค้นหา) · มีทางเดียวกันอยู่ท้ายรายการค้นหาด้วย (searchResultsFoot)
  if(CustomAPI){
    var customAddButton=customNode('button','สร้างบอสเอง');customAddButton.type='button';customAddButton.className='btn btn-ghost';customAddButton.id='addCustomBoss';
    customAddButton.title='สำหรับบอสที่ไม่มีให้เลือกในรายการ — บอสปกติกดเลือกจากช่องค้นหา';
    customAddButton.onclick=function(){openCustomBossModal(null);};searchInput.closest('.search-wrap').after(customAddButton);
  }
  // ท้ายรายการค้นหา (ติดล่างกล่องเสมอ): ไม่เจอบอส → สร้างบอสเอง (เอาชื่อที่พิมพ์ไปใส่ให้) · ข้อมูลบอสไม่ตรง → แจ้ง Admin (ย้ายมาจากช่องค้นหา)
  function searchResultsFoot(){
    return '<div class="search-results-foot">'+
      (CustomAPI ? '<span>ไม่เจอบอสที่ต้องการ?</span><button type="button" class="btn btn-ghost" data-create-custom>+ สร้างบอสเอง</button>' : '')+
      '<small>ข้อมูลบอสไม่ตรง แจ้ง Admin</small></div>';
  }

  function renderSearchResults(){
    var q = searchInput.value.trim().toLowerCase();
    // เรียง A–Z ไม่สนตัวพิมพ์ (ฐานข้อมูลส่งบอสมาตามลำดับที่บันทึก) บอส Custom เรียงปนกันไป · ชื่อเหมือนกันเรียงตามรหัส
    // ตอนพิมพ์ค้นหา: ชื่อที่ขึ้นต้นด้วยคำที่พิมพ์ขึ้นก่อน แล้วค่อยตามด้วยชื่อที่มีคำนั้นอยู่ตรงอื่น (แต่ละกลุ่มเรียง A–Z)
    var matches = CATALOG.concat(visibleCustomCatalog()).filter(function(b){ return !q || b.name.toLowerCase().indexOf(q)!==-1; })
      .sort(function(a, b){
        if(q){
          var aFirst = a.name.toLowerCase().indexOf(q)===0, bFirst = b.name.toLowerCase().indexOf(q)===0;
          if(aFirst!==bFirst) return aFirst ? -1 : 1;
        }
        return a.name.localeCompare(b.name, 'en', { numeric:true, sensitivity:'base' }) || String(a.id).localeCompare(String(b.id));
      });
    if(!matches.length){
      searchResults.innerHTML = '<p class="search-results-empty">ไม่พบ "'+escapeHtml(searchInput.value.trim())+'" ในรายการบอส</p>' + searchResultsFoot();
      searchResults.hidden = false;
      return;
    }
    var hint = q ? '' : '<div class="search-results-hint">บอสทั้งหมดในระบบ</div>';
    searchResults.innerHTML = hint + matches.map(function(b){
      var already = App.db.some(function(d){ return d.id===b.id; });
      return '<div class="search-result-row'+(already?' added':'')+'" data-catalog-id="'+b.id+'">'+
        '<div class="search-result-avatar">'+bossAvatarHtml(b)+'</div>'+
        '<div class="search-result-main"><div class="search-result-title">'+escapeHtml(b.name)+(b.custom ? ' <span class="custom-boss-badge">Custom</span>' : '')+'</div><div class="search-result-sub">เกิดใหม่ทุก '+b.minutes+' นาที • '+escapeHtml(b.loc)+'</div></div>'+
        '<div class="search-result-action">'+(already?'เพิ่มแล้ว ✓':'+ เพิ่ม')+'</div>'+
      '</div>';
    }).join('') + searchResultsFoot();
    searchResults.hidden = false;
  }

  searchInput.addEventListener('input', renderSearchResults);
  searchInput.addEventListener('focus', renderSearchResults);
  // ลิงก์รูปบอส Custom หมดอายุใน 1 ชม. (custom-boss-api.js imageUrl) — เปิดหน้าค้างไว้นานโดยไม่มีอะไรเปลี่ยน แล้วมากดค้นหา
  // บอสที่ยังไม่อยู่ในรายการจะขึ้นรูปเสีย → ใกล้หมดอายุ (เกิน 50 นาที) ให้โหลดบอสใหม่ 1 รอบ (ได้ลิงก์ใหม่) แล้ววาดรายการค้นหาอีกที
  var customImagesRenewing = false;
  searchInput.addEventListener('focus', function(){
    if(customImagesRenewing || !visibleCustomCatalog().length || Date.now() - customCatalogSignedAt < 50*60000) return;
    customImagesRenewing = true;
    Promise.resolve(bossReloadNow()).then(function(){
      customImagesRenewing = false;
      if(!searchResults.hidden) renderSearchResults();
    }, function(){ customImagesRenewing = false; });
  });
  searchInput.addEventListener('keydown', function(e){
    if(e.key==='Escape'){ searchResults.hidden = true; searchInput.blur(); }
  });

  searchResults.addEventListener('click', function(e){
    // "+ สร้างบอสเอง" ท้ายรายการ = ปุ่มสร้างบอสเองด้านบน (ตรวจสิทธิ์ใน openCustomBossModal) + ใส่ชื่อที่พิมพ์ค้นหาไว้ให้
    if(e.target.closest('[data-create-custom]')){
      searchResults.hidden = true;
      openCustomBossModal(null, searchInput.value.trim());
      return;
    }
    if(isFreePartyMember()){ toast('แพ็กเกจฟรี เข้าร่วมปาร์ตี้ เยี่ยมชมเท่านั้น'); return; }
    var row = e.target.closest('.search-result-row');
    if(!row || row.classList.contains('added')) return;
    var boss = CATALOG.concat(visibleCustomCatalog()).filter(function(b){ return b.id===row.dataset.catalogId; })[0];
    if(!boss) return;
    App.db.push(boss);
    renderRoster();
    searchInput.value = '';
    searchResults.hidden = true;
    toast('เพิ่ม '+boss.name+' เข้ารายการแล้ว');
    supaAddBoss(boss.id).then(function(res){
      if(res.error){
        console.error('supaAddBoss', res.error);
        if(App.viewingHostId) refreshPartyAccess();
        App.db = App.db.filter(function(b){ return b.id!==boss.id; });
        renderRoster();
        toast(res.error.message || ('เพิ่ม '+boss.name+' ไม่สำเร็จ ลองใหม่อีกครั้ง'));
      }
    });
  });

  document.addEventListener('click', function(e){
    if(!e.target.closest('.search-wrap')) searchResults.hidden = true;
  });

  // ---------- roster interactions ----------
  document.getElementById('roster').addEventListener('click', function(e){
    var card = e.target.closest('.boss-card');
    if(!card) return;
    var bossId = card.dataset.boss;
    var boss = App.db.filter(function(b){ return b.id===bossId; })[0];
    if(!boss) return;

    var mapEl = e.target.closest('[data-map]');
    if(mapEl){
      if(isFreePartyMember()){ toast('แพ็กเกจฟรี เข้าร่วมปาร์ตี้ เยี่ยมชมเท่านั้น'); return; }
      var rect = mapEl.getBoundingClientRect();
      var x = ((e.clientX - rect.left) / rect.width) * 100;
      var y = ((e.clientY - rect.top) / rect.height) * 100;
      x = Math.max(0, Math.min(100, x)).toFixed(1);
      y = Math.max(0, Math.min(100, y)).toFixed(1);
      App.markers[bossId] = { x:x, y:y };
      renderRoster();
      supaSetBossMarker(bossId, x, y).then(function(res){
        // บันทึกไม่สำเร็จ → บอก + โหลดของจริงจากฐานข้อมูลกลับมา (หมุดกลับที่เดิม) ไม่ค้างหน้าจอที่ไม่ตรงกับที่บันทึกไว้
        if(res.error){ console.error('supaSetBossMarker', res.error); toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'); bossScheduleReload(); }
      });
      return;
    }

    var chip = e.target.closest('.item-chip');
    if(chip){
      var item = chip.dataset.item;
      var arr = App.pendingItems[bossId] || [];
      var pos = arr.indexOf(item);
      if(pos===-1) arr.push(item); else arr.splice(pos,1);
      App.pendingItems[bossId] = arr;
      chip.classList.toggle('selected');
      var dot = chip.querySelector('.dot');
      if(!dot.classList.contains('has-img')) dot.textContent = chip.classList.contains('selected') ? '✓' : '';
      return;
    }

    var btn = e.target.closest('[data-action]');
    if(!btn) return;
    var action = btn.dataset.action;

    if(action==='custom-edit'){ openCustomBossModal(boss); return; }
    if(action==='custom-archive'){
      showConfirm('Archive '+escapeHtml(boss.name)+'? ประวัติเดิมยังคงอยู่', function(){
        var archivedImages=boss.record?[boss.record.image_path,boss.record.map_image_path]:[];
        customTask(function(){ return CustomAPI.rpc('archive_custom_boss', {p_boss_id:boss.rawId}).then(function(){
          // บอสถูกลบออกแล้ว ไม่มีหน้าไหนแสดงรูปนี้อีก — ลบรูปออกจากถัง (ลบไม่สำเร็จไม่กระทบการลบบอส)
          CustomAPI.removeImages(archivedImages).catch(function(err){console.warn('custom boss image cleanup',err);});
        }); });
      }); return;
    }
    if(action==='remove'){
      if(isFreePartyMember()){ toast('แพ็กเกจฟรี เข้าร่วมปาร์ตี้ เยี่ยมชมเท่านั้น'); return; }
      App.db = App.db.filter(function(b){ return b.id!==bossId; });
      delete App.active[bossId];
      delete App.markers[bossId];
      delete App.pendingItems[bossId];
      renderRoster();
      toast('เอา '+boss.name+' ออกจากรายการแล้ว');
      supaRemoveBoss(bossId).then(function(res){
        if(res.error){ console.error('supaRemoveBoss', res.error); toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'); bossScheduleReload(); }
      });
    } else if(action==='kill'){
      if(isFreePartyMember()){ toast('แพ็กเกจฟรี เข้าร่วมปาร์ตี้ เยี่ยมชมเท่านั้น'); return; }
      var minutesInput = card.querySelector('[data-minutes]');
      var rawTimeInput = minutesInput ? minutesInput.value.trim() : '';
      // Empty field = died right now (unchanged default). A non-empty field must parse
      // into a valid time — เช่น 14.35 หรือ 1435 — or the kill doesn't get recorded with
      // wrong data; the field gets a small warning instead of silently using "now".
      var deathTs = rawTimeInput ? parseDeathTimeInput(rawTimeInput) : Date.now();
      if(deathTs==null){
        showFieldTip(minutesInput, 'รูปแบบเวลาไม่ถูกต้อง เช่น 14.35 หรือ 1435');
        return;
      }
      if(killSaving[bossId]) return;
      var items = (App.pendingItems[bossId] || []).slice();
      if(boss.custom){
        // ไม่ผ่านตัวกั้น customBusy ของทั้งแอป (ใช้กับหน้าต่างแก้ไข/ลบบอสเท่านั้น) — เดิมกด MVP บอส Custom ตัวที่ 2
        // ระหว่างตัวแรกยังบันทึกไม่เสร็จ ถูกทิ้งเงียบๆ ไม่บันทึกอะไรเลย · กันกดซ้ำด้วยล็อกรายตัว (killSaving) แทน
        lockKill(bossId);
        CustomAPI.record(customRef(bossId), activeOwnerId(), TIMERS_SERVER, App.session.id,
          new Date(deathTs).toISOString(), items, JSON.stringify([rawTimeInput, items.slice().sort()]), App.profile && App.profile.display_name)
          .then(function(id){
            delete App.pendingItems[bossId]; fired.warn[bossId]=false; fired.threeMin[bossId]=false;
            return customReload().then(function(){
              bossNotifyChanged(); toast('บันทึก Custom Boss แล้ว'); unlockKill(bossId, false);
              // รวมเข้ารายการเดิม (ห่างไม่เกิน 60 วิ): ของคนอื่น = คงเวลาคนแรก · ของตัวเอง = ฐานข้อมูลนับเวลาใหม่ให้
              var rec = App.kills.filter(function(k){ return k.id === id; })[0];
              if(rec) killMergedToast(boss, rec, deathTs, items);
            });
          }, function(err){
            unlockKill(bossId, true); toast((err && err.message) || 'บันทึกไม่สำเร็จ');
            if(/ปาร์ตี้ถูกล็อก/.test((err && err.message) || '')) refreshPartyAccess();
            return customReload();
          }).catch(function(err){ unlockKill(bossId, true); console.error('custom kill', err); });
        return;
      }
      lockKill(bossId);
      var startedByName = App.profile ? App.profile.display_name : null;
      // ชดเชยเวลา UI เล็กน้อยทุกครั้งที่กด "MVP ตายแล้ว" ให้รอบใหม่เร็วขึ้น 3 วินาที
      // โดยคง timestamp เวลาตายจริงและข้อมูลประวัติเดิมไว้
      var targetTime = deathTs + boss.minutes*60000 - 3000;
      // จอเริ่มนับใหม่ทันที แต่ "เวลาร่วมของปาร์ตี้" บันทึกหลังรู้ผลจากฐานข้อมูล: ถ้ารวมเข้ารายการของคนอื่น
      // (มีคนกดไปก่อนภายใน 60 วิ) คงเวลาของคนแรก — คนที่กดคนแรกกดซ้ำได้ และเวลานับใหม่ตามที่กด
      App.active[bossId] = { targetTime: targetTime, startedBy: startedByName };
      // รอบโหลดที่ค้างอยู่อ่านข้อมูลก่อนกด → ห้ามเขียนเวลาเก่าทับ (ดู bossLocalWrite) · ทุกทางด้านล่างโหลดใหม่ให้เอง
      bossDropPendingLoad();
      delete App.pendingItems[bossId];
      fired.warn[bossId] = false; fired.threeMin[bossId] = false;
      renderRoster(); renderStats();
      toast('บันทึกการฆ่า '+boss.name+' แล้ว — เริ่มจับเวลารอบใหม่');
      var writeTimer = function(){
        return supaSetBossTime(bossId, targetTime, startedByName).then(function(r){ if(r && r.error) console.error('supaSetBossTime', r.error); });
      };
      var refreshAfterKill = function(){
        // โหลดใหม่ทั้งชุดอยู่แล้ว → ยกเลิกรอบที่ bossAfterWrite ตั้งไว้ (ไม่ต้องโหลดซ้ำ 2 รอบ)
        // เฉพาะตอนไม่มีการบันทึกอื่นค้างอยู่ — ถ้ามี ให้รอบของการบันทึกนั้นโหลดหลังมันเสร็จตามเดิม
        if(bossWritesInFlight === 0) clearTimeout(bossLive.reloadTimer);
        return Promise.all([ loadUserBosses(), loadKills() ]).then(function(){ renderStats(); renderRoster(); });
      };
      // บันทึกประวัติไม่สำเร็จแต่ตัวจับเวลายังเดินต่อ — โหลดใหม่หลังบันทึกเวลาเสร็จเสมอ (ตอนกดอาจทิ้งรอบโหลดไว้
      // หรือมีรอบที่อ่านค่าก่อนกดจบระหว่างรอ) · เกิดเฉพาะตอนผิดพลาด ไม่เพิ่มภาระปกติ
      var writeTimerOnly = function(){
        return writeTimer().then(bossScheduleReload, bossScheduleReload);
      };
      supa.rpc('record_kill', { p_boss_id: String(boss.id), p_boss_name: boss.name, p_killed_at: new Date(deathTs).toISOString(), p_items: items }).then(function(res){
        if(res.error){
          unlockKill(bossId, true); console.error('record_kill', res.error); toast('บันทึกประวัติการฆ่าไม่สำเร็จ: '+res.error.message);
          // รอบนี้หัวปาร์ตี้บันทึกไว้ก่อนเราเข้าปาร์ตี้ (ฐานข้อมูลไม่ให้รวม) → ไม่เขียนเวลาทับของหัวปาร์ตี้ โหลดเวลาจริงกลับมาแทน
          if(/ก่อนคุณเข้าปาร์ตี้/.test(res.error.message || '')) return refreshAfterKill();
          // ปาร์ตี้ถูกล็อก (แพ็กของหัวปาร์ตี้หมด) → ฐานข้อมูลไม่ให้บันทึก/แก้เวลา → เช็คสิทธิใหม่ให้หน้าล็อกขึ้น
          if(/ปาร์ตี้ถูกล็อก/.test(res.error.message || '')) return refreshPartyAccess();
          writeTimerOnly(); // เหมือนเดิม: ประวัติบันทึกไม่ได้ แต่ตัวจับเวลายังเดินต่อ
          return;
        }
        return supa.from('kills').select('killed_at, killed_by').eq('id', res.data).maybeSingle().then(function(kr){
          var row = (kr && !kr.error) ? kr.data : null;
          // อ่านรายการไม่ได้ → ทำแบบเดิม (ถือเป็นรายการใหม่ บันทึกเวลาตามที่กด)
          var merged = !!row && Date.parse(row.killed_at) !== deathTs;
          var mine = !row || row.killed_by === App.session.id;
          unlockKill(bossId, false);
          if(merged) killMergedToast(boss, { killedById: row.killed_by, ts: Date.parse(row.killed_at) }, deathTs, items);
          return (merged && !mine ? Promise.resolve() : writeTimer()).then(function(){
            bossNotifyChanged();
            return refreshAfterKill();
          });
        });
      }, function(err){ unlockKill(bossId, true); console.error('record_kill', err); toast('บันทึกประวัติการฆ่าไม่สำเร็จ'); writeTimerOnly(); });
    } else if(action==='clear-time'){
      if(isFreePartyMember()){ toast('แพ็กเกจฟรี เข้าร่วมปาร์ตี้ เยี่ยมชมเท่านั้น'); return; }
      // ล้างเวลาที่จับอยู่ทั้งหมด กลับไปเป็น "ยังไม่ได้ฆ่า" — ไม่ใช่แค่เอาส่วนที่ปรับ
      // เวลาออก แต่เลิกจับเวลารอบนี้ทั้งรอบ (เผื่อกดผิดหรืออยากเริ่มนับใหม่)
      delete App.active[bossId];
      fired.warn[bossId] = false; fired.threeMin[bossId] = false;
      renderRoster(); renderStats();
      toast('เคลียร์เวลาของ '+boss.name+' แล้ว');
      supaSetBossTime(bossId, null, null).then(function(res){
        if(res.error){ console.error('supaSetBossTime clear', res.error); toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'); bossScheduleReload(); }
      });
    }
  });

  // ---------- inline death-time correction (Enter to apply while active) ----------
  document.getElementById('roster').addEventListener('keydown', function(e){
    if(e.key!=='Enter') return;
    var input = e.target.closest('[data-minutes]');
    if(!input) return;
    if(isFreePartyMember()){ toast('แพ็กเกจฟรี เข้าร่วมปาร์ตี้ เยี่ยมชมเท่านั้น'); return; }
    var card = input.closest('.boss-card');
    var bossId = card.dataset.boss;
    var boss = App.db.filter(function(b){ return b.id===bossId; })[0];
    var act = App.active[bossId];
    if(!act || !boss) return;
    var raw = input.value.trim();
    if(!raw) return;
    var deathTs = parseDeathTimeInput(raw);
    if(deathTs==null){ showFieldTip(input, 'รูปแบบเวลาไม่ถูกต้อง เช่น 14.35 หรือ 1435'); return; }
    act.targetTime = deathTs + boss.minutes*60000;
    fired.warn[bossId] = false; fired.threeMin[bossId] = false;
    renderRoster();
    toast('ปรับเวลาแล้ว');
    supaSetBossTime(bossId, act.targetTime, act.startedBy).then(function(res){
      // ไม่สำเร็จ → โหลดเวลาจริงกลับมา · ช่องที่กด Enter ถูกวาดใหม่ไปแล้วตอน renderRoster ด้านบน ถ้าตอนนี้กำลังพิมพ์
      // เวลาในการ์ดอื่นอยู่ ปล่อยให้โหลดรอจนพิมพ์เสร็จ (เดิมสั่ง blur ช่องที่กำลังพิมพ์ → โหลดทับ สิ่งที่พิมพ์หาย)
      if(res.error){ console.error('supaSetBossTime adjust', res.error); toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'); bossScheduleReload(); }
    });
  });

  // ---------- history panel ----------
  function openHistory(mode){
    App.historyTab = mode.indexOf('items') === 0 ? 'items' : 'kills';
    // ปุ่ม "ดูทั้งหมด" บนการ์ดสรุปเปิดช่วง "ทั้งหมด" เสมอ (โหมดที่มีคำว่า today เปิดช่วง "วันนี้")
    document.getElementById('historyRange').value = mode.indexOf('today') !== -1 ? 'today' : 'all';
    document.getElementById('historyOverlay').hidden = false;
    renderHistory();
    loadPartyRoster().then(loadDepartedSharerNames).then(renderHistory);
    refreshHuntRange();
  }
  document.querySelectorAll('[data-open-history]').forEach(function(btn){
    btn.addEventListener('click', function(){ openHistory(btn.dataset.openHistory); });
  });
  document.querySelectorAll('[data-close-history]').forEach(function(el){
    el.addEventListener('click', function(){ document.getElementById('historyOverlay').hidden = true; });
  });
  document.getElementById('htabKills').addEventListener('click', function(){ App.historyTab='kills'; renderHistory(); });
  document.getElementById('htabItems').addEventListener('click', function(){ App.historyTab='items'; renderHistory(); });
  document.getElementById('htabBoss').addEventListener('click', function(){ App.historyTab='boss'; renderHistory(); });

  // query ต้องต่อท้ายด้วย .select('id') เพื่อให้รู้ว่าลบได้จริงกี่แถว — ถ้า 0 แถว (ไม่มีสิทธิ/รายการหายไปแล้ว) แจ้งว่าไม่สำเร็จ
  // expected = จำนวนรอบที่บอกไว้ในกล่องยืนยัน — ลบได้น้อยกว่านั้น (เช่น รอบที่สมาชิกเห็นเพราะมีคนหารของให้ แต่ไม่ได้อยู่ในปาร์ตี้ตอนนั้น
  // = ดูได้แต่ลบไม่ได้) ต้องบอกตามจริงว่าลบไปกี่รอบ ไม่ใช่ขึ้นว่าลบครบ
  function runHistoryDelete(query, okMsg, expected){
    return query.then(function(res){
      if(res.error){ console.error('history delete', res.error); toast('ลบไม่สำเร็จ: '+res.error.message); return; }
      var got = (res.data||[]).length;
      if(!got){ toast('ลบไม่สำเร็จ: ไม่มีสิทธิลบ หรือรายการถูกลบไปแล้ว'); return loadKills().then(function(){ renderHistory(); renderStats(); renderRoster(); }); }
      // ลบได้มากกว่าที่บอกไว้ (เช่น มีรอบใหม่เข้ามาระหว่างเปิดกล่องยืนยัน) → บอกจำนวนจริงที่ลบไป
      toast(expected && got < expected ? okMsg+' '+fmtNum(got)+' จาก '+fmtNum(expected)+' การฆ่า — ที่เหลือไม่มีสิทธิลบ'
        : (expected && got > expected ? okMsg+' '+fmtNum(got)+' การฆ่า' : okMsg));
      bossNotifyChanged();
      return loadKills().then(function(){ renderHistory(); renderStats(); renderRoster(); });
    });
  }
  document.getElementById('historyDeleteAll').addEventListener('click', function(){
    var n = App.killStats ? App.killStats.kills : App.kills.length;
    var m = App.killStats ? App.killStats.items : App.kills.reduce(function(s,k){ return s+k.items.length; }, 0);
    if(!n) return;
    // สมาชิกลบได้เฉพาะรอบที่ตัวเองเห็น (ตั้งแต่เข้าปาร์ตี้) — ประวัติก่อนหน้าของหัวปาร์ตี้ไม่ถูกลบ ข้อความต้องบอกตามจริง
    // ยอดที่นับให้ดู (boss_history_stats) รวมประวัติส่วนตัวของสมาชิกด้วย → ลบทั้งของหัวปาร์ตี้และของตัวเอง
    // (RLS คุมจริงว่าแถวไหนลบได้) — ที่เหลือจริงๆ คือรอบของปาร์ตี้อื่นที่มีคนหารของให้ ข้อความ "ที่เหลือไม่มีสิทธิลบ" จึงตรง
    var asMember = !!App.viewingHostId;
    var owners = asMember ? [App.viewingHostId, App.session.id] : [App.session.id];
    showConfirm((asMember ? 'ลบประวัติทั้งหมดที่คุณเห็นในปาร์ตี้นี้ (รวมประวัติส่วนตัวของคุณ) ' : 'ลบประวัติทั้งหมดของปาร์ตี้นี้ ')+n+' การฆ่า · '+m+' ไอเทม (รวมข้อมูลหาร/ยอดขาย)? ลบแล้วกู้คืนไม่ได้', function(){
      runHistoryDelete(supa.from('kills').delete().in('host_id', owners).select('id'), asMember ? 'ลบประวัติที่คุณเห็นแล้ว' : 'ลบประวัติทั้งหมดแล้ว', n);
    });
  });

  document.getElementById('historyList').addEventListener('click', function(e){
    var hm = e.target.closest('[data-history-more]');
    if(hm){
      hm.disabled = true; hm.textContent = 'กำลังโหลด...';
      loadOlderKills().then(loadDepartedSharerNames).then(renderHistory);
      return;
    }
    var dk = e.target.closest('[data-del-kill]');
    if(dk){
      var kill = App.kills.filter(function(k){ return k.id===dk.dataset.delKill; })[0];
      if(!kill) return;
      showConfirm('ลบการฆ่า '+escapeHtml(kill.bossName)+' เมื่อ '+fmtDateTime(kill.ts)+(kill.items.length ? ' พร้อมไอเทม '+kill.items.length+' ชิ้น (รวมข้อมูลหาร/ยอดขาย)' : '')+'? ลบแล้วกู้คืนไม่ได้', function(){
        runHistoryDelete(supa.from('kills').delete().eq('id', kill.id).select('id'), 'ลบรายการแล้ว');
      });
      return;
    }
    var di = e.target.closest('[data-del-item]');
    if(di){
      var item = findKillItem(di.dataset.delItem);
      if(!item) return;
      var pk = App.kills.filter(function(k){ return k.items.indexOf(item)!==-1; })[0];
      showConfirm('ลบไอเทม '+escapeHtml(item.name)+(pk ? ' จาก '+escapeHtml(pk.bossName)+' ('+fmtDateTime(pk.ts)+')' : '')+(item.soldAmount!=null ? ' รวมยอดขาย '+fmtNum(item.soldAmount)+' '+currencyLabel(item.soldCurrency) : '')+'? ลบแล้วกู้คืนไม่ได้', function(){
        runHistoryDelete(supa.from('kill_items').delete().eq('id', item.id).select('id'), 'ลบไอเทมแล้ว');
      });
      return;
    }
    var db = e.target.closest('[data-del-boss]');
    if(db){
      var bid = db.dataset.delBoss;
      var sid = db.dataset.delServer || ''; // '' = การ์ดของรอบเก่าที่ไม่มีเซิร์ฟเวอร์เก็บไว้
      var who = db.dataset.delKiller; // ไม่มี = ทุกคน, 'none' = รอบที่ไม่รู้ว่าใครกด, อื่นๆ = uuid ของคนที่กำลังดูอยู่
      // การ์ดนับเฉพาะรอบในช่วงเวลาที่เลือก (วันนี้/7/30 วัน — บัญชีฟรีถูกล็อกที่วันนี้) → ลบเฉพาะช่วงเดียวกัน
      // (เดิมไม่กรองเวลา: กล่องยืนยันบอก 2 ครั้ง แต่ลบประวัติบอสตัวนั้นทั้งหมดที่เคยบันทึกไว้)
      var gi = App.bossGroupsIndex[bid+''+sid];
      var rangeSince = huntRangeSinceTs();
      var delSince = gi ? gi.since : (rangeSince != null ? new Date(rangeSince).toISOString() : null);
      var ks = App.kills.filter(function(k){ return k.bossId===bid && (k.serverId||'')===sid && (who==null || (k.killedById||'none')===who) && (rangeSince == null || k.ts >= rangeSince); });
      // จำนวนจากฐานข้อมูล (การ์ดที่กดอยู่) — ประวัติในเครื่องอาจโหลดมาไม่ครบ
      var killCount = gi ? gi.kills : ks.length;
      if(!killCount) return;
      var itemCount = gi ? gi.items : ks.reduce(function(s,k){ return s+k.items.length; }, 0);
      var delBossName = gi ? gi.name : ks[0].bossName;
      var killerLabel = who==null ? '' : (App.bossKillersIndex[who] || (ks[0] ? killerNameOf(ks[0]) : ''));
      var scopeText = who==null ? ' ทั้งหมด' : ' เฉพาะรอบที่ '+escapeHtml(killerLabel)+' กด';
      showConfirm('ลบประวัติ '+escapeHtml(delBossName)+scopeText+' '+killCount+' ครั้ง'+(itemCount ? ' พร้อมไอเทม '+itemCount+' ชิ้น (รวมข้อมูลหาร/ยอดขาย)' : '')+(who==null ? '' : ' (ของคนอื่นยังอยู่)')+'? ลบแล้วกู้คืนไม่ได้', function(){
        // ของหัวปาร์ตี้ + ประวัติส่วนตัวของสมาชิกเอง (การ์ดนับรวมทั้งสองแบบ) — RLS คุมจริงว่าลบแถวไหนได้
        var owners = App.viewingHostId ? [App.viewingHostId, App.session.id] : [App.session.id];
        var q = supa.from('kills').delete().in('host_id', owners).eq('boss_id', bid);
        q = sid ? q.eq('server_id', sid) : q.is('server_id', null);
        if(delSince) q = q.gte('killed_at', delSince);
        if(who==='none') q = q.is('killed_by', null); else if(who!=null) q = q.eq('killed_by', who);
        runHistoryDelete(q.select('id'), 'ลบประวัติบอสแล้ว', killCount);
      });
      return;
    }
    var f = e.target.closest('[data-loot-filter]');
    if(f){ lootFilter = f.dataset.lootFilter; renderHistory(); return; }
    var bk = e.target.closest('[data-boss-killer]');
    if(bk){ bossKillerFilter = bk.dataset.bossKiller; renderHistory(); return; }
    // เก็บไว้ = ไม่หาร ไม่ขาย (ยกเลิกได้ กลับเป็นรอแบ่ง) — ไม่ต้องยืนยันเพราะย้อนกลับได้
    var kp = e.target.closest('[data-keep]');
    if(kp){
      if(itemSaving[kp.dataset.keep]) return;
      // เก็บได้เฉพาะของที่ยังไม่ขาย (เงื่อนไขอยู่ที่ฐานข้อมูล) — อีกคนเพิ่งกดขายไป ห้ามกลายเป็นทั้งขายแล้ว+เก็บไว้
      updateKillItem(kp.dataset.keep, { kept_at:new Date().toISOString() }, {
        guard:function(q){ return q.is('sold_amount', null); },
        unchanged:function(now){ return now.soldAmount==null && !now.keptAt; }
      });
      return;
    }
    var ku = e.target.closest('[data-keep-undo]');
    if(ku){ if(itemSaving[ku.dataset.keepUndo]) return; updateKillItem(ku.dataset.keepUndo, { kept_at:null }); return; }
    var sh = e.target.closest('[data-share-toggle]');
    if(sh){
      var it = findKillItem(sh.dataset.shareToggle);
      if(!it || itemSaving[it.id]) return;
      // เขียนเฉพาะถ้ารายชื่อหารในฐานข้อมูลยังเป็นชุดที่เห็นอยู่ — สองคนติ๊กพร้อมกันจากสำเนาเดิม ต้องไม่ลบชื่อที่อีกคนเพิ่งติ๊ก
      var prevShared = it.sharedWith.slice();
      var arr = it.sharedWith.slice();
      var pos = arr.indexOf(sh.dataset.member);
      var shKill = findKillByItem(it.id);
      if(pos===-1 && shKill && !wasInPartyAt(sh.dataset.member, shKill)){ toast('เพิ่มคนนี้ไม่ได้ — ยังไม่ได้อยู่ในปาร์ตี้ตอนได้ของชิ้นนี้'); return; }
      if(pos===-1) arr.push(sh.dataset.member); else arr.splice(pos,1);
      updateKillItem(it.id, { shared: arr.length>0, shared_with: arr }, {
        guard:function(q){ return prevShared.length ? q.eq('shared_with', '{'+prevShared.join(',')+'}') : q.or('shared_with.is.null,shared_with.eq.{}'); },
        unchanged:function(now){ return (now.sharedWith||[]).join(',') === prevShared.join(','); }
      });
      return;
    }
    var ed = e.target.closest('[data-sold-edit]');
    if(ed){ lootEditing = ed.dataset.soldEdit; renderHistory(); return; }
    var cl = e.target.closest('[data-sold-clear]');
    // ยกเลิกขาย = กลับเป็นรอแบ่ง (ล้าง kept_at ด้วย กันแถวที่เคยถูกกดทั้งขาย+เก็บไว้ พลิกเป็น "เก็บไว้")
    if(cl){ if(itemSaving[cl.dataset.soldClear]) return; lootEditing = null; delete soldDraft[cl.dataset.soldClear]; soldPending[cl.dataset.soldClear] = { clear:true }; updateKillItem(cl.dataset.soldClear, { sold_amount:null, sold_at:null, kept_at:null }); return; }
    var sv = e.target.closest('[data-sold-save]');
    if(sv){
      var id = sv.dataset.soldSave;
      if(itemSaving[id]) return;
      var inp = document.querySelector('[data-sold-input="'+id+'"]');
      var cur = document.querySelector('[data-sold-currency="'+id+'"]');
      var amt = parseFloat((inp.value||'').replace(/,/g,''));
      if(!(amt>0)){ showFieldTip(inp, 'กรอกจำนวนที่ขายได้'); return; }
      lootEditing = null;
      delete soldDraft[id];
      var before = findKillItem(id); // สถานะตอนกดบันทึก — ใช้ตัดสินตอนบันทึกไม่สำเร็จ (ดู settleSold / lootRowHtml)
      soldPending[id] = { amount:amt, currency:cur.value, text:inp.value,
        wasSold: !!(before && before.soldAmount!=null), base: before && before.soldAmount!=null ? before.soldAmount : null };
      updateKillItem(id, { sold_amount:amt, sold_currency:cur.value, sold_at:new Date().toISOString(), kept_at:null });
    }
  });
  // ใส่ , คั่นหลักพันให้ช่อง "ขายได้" ระหว่างพิมพ์ เช่น 100000 -> 100,000
  document.getElementById('historyList').addEventListener('input', function(e){
    if(!e.target.classList.contains('sold-amount')) return;
    e.target.value = formatDecimalDisplay(cleanDecimalInput(e.target.value));
  });
  document.getElementById('historyRange').addEventListener('change', function(){ renderHistory(); refreshHuntRange(); });

  // ---------- merchant รับ/ขาย chart controls ----------
  document.getElementById('mrChartTimeframeSelect').addEventListener('change', function(e){
    mrChartTimeframe = e.target.value;
    saveTfPick('mrChart', mrChartTimeframe);
    renderMrChart();
  });
  document.getElementById('mrChartServerSelect').addEventListener('change', function(e){
    mrChartServerId = e.target.value;
    mrChartServerUserChanged = true;
    saveServerPick();
    renderMrChart();
  });
  document.getElementById('mrChartCategoryToggle').addEventListener('click', function(e){
    var btn = e.target.closest('[data-categoryfilter]');
    if(!btn) return;
    mrChartCategoryFilter = btn.dataset.categoryfilter;
    document.querySelectorAll('#mrChartCategoryToggle .seg-btn').forEach(function(b){
      b.classList.toggle('active', b===btn);
    });
    renderMrChart();
  });
  // แท่ง/เส้น — จำไว้ในเครื่องนี้ · ปุ่มที่เลือกอัปเดตใน renderMrChart
  document.getElementById('mrChartTypeToggle').addEventListener('click', function(e){
    var btn = e.target.closest('[data-charttype]');
    if(!btn) return;
    setChartType('mr', btn.dataset.charttype);
    renderMrChart();
  });
  document.getElementById('mrChartLegend').addEventListener('click', function(e){
    var btn = e.target.closest('[data-mr-chart-legend]');
    if(!btn) return;
    hiddenMrChartSeries[btn.dataset.mrChartLegend] = !hiddenMrChartSeries[btn.dataset.mrChartLegend];
    renderMrChart();
  });
  document.getElementById('mrSeriesChips').addEventListener('click', function(e){
    var btn = e.target.closest('[data-mr-legend-remove]');
    if(!btn) return;
    hiddenMrChartSeries[btn.dataset.mrLegendRemove] = true;
    renderMrChart();
  });
  document.getElementById('mrSeriesDropdown').addEventListener('click', function(e){
    var btn = e.target.closest('[data-mr-legend-add]');
    if(!btn) return;
    hiddenMrChartSeries[btn.dataset.mrLegendAdd] = false;
    renderMrChart();
    document.getElementById('mrSeriesDropdown').hidden = true;
  });
  document.getElementById('mrSeriesDropdownBtn').addEventListener('click', function(e){
    e.stopPropagation();
    var dd = document.getElementById('mrSeriesDropdown');
    dd.hidden = !dd.hidden;
  });
  document.addEventListener('click', function(e){
    if(!e.target.closest('#mrSeriesFilter')) document.getElementById('mrSeriesDropdown').hidden = true;
  });
  document.getElementById('mrChartSvg').addEventListener('mousemove', handleMrChartHover);
  document.getElementById('mrChartSvg').addEventListener('mouseleave', hideMrChartHover);

  // ---------- global error surfacing (helps diagnose issues we can't reproduce) ----------
  window.addEventListener('error', function(ev){
    console.error('Unhandled error', ev.error || ev.message);
    try{ toast('เกิดข้อผิดพลาด: '+(ev.message||'unknown')); }catch(e){}
  });

  // การ์ดกรอกรายการเลื่อนตามหน้าจอ (position:sticky ท้าย app.css): ส่งความสูงการ์ดให้ CSS เลือกว่าจะค้างขอบบน
  // (การ์ดอยู่ในจอพอดี) หรือค้างขอบล่าง (การ์ดสูงกว่าจอ ปุ่มบันทึกยังเห็น) — เพิ่ม/ลบแถวรายการ ความสูงเปลี่ยน ก็วัดใหม่เอง
  if(window.ResizeObserver){
    // ความสูงแถบบนของแบนเนอร์ — การ์ดเรทเว้นที่ตามนี้ ไม่ขึ้นไปทับแต้ม/ปุ่มออกจากระบบตอนการ์ดเยอะ
    var utilBarEl = document.getElementById('utilBar');
    new ResizeObserver(function(){
      utilBarEl.closest('.banner-wrap').style.setProperty('--util-bar-h', Math.ceil(utilBarEl.getBoundingClientRect().height)+'px');
    }).observe(utilBarEl);
    var stickyCardRO = new ResizeObserver(function(entries){
      entries.forEach(function(en){
        en.target.style.setProperty('--sticky-card-h', Math.ceil(en.target.getBoundingClientRect().height)+'px');
      });
    });
    [document.getElementById('mrEntryPanel'), document.querySelector('#view-farm .panel-farm-cost')].forEach(function(el){
      if(el) stickyCardRO.observe(el);
    });
  }

  // ---------- boot ----------
  loadCatalog();
  loadItemImages();
  var serversReady = loadServers().then(function(){
    // dropdown เซิร์ฟเวอร์ในฟอร์มสมัคร (เลือก 1 ตอนสมัคร เพิ่มทีหลังได้ที่ตั้งค่า)
    var sel = document.getElementById('rg-server');
    sel.innerHTML = '<option value="">— เลือกเซิร์ฟเวอร์ —</option>'+SERVER_RATES.filter(function(s){ return s.active; }).map(function(s){ return '<option value="'+escapeHtml(s.id)+'">'+escapeHtml(s.name)+'</option>'; }).join('');
  });
  supa.auth.getSession().then(function(res){
    var session = res.data && res.data.session;
    // Landing links choose the existing form; consume the intent once, preserving other URL state.
    var entryUrl = new URL(window.location.href);
    var authMode = entryUrl.searchParams.get('auth');
    var hasAuthIntent = authMode === 'login' || authMode === 'register';
    if(hasAuthIntent) entryUrl.searchParams.delete('auth');
    // ลิงก์ในอีเมลใช้ไม่ได้ (emailLinkError บนสุดของไฟล์): ล้าง error ออกจาก URL ด้วย — รีเฟรชแล้วไม่เด้งซ้ำ ปุ่ม back ไม่พากลับมา
    if(emailLinkError){
      ['error','error_code','error_description'].forEach(function(k){ entryUrl.searchParams.delete(k); });
      if(/(^|&)error(_code|_description)?=/.test(entryUrl.hash.replace(/^#/, ''))) entryUrl.hash = '';
    }
    if(hasAuthIntent || emailLinkError){
      history.replaceState(history.state, '', entryUrl.pathname + entryUrl.search + entryUrl.hash);
    }
    // เพิ่งโหลดหน้าใหม่เพราะถูกเตะออกจากระบบ (ตัวจับ SIGNED_OUT) → บอกครั้งเดียว
    var wasKicked = false;
    try{ wasKicked = sessionStorage.getItem('gum100_kicked') === '1'; sessionStorage.removeItem('gum100_kicked'); }catch(e){}
    if(session){
      enterApp(session.user);
      // ล็อกอินอยู่แล้ว (ลิงก์เสียไม่ทำให้หลุดจากระบบ) — แค่บอกให้รู้ว่าลิงก์นั้นใช้ไม่ได้
      if(emailLinkError) toast('ลิงก์ในอีเมลนี้ใช้ไม่ได้แล้ว (เคยกดไปแล้ว มีอีเมลฉบับใหม่กว่า หรือเกิน 1 ชั่วโมง) — ยังล็อกอินอยู่ ใช้งานต่อได้ตามปกติ', 7000);
    } else {
      enterGuestPreview();
      if(wasKicked) toast('บัญชีนี้เพิ่งถูกใช้ล็อกอินจากที่อื่น กรุณาล็อกอินใหม่', 5000);
      if(emailLinkError){
        // เปิดหน้าต่างเข้าสู่ระบบพร้อมกล่องบอกวิธีขอลิงก์ใหม่ (ลิงก์ยืนยันอีเมล / ลิงก์ตั้งรหัสใหม่)
        openAuthModal(false);
        document.getElementById('authLinkNotice').hidden = false;
      } else if(hasAuthIntent){
        openAuthModal(authMode === 'register');
        document.getElementById(authMode === 'register' ? 'rg-server' : 'li-email').focus();
      }
    }
  });
  setInterval(function(){ tickTimers(); updateSoundLockHint(); updateClock(); tickTickerCountdowns(); }, 1000);
  // กระดานประกาศเป็นของร่วม — เช็คทุก 60 วิ เพื่อให้เห็นประกาศที่คนอื่นเพิ่งลง (โหลดจริงเฉพาะตอนมีอะไรเปลี่ยน)
  // ข้ามตอนซ่อนแท็บ · เช็คทุกหน้า เพราะการ์ดราคารับ M อยู่บนแถบด้านบนทุกหน้า · ผู้เยี่ยมชมก็เช็คด้วย (public_announcements_state)
  setInterval(function(){
    if((App.session || App.isGuest) && !document.hidden) refreshAnnouncementsIfChanged();
  }, 60000);
  document.addEventListener('visibilitychange', function(){
    if((App.session || App.isGuest) && !document.hidden) refreshAnnouncementsIfChanged();
  });

  window.addEventListener('pageshow', function(){
    if(!App.session) return;
    var svSel = document.getElementById('historyServerFilter');
    if(svSel) svSel.value = historyState.serverId;
    renderMerchantHistory();
  });
})();
