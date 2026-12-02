import { useEffect } from 'react';
import { useRouter } from 'next/router';

// The menu button for phones.
//
// Every public page carries its own copy of the site nav as static markup
// (lib/content-*.js, pages/get-involved.js), so rather than add a button to
// each copy, this finds the page's `header.nav` once it is on screen and adds
// the button to it. Below 820px the links are hidden and the button opens them
// as a full-height panel (styles in globals.css, "Mobile menu").
//
// Pages without the site nav — the admin console — are left alone.

const OPEN = 'is-open';

function attach() {
  const header = document.querySelector('header.nav');
  const inner = header?.querySelector('.nav-inner');
  const links = header?.querySelector('.nav-links');
  if (!header || !inner || !links || inner.querySelector('.nav-burger')) return null;

  links.id ||= 'site-nav-links';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nav-burger';
  button.setAttribute('aria-controls', links.id);
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', 'Open menu');
  button.innerHTML = '<span></span><span></span><span></span>';
  inner.appendChild(button);

  const set = (open) => {
    header.classList.toggle(OPEN, open);
    document.documentElement.classList.toggle('nav-locked', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  const onButton = () => set(!header.classList.contains(OPEN));
  // Any link closes the menu — most go to a section of the page already open,
  // where nothing would navigate away and the panel would stay over it.
  const onLink = (e) => {
    if (e.target.closest('a')) set(false);
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && header.classList.contains(OPEN)) {
      set(false);
      button.focus();
    }
  };
  const wide = window.matchMedia('(min-width: 821px)');
  const onWide = () => wide.matches && set(false);

  button.addEventListener('click', onButton);
  links.addEventListener('click', onLink);
  document.addEventListener('keydown', onKey);
  wide.addEventListener('change', onWide);

  return () => {
    set(false);
    button.removeEventListener('click', onButton);
    links.removeEventListener('click', onLink);
    document.removeEventListener('keydown', onKey);
    wide.removeEventListener('change', onWide);
    button.remove();
  };
}

export default function MobileNav() {
  const router = useRouter();

  useEffect(() => {
    let detach = attach();
    const onRoute = () => {
      detach?.();
      detach = attach();
    };
    router.events.on('routeChangeComplete', onRoute);
    return () => {
      router.events.off('routeChangeComplete', onRoute);
      detach?.();
    };
  }, [router.events]);

  return null;
}
