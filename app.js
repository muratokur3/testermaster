'use strict';
(() => {
  /* ================= helpers ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2, '0');
  const nowStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const pickNew = a => { let v; do v = pick(a); while (a.length > 1 && v === pickNew.last); pickNew.last = v; return v; };
  const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+[^\s<>"'`.,;:!?)\]}]/gi;
  const linkify = raw => {
    raw = String(raw ?? '');
    let out = '', last = 0;
    for (const m of raw.matchAll(URL_RE)) {
      const u = m[0], href = /^www\./i.test(u) ? 'https://' + u : u;
      out += esc(raw.slice(last, m.index)) + `<a class="lnk" href="${esc(href)}" target="_blank" rel="noopener" title="Yeni sekmede aç">${esc(u)}</a>`;
      last = m.index + u.length;
    }
    return out + esc(raw.slice(last));
  };
  const center = el => { if (!el) return { x: innerWidth / 2, y: innerHeight / 2 }; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* dolu ya da kapalı */ } },
  };

  const idb = {
    open() {
      return new Promise((res, rej) => {
        const r = indexedDB.open('testermaster', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    },
    async get(k) {
      try {
        const db = await this.open();
        return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); });
      } catch { return undefined; }
    },
    async set(k, v) {
      try {
        const db = await this.open();
        await new Promise(res => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; });
      } catch { /* yok say */ }
    },
    async del(k) {
      try {
        const db = await this.open();
        await new Promise(res => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = res; t.onerror = res; });
      } catch { /* yok say */ }
    },
  };

  /* ================= constants ================= */
  const FIELDS = ['senaryo', 'adim', 'baslik', 'ne_yapilacak', 'veri', 'beklenen', 'beklenmeyen', 'durum', 'kritiklik', 'neden', 'tarih'];
  const ALIASES = {
    senaryo: ['senaryo', 'senaryo_adi', 'test_case', 'testcase', 'test', 'scenario'],
    adim: ['adim', 'adim_no', 'step', 'no', 'sira'],
    baslik: ['baslik', 'title', 'adim_basligi'],
    ne_yapilacak: ['ne_yapilacak', 'yapilacak', 'aksiyon', 'islem', 'aciklama', 'action', 'adimlar'],
    veri: ['veri', 'test_verisi', 'kullanilacak_veri', 'data', 'test_data'],
    beklenen: ['beklenen', 'beklenen_sonuc', 'beklenen_yanit', 'expected'],
    beklenmeyen: ['beklenmeyen', 'beklenmeyen_sonuc', 'beklenmeyen_yanit', 'unexpected'],
    durum: ['durum', 'sonuc', 'status', 'result'],
    kritiklik: ['kritiklik', 'kritik_derecesi', 'oncelik', 'severity'],
    neden: ['neden', 'not', 'hata_nedeni', 'reason', 'note'],
    tarih: ['tarih', 'zaman', 'test_tarihi', 'date'],
  };
  const SEV = [['dusuk', '🌱', 'Düşük'], ['orta', '🌼', 'Orta'], ['yuksek', '🔥', 'Yüksek'], ['kritik', '🚨', 'Kritik']];
  const SEV_LABEL = Object.fromEntries(SEV.map(([k, e, l]) => [k, `${e} ${l}`]));
  const STATUS = {
    '': ['🤍', 'Henüz test edilmedi', 'st-none'],
    basarili: ['💚', 'Başarılı', 'st-pass'],
    basarisiz: ['💔', 'Başarısız', 'st-fail'],
    atlandi: ['🙈', 'Atlandı', 'st-skip'],
  };
  const YAY = ['Harikasın! 💖', 'Süpersin! 🌟', 'Miyav, bu da tamam! 🐱', 'Tıkır tıkır! ✨', 'Bravo kraliçe! 👑', 'Çok iyi gidiyorsun 🌸', 'Pırıl pırıl! 💎', 'Yaşasın! 🎀', 'Şahane! 🦋', 'Bir tane daha bitti 🍓',
    'Helal! 👏', 'Oley! 🎉', 'Meow meow 😻', 'Mırrr mırrr 💕', 'Aferin sana! 🍬', 'Puf diye geçti ✨', 'Bug\'lar senden korkuyor 🐞', 'Tık tık, tamam! 🎀', 'Vay be! 🌈', 'Kediler gurur duyuyor 🐾',
    'Cuk diye oturdu 🧩', 'Bu iş sende! 💅', 'Çiçek gibi! 🌷', 'Oh mis! 🍓', 'Patiler havaya! 🐾'];
  const OOPS = ['Hata avcısı iş başında 🔍', 'İyi ki yakaladın! 🐾', 'Olsun, not alalım 📝', 'Yakalandı! 🕵️‍♀️', 'Hıh, kaçamadı! 😼', 'Bug avı başarılı 🐞', 'Kedi gözünden kaçmaz 👀'];
  const VISITORS = [
    ['🦋', 'Pır pır'], ['🐱', 'Miyav miyav'], ['😺', 'Meow'], ['🐈', 'Mırrr'], ['🐰', 'Hop hop'], ['🐥', 'Cik cik'], ['🐝', 'Vızzz'],
    ['🦄', 'Pıtı pıtı'], ['🐞', 'Tıpış tıpış'], ['🐶', 'Hav hav'], ['🐹', 'Kıtır kıtır'], ['🐸', 'Vrak vrak'], ['🦊', 'Hıhı'],
    ['🐼', 'Hımm'], ['🐧', 'Vak vak'], ['🐙', 'Blup blup'], ['🦔', 'Fıs fıs'], ['🐨', 'Uykulu uykulu'],
  ];
  const MOTTOS = ['devam et! 🐾', 'sen bu işi biliyorsun 💪', 'bir bug daha yakala, mama benden 🐟', 'çok iyi gidiyorsun 🌸', 'mola verme, az kaldı 🍓',
    'harika bir testçisin 💖', 'patilerim seninle 🐾', 'bugün bug avı günü 🐞', 'su içmeyi unutma 💧', 'gülümse, test ediyorsun 😊',
    'adım adım zirveye 🏔️', 'kahve molası hak ettin ☕', 'kraliçe testçi geçiyor 👑', 'hata mı? senden kaçamaz 👀', 'tatlı tatlı devam 🍭'];
  const FLOAT = ['💖', '🌸', '✨', '🐱', '🎀', '⭐', '🦋', '🍓', '💕', '🌷', '🐾', '🍭', '☁️', '🌈', '😻', '💗'];

  const SAMPLE_CSV = `senaryo,adim,baslik,ne_yapilacak,veri,beklenen,beklenmeyen,durum,kritiklik,neden,tarih
Giriş - Başarılı,1,Giriş sayfasını aç,Tarayıcıda giriş adresine git,Adres=https://demo.ornek.com/giris,E-posta ve şifre alanları olan giriş formu açılır,Sayfa boş gelir veya hata sayfası görünür,,,,
Giriş - Başarılı,2,Bilgileri girip giriş yap,"E-posta alanına e-postayı yaz
Şifre alanına şifreyi yaz
Giriş Yap butonuna tıkla",E-posta=ayse.test@ornek.com | Şifre=Pembe123!,"Ana sayfa açılır, sağ üstte ""Merhaba Ayşe"" yazar",Hata mesajı çıkar veya giriş formunda kalınır,,,,
Giriş - Başarılı,3,Çıkış yap,"Sağ üstteki profil simgesine tıkla
Çıkış Yap seçeneğini seç",,Giriş sayfasına yönlendirilir,Oturum açık kalır veya ana sayfada kalınır,,,,
Giriş - Hatalı şifre,1,Yanlış şifreyle giriş dene,"E-posta alanına e-postayı yaz
Şifre alanına yanlış şifreyi yaz
Giriş Yap butonuna tıkla",E-posta=ayse.test@ornek.com | Şifre=yanlis000,"""E-posta veya şifre hatalı"" uyarısı görünür, giriş yapılmaz",Giriş başarılı olur veya hiçbir uyarı görünmez,,,,
Sepet,1,Ürün ara,Arama kutusuna ürün adını yaz ve Enter'a bas,Ürün=Pembe kedi kupa,"Sonuçlarda ""Pembe kedi kupa"" listelenir",Sonuç bulunamadı mesajı görünür,,,,
Sepet,2,Sepete 2 adet ekle,"İlk ürünün Sepete Ekle butonuna tıkla
Adet alanını 2 yap",Adet=2,Sepet simgesinde 2 yazar,Adet 1 kalır veya hata çıkar,,,,
Sepet,3,İndirim kodu uygula,"Sepete git
İndirim kodu alanına kodu yaz
Uygula butonuna tıkla",Kod=KEDI10,Toplam tutardan %10 düşülür,Kod geçersiz uyarısı çıkar veya tutar değişmez,,,,
`;

  const AI_PROMPT = `Sen deneyimli bir yazılım test uzmanısın. En alttaki özellik için manuel test adımlarını CSV formatında yaz.

ÇIKTI KURALLARI
1. Sadece CSV ver. Açıklama, giriş cümlesi veya kod bloğu işareti ekleme.
2. İlk satır tam olarak şu başlık satırı olsun:
senaryo,adim,baslik,ne_yapilacak,veri,beklenen,beklenmeyen,durum,kritiklik,neden,tarih
3. Her satır TEK bir test adımıdır. Adımları uygulanacak sırayla yaz.
4. Ayraç virgüldür. Virgül, çift tırnak veya satır sonu içeren hücreyi çift tırnak içine al. Hücre içindeki çift tırnağı iki çift tırnak ("") olarak yaz.
5. Sütunlar:
   - senaryo: Adımın ait olduğu test senaryosunun kısa adı (ör. Giriş - Hatalı şifre). Aynı senaryonun adımları alt alta ve birebir aynı adla yazılır.
   - adim: Senaryo içindeki adım numarası; her senaryoda 1'den başlar.
   - baslik: Adımın kısa ve net başlığı (en fazla 8 kelime).
   - ne_yapilacak: Testçinin yapacağı eylem, emir kipiyle (tıkla, yaz, seç). Birden fazla alt eylem varsa her birini hücre içinde ayrı satıra yaz.
   - veri: Adımda kullanılacak test verisi. Biçim: Etiket=Değer. Birden fazla veri " | " ile ayrılır. Ör: E-posta=ayse@test.com | Şifre=Test123! . Değer kopyalanıp doğrudan yapıştırılacak; değere açıklama veya tırnak ekleme, değerin içinde | kullanma. Veri yoksa boş bırak.
   - beklenen: Adım doğru çalışırsa ne görülmeli; somut ve gözle doğrulanabilir (ekrandaki metin, açılan sayfa, değişen değer).
   - beklenmeyen: Hata sayılacak durumlar (hata mesajı, yanlış sayfa, değişmeyen değer). Yoksa boş bırak.
   - durum, kritiklik, neden, tarih: BOŞ bırak; bunları testçi dolduracak.
6. Olumlu senaryoların yanında olumsuz senaryoları da (hatalı veri, boş alan, sınır değerler, yetkisiz erişim) ayrı senaryolar olarak ekle.

ÖRNEK
senaryo,adim,baslik,ne_yapilacak,veri,beklenen,beklenmeyen,durum,kritiklik,neden,tarih
Giriş - Başarılı,1,Giriş sayfasını aç,Tarayıcıda giriş adresine git,Adres=https://demo.ornek.com/giris,E-posta ve şifre alanları olan giriş formu açılır,Sayfa boş gelir veya hata sayfası görünür,,,,
Giriş - Başarılı,2,Bilgileri girip giriş yap,"E-posta alanına e-postayı yaz
Şifre alanına şifreyi yaz
Giriş Yap butonuna tıkla",E-posta=ayse.test@ornek.com | Şifre=Pembe123!,"Ana sayfa açılır, sağ üstte ""Merhaba Ayşe"" yazar",Hata mesajı çıkar veya giriş formunda kalınır,,,,

TEST EDİLECEK ÖZELLİK
<buraya özelliği, ekranı ve kabul kriterlerini yaz>`;

  /* ================= CSV ================= */
  function normKey(s) {
    return String(s ?? '').trim().toLocaleLowerCase('tr')
      .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }
  function normStatus(v) {
    const k = normKey(v);
    if (['basarili', 'pass', 'passed', 'ok', 'gecti', 'success'].includes(k)) return 'basarili';
    if (['basarisiz', 'fail', 'failed', 'hata', 'kaldi', 'hatali'].includes(k)) return 'basarisiz';
    if (['atlandi', 'atla', 'skip', 'skipped', 'bloke', 'blocked'].includes(k)) return 'atlandi';
    return '';
  }
  function normSev(v) {
    const k = normKey(v);
    if (!k) return '';
    if (['dusuk', 'low', 'minor', 'trivial'].includes(k)) return 'dusuk';
    if (['orta', 'medium', 'normal', 'major'].includes(k)) return 'orta';
    if (['yuksek', 'high'].includes(k)) return 'yuksek';
    if (['kritik', 'critical', 'blocker'].includes(k)) return 'kritik';
    return String(v).trim();
  }
  function detectDelimiter(text) {
    const counts = { ',': 0, ';': 0, '\t': 0 };
    let q = false;
    for (const c of text) {
      if (c === '"') q = !q;
      else if (!q && c === '\n') break;
      else if (!q && c in counts) counts[c]++;
    }
    const [best, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return n ? best : ',';
  }
  function parseCSV(text, d) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === d) { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  const cell = (v, d) => {
    v = v == null ? '' : String(v);
    return /["\r\n]/.test(v) || v.includes(d) || /^\s|\s$/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  const toCSV = () => [S.headers, ...S.rows].map(r => r.map(v => cell(v, S.delim)).join(S.delim)).join('\r\n') + '\r\n';

  function mapColumns(headers) {
    const col = {};
    headers.forEach((h, i) => {
      const k = normKey(h);
      for (const f of FIELDS) if (col[f] == null && ALIASES[f].includes(k)) { col[f] = i; break; }
    });
    for (const f of ['durum', 'kritiklik', 'neden', 'tarih']) if (col[f] == null) { col[f] = headers.length; headers.push(f); }
    return col;
  }

  /* ================= state ================= */
  const S = { fileName: '', headers: [], rows: [], col: {}, delim: ',', idx: 0, handle: null, dirty: false, finishedShown: false, autoTimer: 0, saveTimer: 0, data: [], writing: Promise.resolve() };
  const get = (r, f) => (S.col[f] == null ? '' : (r[S.col[f]] ?? ''));
  const set = (r, f, v) => { r[S.col[f]] = v; };
  const cur = () => S.rows[S.idx];
  const clampIdx = i => Math.min(Math.max(0, i | 0), S.rows.length - 1);

  function parseDoc(text, name) {
    text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    const delim = detectDelimiter(text);
    const all = parseCSV(text, delim).filter(r => r.some(c => c.trim() !== ''));
    if (all.length < 2) throw new Error('Dosyada test adımı bulunamadı 😿');
    const headers = all[0].map(h => h.trim());
    const col = mapColumns(headers);
    if (col.baslik == null && col.ne_yapilacak == null) throw new Error('Sütunlar tanınmadı. Menüden "CSV formatı"na bak 📝');
    const rows = all.slice(1).map(r => { const x = r.slice(); while (x.length < headers.length) x.push(''); return x; });
    return { fileName: name, headers, rows, col, delim };
  }

  function applyDoc(doc, handle = null, idx = null) {
    Object.assign(S, doc);
    S.handle = handle; S.dirty = false;
    S.rows.forEach(r => { set(r, 'durum', normStatus(get(r, 'durum'))); set(r, 'kritiklik', normSev(get(r, 'kritiklik'))); });
    S.finishedShown = S.rows.every(r => get(r, 'durum'));
    S.idx = idx != null ? clampIdx(idx) : Math.max(0, S.rows.findIndex(r => !get(r, 'durum')));
    document.body.classList.add('has-doc');
    backup();
    renderAll(1);
    setSave(handle ? 'linked' : 'local');
  }

  function backup() {
    if (!S.rows.length) return;
    store.set('tm.session', JSON.stringify({ fileName: S.fileName, headers: S.headers, rows: S.rows, delim: S.delim, idx: S.idx, hasHandle: !!S.handle, at: Date.now() }));
  }
  function readSession() {
    try { const s = JSON.parse(store.get('tm.session')); return s && Array.isArray(s.rows) && s.rows.length ? s : null; } catch { return null; }
  }

  /* ================= files ================= */
  const pickerTypes = [{ description: 'CSV dosyası', accept: { 'text/csv': ['.csv'] } }];

  async function openFile() {
    closeMenu();
    if (window.showOpenFilePicker) {
      try {
        const [h] = await window.showOpenFilePicker({ types: pickerTypes, multiple: false });
        await openHandle(h);
      } catch (e) { if (e.name !== 'AbortError') toast(e.message || 'Dosya açılamadı 😿', 'err'); }
    } else $('#fileInput').click();
  }

  async function openHandle(h) {
    const f = await h.getFile();
    applyDoc(parseDoc(await f.text(), f.name), h);
    idb.set('handle', h);
    toast(`${S.rows.length} adım yüklendi 🎀`, 'ok');
    const ok = await requestWrite();
    if (ok) setSave('linked');
  }

  async function openPlainFile(file) {
    try {
      applyDoc(parseDoc(await file.text(), file.name), null);
      idb.del('handle');
      toast(`${S.rows.length} adım yüklendi 🎀`, 'ok');
    } catch (e) { toast(e.message, 'err'); }
  }

  async function requestWrite() {
    if (!S.handle) return false;
    if (!S.handle.queryPermission) return true;
    try {
      let p = await S.handle.queryPermission({ mode: 'readwrite' });
      if (p !== 'granted') p = await S.handle.requestPermission({ mode: 'readwrite' });
      if (p === 'granted') return true;
    } catch { /* izin penceresi açılamadı */ }
    S.handle = null; idb.del('handle'); backup();
    setSave('local');
    toast('Dosyaya yazma izni yok, 💾 ile kaydedebilirsin', 'err');
    return false;
  }

  function writeHandle() {
    S.writing = S.writing.then(async () => {
      if (!S.handle) return false;
      try {
        const w = await S.handle.createWritable();
        await w.write(new Blob(['﻿' + toCSV()], { type: 'text/csv' }));
        await w.close();
        S.dirty = false; setSave('saved');
        return true;
      } catch (e) {
        console.warn(e); setSave('error');
        return false;
      }
    });
    return S.writing;
  }

  function changed() {
    S.dirty = true;
    backup();
    clearTimeout(S.saveTimer);
    if (S.handle) { setSave('saving'); S.saveTimer = setTimeout(writeHandle, 450); }
    else setSave('local');
  }

  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function saveNow() {
    if (!S.rows.length) return;
    clearTimeout(S.saveTimer);
    if (S.handle) {
      if (await requestWrite() && await writeHandle()) { toast('Kaydedildi 💾✨', 'ok'); Sound.copy(); return; }
      if (S.handle) { toast('Kaydedilemedi 😿 Tekrar dene', 'err'); return; }
    }
    if (window.showSaveFilePicker) {
      try {
        const h = await window.showSaveFilePicker({ suggestedName: S.fileName || 'testler.csv', types: pickerTypes });
        S.handle = h; S.fileName = h.name; idb.set('handle', h); backup(); renderHeader();
        if (await writeHandle()) { toast('Kaydedildi 💾✨ Artık otomatik kaydediyorum', 'ok'); Sound.copy(); }
        return;
      } catch (e) { if (e.name === 'AbortError') return; }
    }
    download(S.fileName || 'testler.csv', toCSV());
    S.dirty = false; setSave('local');
    toast('İndirildi 📥', 'ok');
  }

  function setSave(state) {
    const el = $('#saveState');
    const map = {
      saved: [`💾 Kaydedildi ${nowStr().slice(11)}`, 'ok'],
      saving: ['⏳ Kaydediliyor…', ''],
      linked: ['🔗 Dosyaya bağlı', 'ok'],
      error: ['⚠️ Kaydedilemedi', 'err'],
      local: S.dirty ? ['📥 Kaydetmeyi unutma', 'warn'] : ['🌸 Tarayıcıda yedekli', ''],
    };
    const [txt, cls] = map[state] || map.local;
    el.textContent = txt;
    el.className = 'save-state doc-only ' + cls;
    el.title = state === 'local' ? 'Değişiklikler bu tarayıcıda yedekleniyor. Dosyaya yazmak için 💾 butonuna bas.' : '';
  }

  async function resume() {
    const s = readSession();
    if (!s) return;
    const fallback = () => applyDoc({ fileName: s.fileName, headers: s.headers, rows: s.rows, delim: s.delim || ',', col: mapColumns(s.headers) }, null, s.idx);
    const h = s.hasHandle ? await idb.get('handle') : null;
    if (h) {
      try {
        let p = await h.queryPermission({ mode: 'readwrite' });
        if (p !== 'granted') p = await h.requestPermission({ mode: 'readwrite' });
        if (p === 'granted') {
          const f = await h.getFile();
          if (s.at > f.lastModified + 3000) {
            applyDoc({ fileName: f.name, headers: s.headers, rows: s.rows, delim: s.delim || ',', col: mapColumns(s.headers) }, h, s.idx);
            changed();
          } else applyDoc(parseDoc(await f.text(), f.name), h, s.idx);
          toast('Kaldığın yerdesin 💗', 'ok');
          return;
        }
      } catch (e) { console.warn(e); }
      toast('Dosyaya erişilemedi, yedekten açtım 🌸');
    }
    fallback();
  }

  function closeDoc() {
    if (S.dirty && !S.handle && !confirm('Kaydedilmemiş değişiklikler var. Yine de kapatılsın mı? (Tarayıcıdaki yedek duruyor)')) return;
    S.rows = []; S.handle = null; S.dirty = false;
    document.body.classList.remove('has-doc');
    showResume();
  }

  /* ================= render ================= */
  function renderAll(dir = 0) {
    renderHeader(); renderProgress(); renderTimeline(); renderCard(dir); renderActions();
  }

  function renderHeader() {
    const f = $('#fileName');
    f.textContent = '📄 ' + (S.fileName || 'adsız.csv');
    f.title = S.fileName;
  }

  function renderProgress() {
    let p = 0, fl = 0, sk = 0;
    $('#segs').innerHTML = S.rows.map((r, i) => {
      const st = get(r, 'durum');
      if (st === 'basarili') p++; else if (st === 'basarisiz') fl++; else if (st === 'atlandi') sk++;
      return `<i class="seg ${st ? 's-' + st : ''} ${i === S.idx ? 'cur' : ''}" data-i="${i}"></i>`;
    }).join('');
    const done = p + fl + sk, n = S.rows.length;
    $('#progressText').innerHTML = `<span>${done}/${n} tamam · %${n ? Math.round(done / n * 100) : 0}</span><span>💚 ${p} · 💔 ${fl} · 🙈 ${sk}</span>`;
  }

  function renderTimeline() {
    const ol = $('#tl');
    let html = '', prev = null;
    S.rows.forEach((r, i) => {
      const sc = get(r, 'senaryo');
      if (i > 0 && sc !== prev) html += `<li class="tl-sep" title="${esc(sc)}">🎀</li>`;
      prev = sc;
      const st = get(r, 'durum'), sev = get(r, 'kritiklik');
      const no = String(i + 1);
      const cls = ['tl-dot', st && 's-' + st, st === 'basarisiz' && sev && 'sev-' + sev, i === S.idx && 'cur', no.length > 2 && 'long'].filter(Boolean).join(' ');
      html += `<li><button class="${cls}" data-i="${i}" title="${esc((sc ? sc + ' · ' : '') + no + '. ' + get(r, 'baslik'))}">${esc(no)}</button></li>`;
    });
    ol.innerHTML = html;
    ol.querySelector('.cur')?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function splitLines(s) {
    return String(s).split('\n').map(x => x.trim().replace(/^(\d+[.)]|[-•*])\s+/, '')).filter(Boolean);
  }
  function parseData(s) {
    return String(s).split(/\s*\|\s*|\n/).map(x => x.trim()).filter(Boolean).map(x => {
      const m = x.indexOf('=');
      if (m > 0) {
        const k = x.slice(0, m).trim();
        if (k.length <= 40 && !/[/:?&]/.test(k)) return { k, v: x.slice(m + 1).trim() };
      }
      return { k: '', v: x };
    });
  }

  function renderCard(dir) {
    const stage = $('#stage'), inner = $('#stageInner');
    const r = cur(), i = S.idx, n = S.rows.length;
    const st = get(r, 'durum'), sev = get(r, 'kritiklik');
    const scen = get(r, 'senaryo');
    const no = i + 1;
    const scenStep = get(r, 'adim');
    const title = get(r, 'baslik') || `Adım ${no}`;
    const acts = splitLines(get(r, 'ne_yapilacak'));
    const exp = get(r, 'beklenen'), unexp = get(r, 'beklenmeyen');
    S.data = parseData(get(r, 'veri'));
    const [ico, label, cls] = STATUS[st] || STATUS[''];

    const doHtml = !acts.length ? '<p class="muted">Açıklama yok</p>'
      : acts.length === 1 ? `<p>${linkify(acts[0])}</p>`
      : `<ol class="do-list">${acts.map(a => `<li data-act="tick">${linkify(a)}</li>`).join('')}</ol><div class="tap-hint">Yaptıklarına dokunup işaretleyebilirsin ✨</div>`;

    const dataHtml = !S.data.length ? '' : `
      <section class="sec sec-data">
        <h2><span>🔑 Kullanacağın veri</span>${S.data.length > 1 ? '<button class="mini" data-act="copyall">📋 Tümü</button>' : ''}</h2>
        <ul class="data-list">${S.data.map((d, j) => `
          <li>${d.k ? `<span class="dk">${esc(d.k)}</span>` : ''}
            <div class="dv-row">
              <code class="dv" data-copy="${j}" title="Kopyalamak için dokun">${linkify(d.v)}</code>
              <button class="copy" data-copy="${j}">📋<span class="lbl"> Kopyala</span></button>
            </div>
          </li>`).join('')}
        </ul>
      </section>`;

    const expHtml = `
      <div class="expect-grid ${exp && unexp ? 'two' : ''}">
        ${exp ? `<section class="sec sec-exp"><h2>💚 Beklenen sonuç</h2><p>${linkify(exp)}</p></section>` : ''}
        ${unexp ? `<section class="sec sec-unexp"><h2>🚫 Beklenmeyen (hata sayılır)</h2><p>${linkify(unexp)}</p></section>` : ''}
      </div>`;

    let noteHtml = '';
    if (st === 'basarisiz') {
      noteHtml = `
        <section class="note-box">
          <h3>💔 Ne ters gitti?</h3>
          <div class="sev-row">${SEV.map(([k, e, l]) => `<button class="sev sev-${k} ${sev === k ? 'on' : ''}" data-sev="${k}"><span class="e">${e}</span>${l}</button>`).join('')}</div>
          <textarea id="reason" placeholder="Ne oldu? Ne gördün? (ör. &quot;Şifre hatalı&quot; uyarısı yerine boş sayfa açıldı)">${esc(get(r, 'neden'))}</textarea>
          <div class="note-foot"><span class="muted">${sev ? 'Otomatik kaydediliyor 💾' : 'Kritiklik seçmeyi unutma 🌼'}</span><button class="btn primary" data-act="next">${i < n - 1 ? 'Sonraki adım ›' : 'Bitir 🎉'}</button></div>
        </section>`;
    } else if (st === 'atlandi') {
      noteHtml = `
        <section class="note-box skip">
          <h3>🙈 Neden atlandı?</h3>
          <textarea id="reason" placeholder="ör. Test ortamı kapalıydı, önceki adım bloke etti…">${esc(get(r, 'neden'))}</textarea>
          <div class="note-foot"><span class="muted">İstersen boş bırakabilirsin</span><button class="btn primary" data-act="next">${i < n - 1 ? 'Sonraki adım ›' : 'Bitir 🎉'}</button></div>
        </section>`;
    }

    const peekBtn = (j, cls2, lbl) => {
      if (j < 0 || j >= n) return `<button class="${cls2} ghost-slot" tabindex="-1" aria-hidden="true"></button>`;
      const pr = S.rows[j], pst = get(pr, 'durum');
      return `<button class="${cls2}" data-go="${j}"><small>${lbl}</small><span>${pst ? STATUS[pst][0] + ' ' : ''}${j + 1}. ${esc(get(pr, 'baslik'))}</span></button>`;
    };

    const card = document.createElement('article');
    card.className = 'card' + (dir > 0 ? ' in-right' : dir < 0 ? ' in-left' : '');
    card.innerHTML = `
      <div class="card-top">
        ${scen ? `<span class="scen" title="${esc(scen)}">📋 ${esc(scen)}${scenStep ? ` · ${esc(scenStep)}. adım` : ''}</span>` : '<span></span>'}
        <span class="count">${i + 1} / ${n}</span>
      </div>
      <div class="step-head">
        <div class="step-no">${esc(no)}</div>
        <h1 class="step-title">${esc(title)}</h1>
      </div>
      <div class="status-pill ${cls}">${ico} ${label}${st === 'basarisiz' && sev ? ' · ' + esc(SEV_LABEL[sev] || sev) : ''}
        ${st && get(r, 'tarih') ? `<span class="time">· ${esc(get(r, 'tarih'))}</span>` : ''}
        ${st ? '<button class="link-btn" data-act="reset">↺ sıfırla</button>' : ''}
      </div>
      <section class="sec sec-do"><h2>🎯 Ne yapacaksın?</h2>${doHtml}</section>
      ${dataHtml}
      ${expHtml}
      ${noteHtml}
      <nav class="peek">${peekBtn(i - 1, 'pv', '‹ Önceki adım')}${peekBtn(i + 1, 'nx', 'Sonraki adım ›')}</nav>
      <div class="kbd-hint"><kbd>←</kbd> <kbd>→</kbd> gezin · <kbd>B</kbd> başarılı · <kbd>F</kbd> başarısız · <kbd>A</kbd> atla</div>`;

    const keep = dir === 0 ? stage.scrollTop : 0;
    const old = inner.querySelector('.card');
    old ? old.replaceWith(card) : inner.appendChild(card);
    stage.scrollTop = keep;

    const ta = $('#reason', card);
    if (ta) {
      let t = 0;
      ta.addEventListener('input', () => { set(cur(), 'neden', ta.value); clearTimeout(t); t = setTimeout(changed, 350); });
    }
  }

  function renderActions() {
    const st = get(cur(), 'durum');
    $('#btnPass').setAttribute('aria-pressed', st === 'basarili');
    $('#btnFail').setAttribute('aria-pressed', st === 'basarisiz');
    $('#btnSkip').setAttribute('aria-pressed', st === 'atlandi');
    $('#btnPrev').disabled = S.idx === 0;
  }

  /* ================= actions ================= */
  function go(i, dir) {
    clearTimeout(S.autoTimer);
    if (i >= S.rows.length) {
      if (!checkFinished()) { toast('Son adımdasın 🎀 Boş adımlar için 🎯'); Sound.nav(); }
      return;
    }
    if (i < 0 || i === S.idx) return;
    const d = dir ?? Math.sign(i - S.idx);
    S.idx = i;
    backup();
    Sound.nav();
    mascot('idle');
    renderAll(d);
    checkFinished();
  }

  function mark(status, btn) {
    if (!S.rows.length) return;
    clearTimeout(S.autoTimer);
    const r = cur();
    set(r, 'durum', status);
    set(r, 'tarih', nowStr());
    if (status !== 'basarisiz') set(r, 'kritiklik', '');
    if (status === 'basarili') set(r, 'neden', '');
    changed();
    const at = center(btn);

    if (status === 'basarili') {
      Sound.success();
      if (Math.random() < .3) setTimeout(Sound.meow, 260);
      FX.burst(at.x, at.y, { n: 48 });
      mascot('happy');
      toast(pickNew(YAY), 'ok');
      if (Math.random() < .18) setTimeout(visitor, 900);
      renderAll(0);
      if (!checkFinished() && S.idx < S.rows.length - 1) S.autoTimer = setTimeout(() => go(S.idx + 1, 1), 750);
    } else if (status === 'basarisiz') {
     
      Sound.fail();
      FX.burst(at.x, at.y, { n: 14, power: 6, emojis: ['💔', '😿', '💧', '🩹'], confetti: false });
      mascot('sad');
      toast(pickNew(OOPS), 'err');
      renderAll(0);
      const card = $('.card');
      card.classList.add('shake');
      setTimeout(() => { $('.note-box')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' }); }, 120);
    } else {
     
      Sound.skip();
      FX.burst(at.x, at.y, { n: 12, power: 5, emojis: ['🙈', '💨', '🌙', '☁️'], confetti: false });
      mascot('idle');
      renderAll(0);
      setTimeout(() => { $('.note-box')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' }); }, 120);
    }
  }

  function resetStatus() {
    const r = cur();
    set(r, 'durum', ''); set(r, 'kritiklik', ''); set(r, 'tarih', '');
    S.finishedShown = false;
    changed(); Sound.skip(); mascot('idle');
    renderAll(0);
  }

  function clearAll() {
    if (!confirm('Tüm adımların sonuçları (durum, kritiklik, neden, tarih) silinsin mi?')) return;
    S.rows.forEach(r => ['durum', 'kritiklik', 'neden', 'tarih'].forEach(f => set(r, f, '')));
    S.idx = 0; S.finishedShown = false;
    changed(); renderAll(-1);
    toast('Tertemiz! 🧹✨');
  }

  function nextEmpty() {
    const n = S.rows.length;
    for (let k = 1; k <= n; k++) {
      const j = (S.idx + k) % n;
      if (!get(S.rows[j], 'durum')) { go(j); return; }
    }
    toast('Tüm adımlar test edildi 🎉');
  }

  function checkFinished() {
    const done = S.rows.length && S.rows.every(r => get(r, 'durum'));
    if (!done) { S.finishedShown = false; return false; }
    if (S.finishedShown) return false;
    S.finishedShown = true;
    clearTimeout(S.autoTimer);
    setTimeout(showFinish, 850);
    return true;
  }

  function showFinish() {
    let p = 0, f = 0, s = 0;
    const fails = [];
    S.rows.forEach((r, i) => {
      const st = get(r, 'durum');
      if (st === 'basarili') p++;
      else if (st === 'basarisiz') { f++; fails.push(i); }
      else s++;
    });
    $('#finishStats').innerHTML = `<div class="stat p"><b>${p}</b>💚 Başarılı</div><div class="stat f"><b>${f}</b>💔 Başarısız</div><div class="stat s"><b>${s}</b>🙈 Atlandı</div>`;
    $('#finishFails').innerHTML = fails.length ? `<ul class="fail-list">${fails.map(i => {
      const r = S.rows[i], sev = get(r, 'kritiklik');
      return `<li><button data-go="${i}">${i + 1}. ${esc(get(r, 'baslik'))} ${sev ? '· ' + esc(SEV_LABEL[sev] || sev) : ''}<small>${esc(get(r, 'senaryo'))}${get(r, 'neden') ? ' — ' + esc(get(r, 'neden')) : ''}</small></button></li>`;
    }).join('')}</ul>` : '<p class="muted">Hiç hata yok, mükemmelsin! 👑</p>';
    $('#finish').hidden = false;
    Sound.finish();
    setTimeout(Sound.meow, 900);
    FX.rain(140);
  }

  async function copyText(text, el) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0;top:0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch { /* yok */ }
      ta.remove();
    }
    if (!ok) { toast('Kopyalanamadı 😿', 'err'); return false; }
    Sound.copy();
    if (el) {
      const c = center(el);
      FX.burst(c.x, c.y, { n: 12, power: 4.5, emojis: ['💕', '✨', '💖'], confetti: false });
    }
    return true;
  }

  function flashBtn(btn, txt) {
    if (!btn) return;
    if (!btn.dataset.orig) btn.dataset.orig = btn.innerHTML;
    btn.classList.add('done'); btn.innerHTML = txt;
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.classList.remove('done'); btn.innerHTML = btn.dataset.orig; }, 1300);
  }

  function mascot(state) {
    const m = $('#mascot');
    m.dataset.state = state;
    m.classList.remove('bounce'); void m.offsetWidth;
    if (state !== 'idle') m.classList.add('bounce');
    clearTimeout(mascot.t);
    if (state !== 'idle') mascot.t = setTimeout(() => { m.dataset.state = 'idle'; }, 2400);
  }

  /* ================= toast / menu / modals ================= */
  function toast(msg, kind = '') {
    const t = document.createElement('div');
    t.className = 'toast ' + kind; t.textContent = msg;
    const box = $('#toasts');
    while (box.children.length > 2) box.firstChild.remove();
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 1900);
    setTimeout(() => t.remove(), 2400);
  }
  function closeMenu() { $('#menu').hidden = true; }
  function openModal(id) { closeMenu(); $(id).hidden = false; }

  function showResume() {
    const s = readSession(), b = $('#wResume');
    if (!s) { b.hidden = true; return; }
    const col = mapColumns(s.headers.slice());
    const done = s.rows.filter(r => normStatus(r[col.durum])).length;
    b.querySelector('small').textContent = `${s.fileName} · ${done}/${s.rows.length} adım`;
    b.hidden = false;
  }

  /* ================= sound ================= */
  const Sound = (() => {
    let ctx = null, master = null;
    let on = store.get('tm.sound') !== '0';
    const ac = () => {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = .9;
        const comp = ctx.createDynamicsCompressor();
        master.connect(comp).connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    };
    const tone = (freq, t0, dur, type = 'sine', vol = .2, slide) => {
      const c = ac(); if (!c) return;
      const t = c.currentTime + t0;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .015);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + dur + .05);
    };
    const play = fn => (...a) => { if (on) { try { fn(...a); } catch { /* ses yok */ } } };
    return {
      get on() { return on; },
      toggle() { on = !on; store.set('tm.sound', on ? '1' : '0'); return on; },
      success: play(() => {
        [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, i * .07, .4, 'triangle', .17));
        tone(3136, .3, .5, 'sine', .06);
        tone(4186, .38, .4, 'sine', .04);
      }),
      fail: play(() => {
        tone(466, 0, .28, 'triangle', .2, 440);
        tone(392, .26, .55, 'triangle', .2, 300);
      }),
      skip: play(() => tone(660, 0, .14, 'sine', .12, 990)),
      copy: play(() => { tone(1500, 0, .09, 'sine', .14, 2300); tone(2600, .06, .12, 'sine', .06); }),
      nav: play(() => tone(880, 0, .06, 'sine', .05, 1100)),
      chip: play(() => tone(1250, 0, .08, 'triangle', .1, 1500)),
      finish: play(() => {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, i * .08, .5, 'triangle', .15));
        [1046.5, 1318.5, 1568].forEach(f => tone(f, .65, 1.1, 'sine', .1));
      }),
      meow: play(() => {
        const c = ac(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(520, t);
        o.frequency.linearRampToValueAtTime(820, t + .12);
        o.frequency.linearRampToValueAtTime(900, t + .26);
        o.frequency.exponentialRampToValueAtTime(430, t + .62);
        f.type = 'bandpass'; f.Q.value = 5;
        f.frequency.setValueAtTime(900, t);
        f.frequency.linearRampToValueAtTime(2300, t + .2);
        f.frequency.linearRampToValueAtTime(1100, t + .62);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.4, t + .05);
        g.gain.setValueAtTime(.4, t + .36);
        g.gain.exponentialRampToValueAtTime(.0001, t + .66);
        o.connect(f).connect(g).connect(master);
        o.start(t); o.stop(t + .7);
      }),
    };
  })();

  /* ================= effects ================= */
  const FX = (() => {
    const cv = $('#fx'), cx = cv.getContext('2d');
    const COLORS = ['#ff4f9a', '#ff8cc6', '#9d7bff', '#5bd6b0', '#ffd84d', '#7ec8ff', '#ffb3d1'];
    const EMO = ['💖', '💕', '🐱', '⭐', '✨', '🌸', '🎀', '🦋', '😻', '🍓', '🌈'];
    let parts = [], raf = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    addEventListener('resize', resize); resize();

    const add = p => parts.push(Object.assign({ life: 1, rot: rand(0, 6.28), vr: rand(-.25, .25) }, p));
    function burst(x, y, { n = 40, power = 9, emojis = EMO, confetti = true } = {}) {
      if (reduceMotion) n = Math.min(n, 8);
      for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + rand(-1.25, 1.25), sp = power * rand(.45, 1.15);
        const emoji = !confetti || Math.random() < .55;
        add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: .26, decay: rand(.009, .018), size: emoji ? rand(15, 28) : rand(7, 12), ch: emoji ? pick(emojis) : null, color: pick(COLORS) });
      }
      loop();
    }
    function rain(n = 120) {
      if (reduceMotion) n = 20;
      for (let k = 0; k < n; k++) {
        const emoji = Math.random() < .5;
        add({ x: rand(0, innerWidth), y: rand(-innerHeight * .6, -20), vx: rand(-1, 1), vy: rand(1.5, 4), g: .05, decay: rand(.003, .006), size: emoji ? rand(18, 34) : rand(8, 13), ch: emoji ? pick(EMO) : null, color: pick(COLORS) });
      }
      loop();
    }
    function loop() {
      if (raf) return;
      const step = () => {
        cx.clearRect(0, 0, cv.width, cv.height);
        parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 60);
        for (const p of parts) {
          p.vy += p.g; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= p.decay;
          cx.save();
          cx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
          cx.translate(p.x, p.y); cx.rotate(p.rot);
          if (p.ch) { cx.font = `${p.size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(p.ch, 0, 0); }
          else { cx.fillStyle = p.color; cx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
          cx.restore();
        }
        raf = parts.length ? requestAnimationFrame(step) : 0;
        if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
      };
      raf = requestAnimationFrame(step);
    }
    return { burst, rain };
  })();

  function visitor() {
    if (reduceMotion || document.hidden) return;
    const [ani, snd] = pick(VISITORS);
    const W = innerWidth, H = innerHeight;
    const fromLeft = Math.random() < .5;
    const y0 = rand(.2, .75) * H, y1 = rand(.2, .75) * H;
    const x0 = fromLeft ? -90 : W + 90, x1 = fromLeft ? W + 90 : -90;
    const moves = ['flap', 'spin', 'wobble', 'hop'];
    const move = ani === '🦋' || ani === '🐝' ? 'flap' : pick(moves);
    const el = document.createElement('div');
    el.className = 'visitor';
    el.innerHTML = `<div class="bubble" style="--bg:hsl(${rand(0, 360) | 0} 100% 93%);--bd:hsl(${rand(280, 360) | 0} 90% 75%)">${esc(snd)}, ${esc(pick(MOTTOS))}</div><span class="animal ${move}" style="font-size:${rand(40, 58) | 0}px;filter:hue-rotate(${rand(0, 360) | 0}deg) drop-shadow(0 4px 6px rgba(74,44,79,.25))">${ani}</span>`;
    document.body.appendChild(el);
    const pts = [0, .25, .5, .75, 1].map(t => ({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + (t > 0 && t < 1 ? rand(-90, 90) : 0) }));
    const dur = rand(8000, 12000);
    const anim = el.animate(pts.map(p => ({ transform: `translate(${p.x}px, ${p.y}px)` })), { duration: dur, easing: 'ease-in-out' });
    el.querySelector('.bubble').animate([{ opacity: 0, transform: 'translate(-50%, 8px) scale(.6)' }, { opacity: 0, offset: .18 }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)', offset: .26 }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)', offset: .74 }, { opacity: 0, transform: 'translate(-50%, -6px) scale(.8)', offset: .82 }, { opacity: 0 }], { duration: dur, fill: 'both' });
    el.querySelector('.animal').onclick = e => {
      const c = center(e.currentTarget);
      FX.burst(c.x, c.y, { n: 16, power: 6, emojis: ['💖', '💕', '✨', ani], confetti: false });
      Sound.chip();
      el.querySelector('.bubble').textContent = `${snd}! ${pick(YAY)}`;
    };
    anim.onfinish = () => el.remove();
  }
  function scheduleVisitor() {
    setTimeout(() => { visitor(); scheduleVisitor(); }, rand(25000, 55000));
  }

  function floaters() {
    if (reduceMotion) return;
    const box = $('#floaters');
    for (let k = 0; k < 18; k++) {
      const s = document.createElement('span');
      s.textContent = pick(FLOAT);
      s.style.left = rand(0, 100) + '%';
      s.style.fontSize = rand(14, 30) + 'px';
      s.style.animationDuration = rand(18, 34) + 's';
      s.style.animationDelay = -rand(0, 34) + 's';
      s.style.setProperty('--sway', rand(-50, 50) + 'px');
      box.appendChild(s);
    }
  }

  /* ================= wiring ================= */
  function init() {
    const tpl = $('#catTpl');
    $$('.cat-slot').forEach(slot => slot.appendChild(tpl.content.cloneNode(true)));
    floaters();
    setTimeout(visitor, rand(8000, 14000));
    scheduleVisitor();
    $('#btnSound').textContent = Sound.on ? '🔊' : '🔇';
    showResume();

    $('#wOpen').onclick = openFile;
    $('#btnOpen').onclick = openFile;
    $('#wResume').onclick = resume;
    $('#wSample').onclick = () => { applyDoc(parseDoc(SAMPLE_CSV, 'ornek.csv'), null); idb.del('handle'); toast('Örnek yüklendi 🐱 Kaydetmek için 💾', 'ok'); };
    $('#wHelp').onclick = () => openModal('#help');
    $('#btnSave').onclick = saveNow;
    $('#btnNextEmpty').onclick = nextEmpty;
    $('#btnSound').onclick = e => { const on = Sound.toggle(); e.currentTarget.textContent = on ? '🔊' : '🔇'; if (on) Sound.chip(); toast(on ? 'Sesler açık 🔊' : 'Sessiz mod 🔇'); };
    $('#btnMenu').onclick = e => { e.stopPropagation(); $('#menu').hidden = !$('#menu').hidden; };
    $('#btnPrev').onclick = () => go(S.idx - 1, -1);
    $('#btnNext').onclick = () => go(S.idx + 1, 1);
    $('#btnPass').onclick = e => mark('basarili', e.currentTarget);
    $('#btnFail').onclick = e => mark('basarisiz', e.currentTarget);
    $('#btnSkip').onclick = e => mark('atlandi', e.currentTarget);
    $('#finishSave').onclick = saveNow;
    $('#copyPrompt').onclick = async e => { if (await copyText(AI_PROMPT, e.currentTarget)) flashBtn(e.currentTarget, '✓ Kopyalandı! 💕'); };
    $('#dlSample').onclick = () => download('ornek.csv', SAMPLE_CSV.replace(/\n/g, '\r\n'));

    $('#fileInput').onchange = e => { const f = e.target.files[0]; if (f) openPlainFile(f); e.target.value = ''; };

    $('#menu').onclick = e => {
      const m = e.target.closest('[data-m]')?.dataset.m;
      if (!m) return;
      closeMenu();
      if (m === 'help') openModal('#help');
      else if (m === 'open') openFile();
      else if (m === 'download') { download(S.fileName || 'testler.csv', toCSV()); if (!S.handle) { S.dirty = false; setSave('local'); } }
      else if (m === 'sample') download('ornek.csv', SAMPLE_CSV.replace(/\n/g, '\r\n'));
      else if (m === 'clear') clearAll();
      else if (m === 'close') closeDoc();
    };
    document.addEventListener('click', e => { if (!e.target.closest('#menu, #btnMenu')) closeMenu(); });

    $$('.overlay').forEach(o => o.addEventListener('click', e => {
      if (e.target === o || e.target.closest('[data-close]')) o.hidden = true;
      const g = e.target.closest('[data-go]');
      if (g) { o.hidden = true; go(+g.dataset.go); }
    }));

    $('#tl').onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };
    $('#segs').onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };

    $('#stageInner').addEventListener('click', async e => {
      if (e.target.closest('a')) return;
      const t = e.target.closest('[data-act],[data-copy],[data-go],[data-sev]');
      if (!t) return;
      if (t.dataset.copy != null) {
        const j = +t.dataset.copy;
        if (await copyText(S.data[j].v, t)) flashBtn(t.closest('.dv-row').querySelector('.copy'), '✓<span class="lbl"> Kopyalandı</span>');
      } else if (t.dataset.go != null) go(+t.dataset.go);
      else if (t.dataset.sev) {
        set(cur(), 'kritiklik', t.dataset.sev);
        changed(); Sound.chip();
        const c = center(t);
        FX.burst(c.x, c.y, { n: 8, power: 4, emojis: [t.querySelector('.e').textContent], confetti: false });
        const ta = $('#reason'); const val = ta ? ta.value : '';
        renderAll(0);
        if ($('#reason')) { $('#reason').value = val; if (!val) $('#reason').focus({ preventScroll: true }); }
      } else {
        const a = t.dataset.act;
        if (a === 'copyall') { if (await copyText(S.data.map(d => d.k ? `${d.k}: ${d.v}` : d.v).join('\n'), t)) flashBtn(t, '✓ Kopyalandı'); }
        else if (a === 'reset') resetStatus();
        else if (a === 'next') go(S.idx + 1, 1);
        else if (a === 'tick') { t.classList.toggle('done'); Sound.chip(); if (t.classList.contains('done')) { const c = center(t); FX.burst(c.x - t.offsetWidth / 2 + 16, c.y, { n: 5, power: 3, emojis: ['✨', '💖'], confetti: false }); } }
      }
    });

    $('#mascot').onclick = e => { Sound.meow(); mascot('happy'); const c = center(e.currentTarget); FX.burst(c.x, c.y - 10, { n: 14, power: 5, emojis: ['💖', '💕', '🐾', '😻'], confetti: false }); };
    $('.welcome-cat').onclick = e => { Sound.meow(); const c = center(e.currentTarget); FX.burst(c.x, c.y, { n: 20, power: 7, emojis: ['💖', '💕', '🐾', '😻', '✨'], confetti: false }); const w = $('#welcome'); w.dataset.state = 'happy'; setTimeout(() => { w.dataset.state = ''; }, 1500); };

    // tiny sparkle on any button tap
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest('button:not(.act):not(.copy):not(.sev)');
      if (b && !reduceMotion) FX.burst(e.clientX, e.clientY, { n: 4, power: 2.5, emojis: ['✨', '💗'], confetti: false });
    });

    // swipe between steps
    let sx = 0, sy = 0, st = 0;
    const stage = $('#stage');
    stage.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
    stage.addEventListener('touchend', e => {
      if (e.target.closest('textarea, .dv')) return;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Date.now() - st < 600 && Math.abs(dx) > 70 && Math.abs(dy) < 45) go(S.idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { $$('.overlay').forEach(o => { o.hidden = true; }); closeMenu(); if (e.target.matches('textarea, input')) e.target.blur(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(); return; }
      if (!S.rows.length || e.target.matches('textarea, input') || e.ctrlKey || e.metaKey || e.altKey) return;
      if ($$('.overlay').some(o => !o.hidden)) return;
      const k = e.key.toLocaleLowerCase('tr');
      if (e.key === 'ArrowRight') go(S.idx + 1, 1);
      else if (e.key === 'ArrowLeft') go(S.idx - 1, -1);
      else if (k === 'b') mark('basarili', $('#btnPass'));
      else if (k === 'f') mark('basarisiz', $('#btnFail'));
      else if (k === 'a') mark('atlandi', $('#btnSkip'));
      else return;
      e.preventDefault();
    });

    // drag & drop
    let dragDepth = 0;
    addEventListener('dragenter', e => { if (e.dataTransfer?.types.includes('Files')) { dragDepth++; document.body.classList.add('dragging'); } });
    addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); } });
    addEventListener('dragover', e => e.preventDefault());
    addEventListener('drop', async e => {
      e.preventDefault(); dragDepth = 0; document.body.classList.remove('dragging');
      const item = [...(e.dataTransfer?.items || [])].find(i => i.kind === 'file');
      if (!item) return;
      if (item.getAsFileSystemHandle) {
        const hp = item.getAsFileSystemHandle();
        const file = item.getAsFile();
        try { const h = await hp; if (h && h.kind === 'file') { await openHandle(h); return; } } catch (err) { console.warn(err); }
        if (file) { openPlainFile(file); return; }
      }
      const f = item.getAsFile();
      if (f) openPlainFile(f);
    });

    addEventListener('beforeunload', e => { if (S.rows.length && S.dirty && !S.handle) { e.preventDefault(); e.returnValue = ''; } });
  }

  init();
})();
