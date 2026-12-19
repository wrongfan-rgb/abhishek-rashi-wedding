(function () {
  'use strict';
  var TARGET = new Date('2027-02-19T09:00:00+05:30').getTime();
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var byText = function (sel, text) { return $$(sel).filter(function (el) { return el.textContent.indexOf(text) !== -1; })[0]; };

  var cover = $('section[aria-label="Invitation cover"]');
  var inside = $('#inside');
  var openBtn = $('button', cover);

  // Guest name from ?to=Name
  try {
    var to = new URLSearchParams(window.location.search).get('to');
    if (to) $$('.guest-name').forEach(function (el) { el.textContent = to.slice(0, 40); });
  } catch (e) {}

  // ---------- music ----------
  var ac = null, bus = null, musTimer = null, playing = false;
  var musicBtn = $('#music');
  function setMusicIcon() {
    musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    musicBtn.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    musicBtn.title = playing ? 'Pause music' : 'Play music';
    $('.mus-on', musicBtn).style.display = playing ? 'flex' : 'none';
    $('.mus-off', musicBtn).style.display = playing ? 'none' : 'block';
  }
  function buildMusic() {
    var AC = window.AudioContext || window.webkitAudioContext;
    ac = new AC();
    var master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    master.gain.linearRampToValueAtTime(0.9, ac.currentTime + 3);
    var len = Math.floor(ac.sampleRate * 3.2), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    var verb = ac.createConvolver(); verb.buffer = ir;
    var wet = ac.createGain(); wet.gain.value = 0.45; verb.connect(wet); wet.connect(master);
    var dry = ac.createGain(); dry.gain.value = 0.6; dry.connect(master);
    var tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2600; tone.connect(dry); tone.connect(verb);
    bus = tone;
    var droneGain = ac.createGain(); droneGain.gain.value = 0.035; droneGain.connect(tone);
    [130.81, 196.0, 261.63].forEach(function (f, i) {
      var o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      var g = ac.createGain(); g.gain.value = i === 0 ? 1 : 0.45;
      var lfo = ac.createOscillator(); lfo.frequency.value = 0.07 + i * 0.04;
      var lg = ac.createGain(); lg.gain.value = 0.3; lfo.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(droneGain); o.start(); lfo.start();
    });
    var scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    var phrases = [[0, 2, 3, 4, 3, 2], [4, 5, 4, 3, 2, 3], [2, 3, 5, 6, 5, 4], [5, 4, 3, 2, 1, 0], [3, 4, 5, 7, 6, 5], [4, 3, 2, 3, 2, 0]];
    var step = 0, phrase = 0, next = ac.currentTime + 1.2;
    function pluck(t, f, v) {
      var o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      var o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2;
      var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      var g2 = ac.createGain(); g2.gain.value = 0.18;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus);
      o.start(t); o2.start(t); o.stop(t + 2.8); o2.stop(t + 2.8);
    }
    musTimer = setInterval(function () {
      if (!ac || ac.state !== 'running') return;
      while (next < ac.currentTime + 1.5) {
        var ph = phrases[phrase % phrases.length], note = ph[step];
        var dur = step === ph.length - 1 ? 1.8 : (step % 2 ? 0.55 : 0.75);
        pluck(next, scale[note], step === 0 ? 0.075 : 0.055);
        if (step === 0) pluck(next, scale[note] / 2, 0.03);
        next += dur; step++;
        if (step >= ph.length) { step = 0; phrase++; next += 0.9; }
      }
    }, 400);
  }
  function toggleMusic() {
    try {
      if (!ac) { buildMusic(); playing = true; }
      else if (playing) { ac.suspend(); playing = false; }
      else { ac.resume(); playing = true; }
    } catch (e) {}
    setMusicIcon();
  }
  musicBtn.addEventListener('click', toggleMusic);
  setMusicIcon();

  // ---------- reveal on scroll ----------
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
  function observeAll() {
    $$('.rv, .rv-zoom', inside).forEach(function (el) {
      el.classList.remove('on');
      if (io) io.observe(el); else el.classList.add('on');
    });
  }

  // ---------- open / back ----------
  var coverBase = cover.getAttribute('style');
  openBtn.addEventListener('click', function () {
    cover.style.opacity = '0'; cover.style.transform = 'scale(1.04)'; cover.style.filter = 'blur(6px)';
    if (!playing) toggleMusic();
    setTimeout(function () {
      cover.style.display = 'none';
      inside.style.display = '';
      var veil = $('.veil', inside);
      if (veil) { veil.classList.remove('veil'); void veil.offsetWidth; veil.classList.add('veil'); }
      window.scrollTo(0, 0);
      observeAll();
      onScroll();
    }, 1300);
  });
  var backBtn = $('#back-to-start');
  if (backBtn) backBtn.addEventListener('click', function () {
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    setTimeout(function () {
      window.scrollTo(0, 0);
      inside.style.display = 'none';
      cover.setAttribute('style', coverBase);
      $$('.rise', cover).forEach(function (el) { el.classList.remove('rise'); void el.offsetWidth; el.classList.add('rise'); });
    }, 700);
  });

  // ---------- countdown ----------
  var cd = $$('div', inside).filter(function (d) { return (d.getAttribute('style') || '').indexOf('tabular-nums') !== -1; });
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var diff = Math.max(0, TARGET - Date.now());
    var v = [Math.floor(diff / 86400000), Math.floor(diff / 3600000) % 24, Math.floor(diff / 60000) % 60, Math.floor(diff / 1000) % 60];
    cd.forEach(function (el, i) { if (i < 4) el.textContent = pad(v[i]); });
  }
  tick(); setInterval(tick, 1000);

  // ---------- save the date: antarpat veil ----------
  var date = $('#date');
  var sticky = date && date.firstElementChild;
  var curtain = sticky && $('.door', sticky);
  var sd = sticky && Array.prototype.filter.call(sticky.children, function (c) { return !c.classList.contains('door'); })[0];
  var hint = curtain && $('[data-hint]', curtain);
  var fit = 1, fitW = 0, fitH = 0, raf = 0;
  function measureFit() {
    var prev = sd.style.transform; sd.style.transform = 'none';
    var top = Infinity, bottom = -Infinity;
    Array.prototype.forEach.call(sd.children, function (c) { var b = c.getBoundingClientRect(); top = Math.min(top, b.top); bottom = Math.max(bottom, b.bottom); });
    sd.style.transform = prev;
    var need = bottom - top, avail = sd.clientHeight - 24;
    fit = need > 0 && avail > 0 ? Math.min(1, avail / need) : 1;
  }
  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (!date || !sd || inside.style.display === 'none') return;
      var vh = window.innerHeight, r = date.getBoundingClientRect();
      var span = Math.max(1, r.height - vh);
      var p = Math.min(1, Math.max(0, (-r.top - vh * 0.04) / (span * 0.7)));
      if (reduce) p = 1;
      var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      if (fitW !== window.innerWidth || fitH !== sd.clientHeight) { fitW = window.innerWidth; fitH = sd.clientHeight; measureFit(); }
      if (curtain) { curtain.style.transform = 'translateY(' + (e * 104).toFixed(2) + '%)'; curtain.style.opacity = (1 - Math.max(0, e - 0.7) / 0.3 * 0.4).toFixed(3); }
      if (hint) hint.style.opacity = Math.max(0, 1 - p * 4).toFixed(3);
      sd.style.opacity = (0.25 + 0.75 * e).toFixed(3);
      sd.style.transform = 'scale(' + (fit * (0.92 + 0.08 * e)).toFixed(4) + ')';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { fitW = 0; onScroll(); });

  // ---------- carousel ----------
  var track = $('.track', inside);
  var slides = track ? $$('.slide', track) : [];
  var dots = $$('[data-dot]', inside);
  var cur = 0;
  function paint() {
    slides.forEach(function (s, i) { s.style.opacity = i === cur ? '1' : '.5'; s.style.transform = i === cur ? 'none' : 'scale(.93)'; });
    dots.forEach(function (d, i) { var bar = d.firstElementChild; bar.style.width = i === cur ? '24px' : '8px'; bar.style.background = i === cur ? '#0F5C55' : 'rgba(15,92,85,.25)'; });
  }
  function go(i) {
    if (!slides.length) return;
    cur = ((i % slides.length) + slides.length) % slides.length;
    var s = slides[cur];
    try { track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2, behavior: 'smooth' }); } catch (e) { track.scrollLeft = s.offsetLeft; }
    paint();
  }
  if (track) {
    track.addEventListener('scroll', function () {
      var c = track.scrollLeft + track.clientWidth / 2, best = 0, bd = Infinity;
      slides.forEach(function (s, i) { var d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } });
      if (best !== cur) { cur = best; paint(); }
    }, { passive: true });
    var prev = $('[aria-label="Previous photo"]', inside), next = $('[aria-label="Next photo"]', inside);
    if (prev) prev.addEventListener('click', function () { go(cur - 1); });
    if (next) next.addEventListener('click', function () { go(cur + 1); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); }); });
    paint();
  }

  // ---------- add to calendar ----------
  var calBtn = $('#add-calendar');
  if (calBtn) calBtn.addEventListener('click', function () {
    try {
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Abhishek and Rashi//Wedding//EN',
        'BEGIN:VEVENT', 'UID:mayraa-sangeet-20270219@abhishek-rashi', 'DTSTAMP:20261214T000000Z', 'DTSTART;VALUE=DATE:20270219', 'DTEND;VALUE=DATE:20270220', 'SUMMARY:Abhishek & Rashi: Mayraa and Sangeet', 'LOCATION:Salt Lake City\\, Kolkata', 'END:VEVENT',
        'BEGIN:VEVENT', 'UID:haldi-shaadi-reception-20270220@abhishek-rashi', 'DTSTAMP:20261214T000000Z', 'DTSTART;VALUE=DATE:20270220', 'DTEND;VALUE=DATE:20270221', 'SUMMARY:Abhishek & Rashi: Haldi, Shaadi and Reception', 'LOCATION:Salt Lake City\\, Kolkata', 'END:VEVENT',
        'END:VCALENDAR'].join('\r\n');
      var url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
      var a = document.createElement('a'); a.href = url; a.download = 'Abhishek-Rashi-Wedding.ics'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    } catch (e) {}
    var label = $('.cal-label', calBtn); if (label) label.textContent = 'Added to your calendar';
  });
})();
