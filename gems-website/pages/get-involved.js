import Head from 'next/head';
import { useEffect, useMemo, useState } from 'react';
import { MAX_QTY, PROJECTS, SDGS, money, plural, priceSelection } from '../lib/sdg-projects';

// The site nav, as on every other page (lib/content-*.js), with this page active.
const navHtml = `
<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="/"><img class="brand-logo" src="/images/gems-logo.png?v=2" alt="GEMS World Dialogue"></a>
    <nav class="nav-links">
      <a href="/">Home</a>
      <div class="has-sub">
        <span class="nav-top">The Initiative</span>
        <div class="submenu">
          <a href="/#mandate">The Mandate<span class="sm-d">Why the next five years matter</span></a>
          <a href="/#about">What GEMS Is<span class="sm-d">Dialogue in Action</span></a>
          <a href="/#model">How GEMS Works<span class="sm-d">From pledge to permanent record</span></a>
          <a href="/#rigor">Academic Rigour<span class="sm-d">LAU &amp; the UN PRME framework</span></a>
          <a href="/#forms">25 Forms of Diplomacy<span class="sm-d">Five themes, twenty-five arenas</span></a>
          <a href="/#panels">Diplomacy Panels<span class="sm-d">Upcoming convenings</span></a>
          <a href="/#awards">Earth Awards<span class="sm-d">The flagship celebration</span></a>
        </div>
      </div>
      <a href="/partners">Partners</a>
      <a href="/events">Past Events</a>
      <a href="/subprojects">Sub-Projects</a>
      <a href="/media">Media</a>
      <div class="has-sub">
        <span class="nav-top">Governance</span>
        <div class="submenu">
          <a href="/#governance">The Board<span class="sm-d">Governance &amp; patronage</span></a>
          <a href="/#voices">Launch Voices<span class="sm-d">Distinguished voices at the launch</span></a>
        </div>
      </div>
      <div class="has-sub">
        <a class="nav-top active" href="/get-involved">Get Involved</a>
        <div class="submenu">
          <a href="/get-involved">The 17 Goals<span class="sm-d">Choose your part in 34 projects</span></a>
          <a href="/#propose">Share an Idea<span class="sm-d">Propose a project or partnership</span></a>
          <a href="/#legacy">The Legacy<span class="sm-d">Book &middot; documentary &middot; world record</span></a>
          <a href="/#connect">Contact<span class="sm-d">Express your interest</span></a>
        </div>
      </div>
    </nav>
    <div class="nav-right"><a class="btn btn-gold btn-sm" href="#catalogue">Find yours</a></div>
  </div>
</header>`;

const CART_KEY = 'gems_cart';

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
    if (!saved || typeof saved !== 'object') return {};
    // Only ids that still exist, so a project retired from the catalogue does
    // not linger in someone's total.
    return Object.fromEntries(Object.entries(saved).filter(([id, q]) => PROJECTS[id] && q > 0));
  } catch {
    return {};
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {}
}

function summaryText(sel, { name, email, message }) {
  return (
    'My selection for the GEMS World Dialogue 2026 Global Programme:\n\n' +
    sel.lines
      .map(
        (l) =>
          `- SDG ${l.sdg} · ${l.name}: ${l.qty} ${plural(l.unit, l.qty)} × ${money(l.price)} = ${money(l.subtotal)}`
      )
      .join('\n') +
    `\n\nTotal: ${money(sel.total)} (${sel.items} items, ${sel.goals} goals)` +
    (name ? `\n\nName: ${name}` : '') +
    (email ? `\nEmail: ${email}` : '') +
    (message ? `\n\nMessage: ${message}` : '')
  );
}

function Project({ item, qty, onStep }) {
  return (
    <div className={`item${qty > 0 ? ' on' : ''}`}>
      <div className="t">{item.t}</div>
      <div className="d">{item.d}</div>
      <div className="w">📍 {item.w}</div>
      {item.g && <div className="g">🤝 {item.g}</div>}
      <div className="buy">
        <div className="price">
          {money(item.p)} <small>per {item.u}</small>
        </div>
        <div className="qty">
          <button type="button" aria-label={`Remove one ${item.t}`} onClick={() => onStep(-1)}>
            −
          </button>
          <output aria-live="polite">{qty}</output>
          <button type="button" aria-label={`Add one ${item.t}`} onClick={() => onStep(1)}>
            +
          </button>
        </div>
      </div>
    </div>
  );
}

function Summary({ cart, onSent }) {
  const sel = useMemo(() => priceSelection(cart), [cart]);
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');
  const [copied, setCopied] = useState('');

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  async function send() {
    const local = {};
    if (!form.name.trim()) local.name = 'Please tell us your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      local.email = 'Please enter a valid email address.';
    }
    setErrors(local);
    setFailure('');
    if (Object.keys(local).length) return;

    setSending(true);
    try {
      const res = await fetch('/api/selections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, items: cart }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.fields) setErrors(data.fields);
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }
      onSent({
        name: form.name.trim(),
        email: form.email.trim(),
        confirmationSent: data.confirmationSent !== false,
        selection: sel,
      });
    } catch (e) {
      setFailure(
        e instanceof TypeError
          ? 'We could not reach the website. Please check your connection and try again.'
          : e.message
      );
    } finally {
      setSending(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(summaryText(sel, form));
      setCopied('Copied');
    } catch {
      setCopied('Copy not available');
    }
  }

  if (!sel.lines.length) {
    return (
      <p className="empty">Nothing selected yet. Choose your projects above, and they will appear here.</p>
    );
  }

  return (
    <>
      <table>
        <tbody>
          {sel.lines.map((l) => (
            <tr key={l.id}>
              <td>
                <b>{l.name}</b>
                <span className="s">
                  SDG {l.sdg} · {l.description} · {l.country}
                </span>
              </td>
              <td className="r">
                {l.qty} {plural(l.unit, l.qty)}
              </td>
              <td className="r">
                <b>{money(l.subtotal)}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="totals">
        <div className="tbox">
          <b>{sel.items}</b>
          {sel.items === 1 ? 'item chosen' : 'items chosen'}
        </div>
        <div className="tbox">
          <b>{sel.goals}</b>
          {sel.goals === 1 ? 'SDG you are part of' : 'SDGs you are part of'}
        </div>
        <div className="tbox">
          <b>{money(sel.total)}</b>total
        </div>
      </div>

      <form
        className="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label>
          <input
            placeholder="Your name"
            autoComplete="name"
            value={form.name}
            onChange={set('name')}
            aria-label="Your name"
            aria-invalid={errors.name ? 'true' : undefined}
          />
          {errors.name && <span className="err">{errors.name}</span>}
        </label>
        <label>
          <input
            type="email"
            placeholder="Your email"
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
            aria-label="Your email"
            aria-invalid={errors.email ? 'true' : undefined}
          />
          {errors.email && <span className="err">{errors.email}</span>}
        </label>
        <label className="full">
          <textarea
            placeholder="A message for our team (optional)"
            value={form.message}
            onChange={set('message')}
            aria-label="A message for our team (optional)"
          />
        </label>
        {/* Hidden from people; a bot that fills it in is quietly ignored. */}
        <label className="hp" aria-hidden="true">
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
        </label>
        <div className="send full">
          <button type="submit" disabled={sending}>
            {sending ? 'Sending…' : 'Send my selection'}
          </button>
          <button type="button" className="ghost" onClick={copy}>
            {copied || 'Copy my selection'}
          </button>
        </div>
      </form>
      {failure && (
        <div className="alert" role="alert">
          {failure} You can also write to us at info@gemsworlddialogue.com.
        </div>
      )}
      <p className="note">
        Your selection goes straight to our team, and a confirmation arrives in your inbox. Our team
        will reply with the next steps.
      </p>
    </>
  );
}

function Sent({ sent, onAgain }) {
  const first = sent.name.split(/\s+/)[0];
  return (
    <div className="done" role="status">
      <div className="tick">✓</div>
      <h3>Thank you, {first}.</h3>
      <p>
        Your selection of <b>{sent.selection.items}</b> {sent.selection.items === 1 ? 'item' : 'items'}{' '}
        across <b>{sent.selection.goals}</b> {sent.selection.goals === 1 ? 'SDG' : 'SDGs'}, totalling{' '}
        <b>{money(sent.selection.total)}</b>, has reached our team.
      </p>
      <p>
        {sent.confirmationSent
          ? `A confirmation is on its way to ${sent.email}. `
          : 'We could not send your confirmation email, but your selection reached us. '}
        Our team will reply with the next steps.
      </p>
      <div className="send" style={{ justifyContent: 'center' }}>
        <button type="button" className="ghost" onClick={onAgain}>
          Make another selection
        </button>
      </div>
    </div>
  );
}

export default function GetInvolved() {
  const [cart, setCart] = useState({});
  const [sent, setSent] = useState(null);

  // The cart lives in the browser between visits. Read after mount so the
  // server-rendered page and the first client render agree.
  useEffect(() => setCart(loadCart()), []);

  // A step from the current count, not from the count this render saw, so quick
  // repeated taps on + all land.
  const step = (id, by) => {
    setCart((c) => {
      const next = { ...c };
      const v = Math.max(0, Math.min(MAX_QTY, (c[id] || 0) + by));
      if (v) next[id] = v;
      else delete next[id];
      saveCart(next);
      return next;
    });
  };

  const { items: count, total } = useMemo(() => priceSelection(cart), [cart]);

  const onSent = (result) => {
    setSent(result);
    setCart({});
    saveCart({});
  };

  return (
    <>
      <Head>
        <title>Get Involved — GEMS World Dialogue</title>
        <meta
          name="description"
          content="Which of the 17 Goals is yours? Choose from 34 projects carried out by local organisations, and your contribution goes directly to them."
        />
        <meta property="og:title" content="Which of the 17 Goals is yours? — GEMS World Dialogue" />
        <meta
          property="og:description"
          content="34 projects, 17 UN Sustainable Development Goals. Choose your part — every cent goes directly to the local organisation doing the work."
        />
        <meta property="og:image" content="https://www.gemsworlddialogue.com/images/gems-logo.png?v=2" />
        <meta property="og:url" content="https://www.gemsworlddialogue.com/get-involved" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </Head>

      <div id="gi-page">
        <div dangerouslySetInnerHTML={{ __html: navHtml }} />

        <header className="hero">
          <div className="wrap">
            <img src="/images/gems-logo.png?v=2" alt="GEMS World Dialogue Beverly Hills" />
            <div className="kick">The 2026 Global Programme</div>
            <h1>
              Which of the 17 Goals is <span className="hl">yours?</span>
            </h1>
            <p>
              This is for the power players: the people whose smallest action can change a life. With
              the 2030 deadline for the UN Sustainable Development Goals approaching,{' '}
              <b>50 nations</b> are joining hands through their power players to make that change
              happen. No contribution is too small. None is too big. This is not charity. It is a
              global movement already underway, and stepping in is simple.
            </p>
            <a className="cta" href="#catalogue">
              Find yours
            </a>
          </div>
        </header>

        <section className="block">
          <div className="wrap">
            <span className="eyebrow">Good to know</span>
            <h2 className="sec">
              Before you choose, you might be <span className="hl">wondering…</span>
            </h2>
            <p className="sub">A few honest answers.</p>
            <div className="faq">
              <div className="qa">
                <div className="q">So, what is GEMS World Dialogue?</div>
                <div className="a">
                  Leaders from <b>50 nations</b> joining forces around the 17 UN Sustainable
                  Development Goals. Each goal has projects run by trusted local organisations, and
                  every step is filmed for a <b>yearly Hollywood documentary</b>.
                </div>
              </div>
              <div className="qa">
                <div className="q">Can I choose more than one?</div>
                <div className="a">
                  As many as you like. Any of the <b>34 projects</b> below, in any quantity: 1
                  family, 3 children, 10 turtle nests. Mix them freely.
                </div>
              </div>
              <div className="qa">
                <div className="q">Will it really reach them?</div>
                <div className="a">
                  Yes. Your contribution goes <b>from you directly to the local organisation</b>{' '}
                  doing the work. It never passes through GEMS World Dialogue.
                </div>
              </div>
              <div className="qa">
                <div className="q">Will I see what happened?</div>
                <div className="a">
                  You will. First, you hear the problem from the people living it: the local
                  organisation and the community tell you their story in their own words. This is
                  the <b>Dialogue</b>. Then, you see your contribution arrive at their door and the
                  change it brings to their lives. This is the <b>Doorstep</b>.
                </div>
              </div>
            </div>

            <div className="zero">
              <div className="bigrow">
                <span className="big">ZERO</span>
                <span className="usd">$</span>
              </div>
              <div className="l1">goes to GEMS World Dialogue</div>
              <h3>
                Not one cent. <span style={{ color: '#E5243B' }}>Ever.</span>
              </h3>
              <p>
                Everything you choose goes straight to the local organisation doing the work on the
                ground.
              </p>
            </div>

            <span className="eyebrow" style={{ marginTop: 56 }}>
              How it works
            </span>
            <h2 className="sec">
              3 steps. <span className="hl">That’s all.</span>
            </h2>
            <div className="steps">
              <div className="step">
                <div className="num">1</div>
                <div>
                  <b>Pick what moves you</b>
                  <span>Browse the 17 Goals and their 34 projects.</span>
                </div>
              </div>
              <div className="step">
                <div className="num">2</div>
                <div>
                  <b>Choose how many</b>
                  <span>Use + and − to decide how many people you reach.</span>
                </div>
              </div>
              <div className="step">
                <div className="num">3</div>
                <div>
                  <b>Send it to us</b>
                  <span>See your total, and send your choice to our team.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <nav className="chips" aria-label="Goals">
          <div className="wrap">
            <div className="row">
              {SDGS.map((s) => (
                <a key={s.n} href={`#sdg${s.n}`} style={{ background: s.c, borderColor: s.c }}>
                  {s.n} · {s.name}
                </a>
              ))}
            </div>
          </div>
        </nav>

        <main id="catalogue" className="wrap" style={{ paddingTop: 6 }}>
          <span className="eyebrow" style={{ marginTop: 40 }}>
            The 17 Goals
          </span>
          <h2 className="sec">
            The <span className="hl">34 projects</span>
          </h2>
          <p className="sub">Prices are approximate, per item.</p>
          {SDGS.map((s) => (
            <section key={s.n} className="sdg" id={`sdg${s.n}`}>
              <div className="sdgh" style={{ background: s.c }}>
                <div className="n">{s.n}</div>
                <div>
                  <div className="tag">SDG {s.n}</div>
                  <div className="nm">{s.name}</div>
                </div>
              </div>
              <div className="prob">
                <b>The problem</b>
                {s.prob}
              </div>
              <div className="items">
                {s.items.map((i) => (
                  <Project
                    key={i.id}
                    item={i}
                    qty={cart[i.id] || 0}
                    onStep={(by) => step(i.id, by)}
                  />
                ))}
              </div>
            </section>
          ))}
        </main>

        <section id="summary">
          <div className="wrap">
            <span className="eyebrow">Your selection</span>
            <h2 className="sec">
              Here’s what you’ve <span className="hl">chosen</span>
            </h2>
            <p className="sub">Take a look, then send it to us.</p>
            <div className="card">
              {sent ? (
                <Sent sent={sent} onAgain={() => setSent(null)} />
              ) : (
                <Summary cart={cart} onSent={onSent} />
              )}
            </div>
          </div>
        </section>

        <footer>
          <img src="/images/gems-logo.png?v=2" alt="" />
          GEMS World Dialogue Beverly Hills · A VIPMINDS US LLC initiative
          <br />
          <a href="https://www.gemsworlddialogue.com">www.gemsworlddialogue.com</a> ·{' '}
          <a href="mailto:info@gemsworlddialogue.com">info@gemsworlddialogue.com</a>
          <span className="tl">Beverly Hills to the world</span>
        </footer>

        <div className={`bar${count > 0 ? ' show' : ''}`}>
          <div className="wrap">
            <div className="tot">
              <span>
                {count} {count === 1 ? 'item' : 'items'}
              </span>{' '}
              · Total <b>{money(total)}</b>
            </div>
            <button
              type="button"
              onClick={() => document.getElementById('summary').scrollIntoView()}
            >
              Review my selection
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
