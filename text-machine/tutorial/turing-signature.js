/**
 * "A Turing Education experience" signature.
 *
 * Self-contained (markup + styles) so another demo can copy this one file:
 *   container.appendChild(TuringSignature.create());
 * It takes its colour from the surrounding text, so the host keeps its own identity.
 *
 * Shows the official Turing Education logo from ../assets/ (copy it along with
 * this file), or pass another path:  TuringSignature.create({ logoSrc: '...' })
 */
(function () {
  'use strict';

  const DEFAULT_LOGO = new URL('../assets/turing-education-logo.svg', document.currentScript.src).href;
  const STYLE_ID = 'turing-signature-style';
  const CSS = `
    .turing-signature{display:inline-flex;align-items:center;gap:8px;color:inherit;line-height:1.25;}
    .turing-signature img{height:28px;width:28px;}
    .turing-signature .ts-text{display:flex;flex-direction:column;text-align:left;}
    .turing-signature .ts-lead{font-size:.68rem;font-weight:600;opacity:.85;}
    .turing-signature .ts-name{font-size:.74rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;}
  `;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function span(className, text) {
    const el = document.createElement('span');
    el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function create(options = {}) {
    injectStyle();
    const root = span('turing-signature');
    root.setAttribute('role', 'img');
    root.setAttribute('aria-label', 'A Turing Education experience');

    const img = document.createElement('img');
    img.src = options.logoSrc || DEFAULT_LOGO;
    img.alt = '';
    root.appendChild(img);

    const text = span('ts-text');
    text.append(
      span('ts-lead', 'A'),
      span('ts-name', 'Turing Education'),
      span('ts-lead', 'experience')
    );
    root.appendChild(text);
    return root;
  }

  window.TuringSignature = { create };
})();
