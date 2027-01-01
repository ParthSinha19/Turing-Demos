/**
 * Turing Education branding. Master copy: shared/turing-brand.js.
 * Each game keeps its own identical copy, so edit this one and copy it over.
 *
 * Two labels, never both at once:
 *   - "A Turing Education experience" fills any element marked data-turing-slot
 *     (title screen or footer). Use data-turing-slot="left" to align it left.
 *   - A small "© <year> Turing Education" badge sits bottom-left on every
 *     screen where that signature is not showing.
 * The logo is inlined, so there are no asset paths to break.
 */
(function () {
  "use strict";

  if (typeof document === "undefined" || window.__turingBrand) return;
  window.__turingBrand = true;

  const LOGO =
    "data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
        '<rect width="32" height="32" rx="9" fill="#4361EE"/>' +
        '<path d="M8.5 8.5H23.5M16 8.5V20" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M8.5 25H12.5" stroke="#2EC4B6" stroke-width="2.5" stroke-linecap="round"/>' +
        '<path d="M14 25H18" stroke="#FFD23F" stroke-width="2.5" stroke-linecap="round"/>' +
        '<path d="M19.5 25H23.5" stroke="#FF7A5C" stroke-width="2.5" stroke-linecap="round"/></svg>',
    );

  const CSS = `
    [data-turing-slot]{display:flex;justify-content:center;margin-top:14px;}
    [data-turing-slot="left"]{justify-content:flex-start;}
    .turing-signature{display:inline-flex;align-items:center;gap:8px;color:inherit;line-height:1.25;}
    .turing-signature img{width:28px;height:28px;margin:0;}
    .turing-signature .ts-text{display:flex;flex-direction:column;text-align:left;}
    .turing-signature .ts-lead{font-size:11px;font-weight:600;opacity:.85;}
    .turing-signature .ts-name{font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;}
    .turing-badge{position:fixed;left:8px;bottom:8px;z-index:2147483000;display:flex;align-items:center;gap:6px;
      padding:4px 9px 4px 5px;border-radius:999px;background:rgba(13,16,51,.86);border:1px solid rgba(155,165,241,.3);
      color:#e4e6fb;font:700 10px/1 system-ui,sans-serif;white-space:nowrap;pointer-events:none;}
    .turing-badge img{width:16px;height:16px;margin:0;}
    .turing-badge[hidden]{display:none;}
  `;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function logo() {
    const img = el("img");
    img.src = LOGO;
    img.alt = "";
    return img;
  }

  function signature() {
    const root = el("span", "turing-signature");
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", "A Turing Education experience");
    const text = el("span", "ts-text");
    text.append(
      el("span", "ts-lead", "A"),
      el("span", "ts-name", "Turing Education"),
      el("span", "ts-lead", "experience"),
    );
    root.append(logo(), text);
    return root;
  }

  function isOnScreen(node) {
    if (
      node.checkVisibility &&
      !node.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
      return false;
    const r = node.getBoundingClientRect();
    return (
      r.width > 0 &&
      r.bottom > 0 &&
      r.right > 0 &&
      r.top < window.innerHeight &&
      r.left < window.innerWidth
    );
  }

  function start() {
    const style = el("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    const badge = el("div", "turing-badge");
    badge.append(logo(), el("span", "", `© ${new Date().getFullYear()} Turing Education`));
    document.body.appendChild(badge);

    // Games swap screens in many different ways, so just look a few times a second.
    function update() {
      document
        .querySelectorAll("[data-turing-slot]:empty")
        .forEach((slot) => slot.appendChild(signature()));
      const showing = Array.from(document.querySelectorAll(".turing-signature")).some(isOnScreen);
      if (badge.hidden !== showing) badge.hidden = showing;
    }
    update();
    setInterval(update, 300);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
