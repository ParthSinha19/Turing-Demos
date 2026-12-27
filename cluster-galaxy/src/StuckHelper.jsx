import React, { useEffect, useRef, useState } from 'react';

const FIRST_WAIT = 40;  // seconds without progress before the helper appears by itself
const AGAIN_WAIT = 60;  // a longer pause after a child has closed it
const MISSES = 2;       // wrong tries that bring it up straight away

/**
 * help = { progress, misses, text, more, target }
 * progress: a string that changes whenever the child gets further.
 * target:   CSS selector for the thing to press next.
 */
export default function StuckHelper({ help, paused }) {
  const { progress, misses = 0, text, more, target } = help;
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(false);
  const idle = useRef(0);
  const wait = useRef(FIRST_WAIT);
  const missBase = useRef(misses);
  const marked = useRef(null);

  const unmark = () => { marked.current?.classList.remove('help-target'); marked.current = null; };

  // Real progress closes the helper and starts the clock again.
  useEffect(() => {
    idle.current = 0; wait.current = FIRST_WAIT; missBase.current = misses;
    unmark(); setOpen(false); setDetail(false);
  }, [progress]);

  useEffect(() => {
    if (misses - missBase.current >= MISSES) { missBase.current = misses; setOpen(true); }
  }, [misses]);

  useEffect(() => {
    if (paused || open) return undefined;
    const timer = setInterval(() => {
      if (document.hidden) return;
      idle.current += 1;
      if (idle.current >= wait.current) setOpen(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [paused, open]);

  useEffect(() => unmark, []);
  useEffect(unmark, [text, more]);

  const close = () => { idle.current = 0; wait.current = AGAIN_WAIT; missBase.current = misses; unmark(); setOpen(false); setDetail(false); };
  const showMe = () => {
    unmark();
    const element = target && document.querySelector(target);
    if (!element) return;
    marked.current = element;
    element.classList.add('help-target');
    element.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  if (paused) return null;
  return <div className="stuck-helper">
    <div aria-live="polite">
      {open && <section className="stuck-card" role="dialog" aria-label="Captain Nova's help" onKeyDown={(event) => event.key === 'Escape' && close()}>
        <header><b>Stuck? Let’s work it out.</b><button type="button" onClick={close} aria-label="Close help">×</button></header>
        <p>{text}</p>
        {detail && <p className="stuck-more">{more}</p>}
        <div className="stuck-actions">
          {!detail && more && <button type="button" onClick={() => setDetail(true)}>Tell me more</button>}
          {target && <button type="button" onClick={showMe}>Show me where</button>}
          <button type="button" className="stuck-ok" onClick={close}>I’ve got it</button>
        </div>
      </section>}
    </div>
    {!open && <button type="button" className="stuck-toggle" onClick={() => setOpen(true)}>Need help?</button>}
  </div>;
}
