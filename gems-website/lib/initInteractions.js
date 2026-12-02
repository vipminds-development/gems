// Client-side interactions ported from the original static page's inline <script>.
// Runs once after the markup from lib/content.js is mounted in the DOM.
// Idempotent (clears/re-fills generated grids) so it is safe under React
// StrictMode, which invokes effects twice in development.
import { FORMS, validateSubmission } from './submissions';

// Both home-page forms post to the same endpoint. The wiring is generic: it
// reads which inputs to collect from FORMS, so adding a field to a form means
// editing lib/submissions.js and the markup, not this file.
//
// The validation here is only to give the visitor a fast answer and put focus
// in the right box — /api/submissions validates again and that check is the one
// that decides what gets stored.
function wireForm(type) {
  const spec = FORMS[type];
  const form = document.getElementById(spec.formId);
  if (!form) return null;

  const button = form.querySelector('button[type=submit]');
  const buttonLabel = button ? button.textContent : '';
  const success = document.getElementById(spec.successId);

  // The markup has a success panel but no error panel, so one is made here and
  // reused — an unreachable server should not look like a sent message.
  let errorBox = form.querySelector('.form-error');
  if (!errorBox) {
    errorBox = document.createElement('div');
    errorBox.className = 'form-error';
    errorBox.style.cssText =
      'display:none;margin-top:14px;padding:12px 14px;border:1px solid rgba(255,107,107,0.35);' +
      'border-radius:10px;background:rgba(255,107,107,0.08);color:#ffb3b3;font-size:13px';
    if (button && button.parentNode) button.parentNode.insertBefore(errorBox, button.nextSibling);
    else form.appendChild(errorBox);
  }

  const input = (name) => form.querySelector('[name=' + name + ']');

  function collect() {
    const values = {};
    for (const f of spec.fields) {
      const el = input(f.field);
      if (!el) continue;
      values[f.key] = f.type === 'boolean' ? el.checked : el.value;
    }
    return values;
  }

  async function handler(ev) {
    ev.preventDefault();
    if (form.dataset.sending === '1' || form.dataset.sent === '1') return;

    errorBox.style.display = 'none';
    const values = collect();
    const check = validateSubmission(type, values);
    if (!check.valid) {
      // Focus the first field the visitor still has to fill in.
      const firstKey = spec.fields.find((f) => check.errors[f.key]);
      const el = firstKey && input(firstKey.field);
      if (el) el.focus();
      return;
    }

    form.dataset.sending = '1';
    if (button) {
      button.disabled = true;
      button.textContent = 'Sending…';
    }

    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, values }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Something went wrong. Please try again.');

      form.dataset.sent = '1';
      if (success) success.style.display = 'block';
      if (button) button.textContent = spec.submitLabel;
    } catch (e) {
      errorBox.textContent =
        e.message || 'We could not send that just now. Please try again in a moment.';
      errorBox.style.display = 'block';
      if (button) {
        button.disabled = false;
        button.textContent = buttonLabel;
      }
    } finally {
      form.dataset.sending = '0';
    }
  }

  form.addEventListener('submit', handler);
  return () => form.removeEventListener('submit', handler);
}

export default function initInteractions() {
  var ng = document.getElementById('nationsGrid');
  if (ng) {
    ng.innerHTML = '';
    for (var i = 0; i < 50; i++) {
      var d = document.createElement('span');
      d.className = 'n';
      ng.appendChild(d);
    }
  }

  var nationsTimers = [];
  var nio = null;
  if (ng) {
    nio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var dots = ng.querySelectorAll('.n');
          dots.forEach(function (dot, idx) {
            nationsTimers.push(setTimeout(function () { dot.classList.add('lit'); }, idx * 45));
          });
          nio.disconnect();
        }
      });
    }, { threshold: 0.3 });
    nio.observe(ng);
  }

  // The Advisory Board exactly as set out in the GEMS_Advisory_Board deck:
  // same members, same order, same titles. The presiding member comes first,
  // then the board reading down the deck's two columns, left then right.
  var board = [
    { i: "NA", presiding: true, n: "Prof. Nehme Azoury", r: "President of the Advisory Board &middot; Senior Advisor to the President and Full Professor, USEK Business School", photo: "/images/board/nehme-azoury.jpg" },
    { i: "PZ", n: "H.E. Philippe Ziade", r: "Co-Founder, GEMS World Dialogue; Special Envoy to Europe, Africa &amp; the Middle East", photo: "/images/board/philippe-ziade.jpg" },
    { i: "NC", n: "Nora Abou Chakra", r: "Co-Founder, GEMS World Dialogue; Founder &amp; CEO, VIPMinds", photo: "/images/board/nora-abou-chakra.jpg" },
    { i: "RA", n: "Ragheb Alama", r: "Famous Star, Artist and Humanitarian", photo: "/images/board/ragheb-alama.jpg" },
    { i: "TJ", n: "Todd Johnson", r: "President &amp; CEO, Beverly Hills Chamber of Commerce", photo: "/images/board/todd-johnson.jpg" },
    { i: "ZB", n: "Ziad Baroud", r: "Former Minister of Interior &amp; Municipalities; Managing Partner, HBD-T Law Firm", photo: "/images/board/ziad-baroud.jpg" },
    { i: "RM", n: "Dr. Rita El Meouchy", r: "Founder &amp; CEO, El Meouchy Education, Consultancy &amp; Training", photo: "/images/board/rita-el-meouchy.jpg" },
    { i: "DJ", n: "Prof. Dima Jamali", r: "Dean, Adnan Kassar School of Business, Lebanese American University", photo: "/images/board/dima-jamali.jpg" },
    { i: "SK", n: "Prof. Sherif Kamel", r: "Dean, School of Business, The American University in Cairo; Board Member, Central Bank of Egypt", photo: "/images/board/sherif-kamel.jpg" },
    { i: "LG", n: "Luis Gallardo", r: "Founder &amp; President, World Happiness Foundation; creator of the World Happiness Fest", photo: "/images/board/luis-gallardo.jpg" },
    { i: "KS", n: "Prof. Karim Seghir", r: "Chancellor, Ajman University; Advisory Board, Harvard Business Review Arabia", photo: "/images/board/karim-al-seghir.jpg" },
    { i: "CB", n: "Carine Bouery", r: "President, World Happiness Foundation UAE Chapter; Founder, Synchro Comms", photo: "/images/board/carine-bouery.jpg" },
    { i: "OJ", n: "Me. Ola Joumblatt", r: "Founder &amp; President, Ifight PID at AUBMC", photo: "/images/board/ola-joumblatt.jpg" },
    { i: "TG", n: "President Thami Ghorfi", r: "President, ESCA Ecole de Management, Casablanca; Higher Council for Education, Morocco", photo: "/images/board/thami-ghorfi.jpg" },
    { i: "HA", n: "General Haroun Abdel Kader", r: "Commissioner, Public Security, Roubaix; Founder &amp; President, Les Chemins de la Réussite", photo: "/images/board/haroun-abdel-kader.jpg" },
    { i: "GJ", n: "Prof. George Jabbour", r: "Vice Dean for Executive Education and Professor of Finance, George Washington University School of Business", photo: "/images/board/george-jabbour.jpg" },
    { i: "RF", n: "Rony Fahed", r: "Lebanese National Team; 3 FIBA World Championships", photo: "/images/board/rony-fahed.jpg" },
    { i: "PS", n: "Paul Shaya", r: "CEO, Cedar Rivers Advisory; Adjunct Professor, George Washington University", photo: "/images/board/paul-shaya.jpg" },
    { i: "MS", n: "Dr. Madonna Salameh Ayanian", r: "Director, Strategic Corporate Relations Office, USEK; Associate Professor", photo: "/images/board/madonna-salameh-ayanian.jpg" }
  ];
  var bg = document.getElementById('boardGrid');
  if (bg) {
    // The deck's masthead and sign-off, set around the grid. Both are rebuilt
    // from scratch each run so a second pass under StrictMode cannot double them.
    var oldHead = document.getElementById('boardDeckHead');
    if (oldHead) oldHead.remove();
    var oldFoot = document.getElementById('boardDeckFoot');
    if (oldFoot) oldFoot.remove();

    var head = document.createElement('div');
    head.className = 'board-deck-head';
    head.id = 'boardDeckHead';
    head.innerHTML =
      '<div class="bd-kicker">GEMS World Dialogue <span>&middot;</span> Beverly Hills</div>' +
      '<div class="bd-title">Advisory Board</div>';
    bg.parentNode.insertBefore(head, bg);

    var foot = document.createElement('div');
    foot.className = 'board-deck-foot';
    foot.id = 'boardDeckFoot';
    foot.innerHTML =
      '<div class="bd-tag">Dialogue in Action</div>' +
      '<div class="bd-sub">Convened at Beverly Hills City Hall <span>&middot;</span> Engaging 50 Nations</div>';
    bg.parentNode.insertBefore(foot, bg.nextSibling);

    bg.innerHTML = '';
    board.forEach(function (p) {
      var el = document.createElement('div');
      el.className = 'person reveal';
      if (p.presiding) el.className += ' presiding';
      var portraitInner = p.photo ? '<img src="' + p.photo + '" alt="' + p.n + '" loading="lazy" />' : '<span class="mono">' + p.i + '</span>';
      // The presiding member is introduced by a label, as on the deck.
      var label = p.presiding ? '<div class="pled">Presided by</div>' : '';
      // The text is wrapped so it stacks beside the portrait rather than
      // becoming a sibling of it in the card's flex row.
      el.innerHTML =
        '<div class="portrait">' + portraitInner + '</div>' +
        '<div class="pbody">' + label +
        '<div class="pn">' + p.n + '</div>' +
        '<div class="pr">' + p.r + '</div></div>';
      bg.appendChild(el);
    });
  }

  var voices = [
    { o: "Patron of GEMS World Dialogue", n: "H.E. Philippe Ziade", t: "Special Envoy for the State of Nevada" },
    { o: "LAU School of Business", n: "Prof. Dima Jamali", t: "Dean" },
    { o: "Beverly Hills Chamber of Commerce", n: "Todd Johnson", t: "President & CEO" },
    { o: "Conference & Visitors Bureau", n: "Julie Wagner", t: "CEO, Beverly Hills" },
    { o: "City of Beverly Hills", n: "Keith Sterling", t: "Deputy City Manager" },
    { o: "Humanity Work", n: "Dr. Tahani Saker", t: "Founder; SDG Advocate" },
    { o: "Bendheim Enterprises", n: "John Bendheim", t: "Principal" },
    { o: "International Cuccio Brands", n: "Tony Cuccio", t: "President & CEO" },
    { o: "eniGma Magazine", n: "Yasmine Shihata", t: "Founder & CEO" }
  ];
  var vg = document.getElementById('voicesGrid');
  if (vg) {
    vg.innerHTML = '';
    voices.forEach(function (v) {
      var el = document.createElement('div');
      el.className = 'card reveal';
      var avatar = v.photo ? '<div class="voice-avatar"><img src="' + v.photo + '" alt="' + v.n + '" loading="lazy" /></div>' : '';
      el.innerHTML = avatar + '<div class="pt" style="color:var(--gold);font-size:10px;letter-spacing:.16em;text-transform:uppercase">' + v.o + '</div><h3 style="margin-top:8px;font-size:16px">' + v.n + '</h3><p>' + v.t + '</p>';
      vg.appendChild(el);
    });
  }

  var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
  function observeAll() { document.querySelectorAll('.reveal:not(.in)').forEach(function (el) { io.observe(el); }); }
  observeAll();
  var observeAllTimer = setTimeout(observeAll, 60);

  var counted = false, band = document.querySelector('.statband');
  var cio = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (e.isIntersecting && !counted) {
        counted = true;
        document.querySelectorAll('[data-count]').forEach(function (el) {
          var target = parseInt(el.getAttribute('data-count'), 10), dur = 1400, t0 = null;
          function tick(ts) {
            if (!t0) t0 = ts;
            var p = Math.min((ts - t0) / dur, 1);
            var val = Math.floor(target * (0.5 - Math.cos(p * Math.PI) / 2));
            el.textContent = val;
            if (p < 1) requestAnimationFrame(tick); else el.textContent = target;
          }
          requestAnimationFrame(tick);
        });
      }
    });
  }, { threshold: 0.4 });
  if (band) cio.observe(band);

  // ---- Expression of Interest ----
  var unwireInterest = wireForm('interest');

  // ---- Share an Idea ----
  var ideaText = document.getElementById('ideaText');
  var rot = null;
  var ideaFocusHandler = null;
  if (ideaText) {
    var seeds = [
      "What if a nation adopted one Goal as its own — and proved it in a year?",
      "A technology that could carry the Goals further, faster, across borders…",
      "A partnership between two unlikely worlds that the mission needs…",
      "The panel the world hasn't convened yet — but should…",
      "A project for a Goal still waiting for its champion…"
    ];
    var si = 0, base = ideaText.getAttribute('placeholder');
    rot = setInterval(function () {
      if (document.activeElement === ideaText || ideaText.value) { ideaText.setAttribute('placeholder', base); return; }
      ideaText.setAttribute('placeholder', seeds[si % seeds.length]); si++;
    }, 3200);
    ideaFocusHandler = function () { ideaText.setAttribute('placeholder', base); };
    ideaText.addEventListener('focus', ideaFocusHandler);
  }
  var unwireIdea = wireForm('idea');

  return function cleanup() {
    if (nio) nio.disconnect();
    nationsTimers.forEach(clearTimeout);
    clearTimeout(observeAllTimer);
    io.disconnect();
    cio.disconnect();
    if (unwireInterest) unwireInterest();
    if (rot) clearInterval(rot);
    if (ideaText && ideaFocusHandler) ideaText.removeEventListener('focus', ideaFocusHandler);
    if (unwireIdea) unwireIdea();
  };
}
