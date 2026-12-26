/**
 * Original avatar art. The keys are the values the lab has always saved
 * (emoji characters), so existing saved bots and share links keep working.
 */
(function () {
  'use strict';

  const INK = '#1F3533';
  const eyes = (y, dx = 9, r = 3.6) => [32 - dx, 32 + dx].map(x =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + 1.2}" cy="${y - 1.3}" r="1.2" fill="#fff"/>`).join('');
  const smile = (y, w = 6) => `<path d="M${32 - w} ${y}q${w} ${w} ${w * 2} 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
  const cheeks = y => `<circle cx="17" cy="${y}" r="3" fill="#FF7A9C" opacity=".45"/><circle cx="47" cy="${y}" r="3" fill="#FF7A9C" opacity=".45"/>`;

  const ART = {
    '🤖': ['Robot', '#D6F3EF',
      `<path d="M32 16V9" stroke="#00796B" stroke-width="3"/><circle cx="32" cy="9" r="3.5" fill="#00A896"/>
       <rect x="10" y="28" width="6" height="14" rx="3" fill="#00796B"/><rect x="48" y="28" width="6" height="14" rx="3" fill="#00796B"/>
       <rect x="14" y="16" width="36" height="36" rx="12" fill="#00A896"/><rect x="19" y="23" width="26" height="22" rx="9" fill="#fff"/>
       ${eyes(32, 7)}${smile(38, 4)}`],
    '🦊': ['Fox', '#FFE9D6',
      `<path d="M12 10l15 10-15 14zM52 10L37 20l15 14z" fill="#E8722C"/>
       <path d="M32 15c13 0 21 10 21 20L32 57 11 35c0-10 8-20 21-20z" fill="#F58A3C"/>
       <path d="M11 35c9 0 15 4 21 12 6-8 12-12 21-12L32 57z" fill="#fff"/>
       ${eyes(32)}<ellipse cx="32" cy="49" rx="4" ry="3" fill="${INK}"/>`],
    '🐙': ['Octopus', '#FFE1EB',
      `<path d="M14 40q-6 14 6 13M25 46q-2 14 7 9M39 46q2 14-7 9M50 40q6 14-6 13" fill="none" stroke="#D9558A" stroke-width="7" stroke-linecap="round"/>
       <ellipse cx="32" cy="30" rx="21" ry="20" fill="#EC6A9E"/>${eyes(31, 8)}${smile(38, 4)}${cheeks(38)}`],
    '🚀': ['Rocket', '#DDE6FF',
      `<path d="M20 38l-9 14 12-4zM44 38l9 14-12-4z" fill="#00796B"/>
       <path d="M27 49q5 14 10 0z" fill="#FFB02E"/>
       <path d="M32 7c11 8 15 20 12 42H20C17 27 21 15 32 7z" fill="#fff" stroke="#5ED6C6" stroke-width="2"/>
       <path d="M32 7c5 4 8 7 10 12H22c2-5 5-8 10-12z" fill="#00A896"/>
       ${eyes(30, 5, 3)}${smile(37, 4)}`],
    '🐉': ['Dragon', '#DDF4E8',
      `<path d="M17 22l-4-14 14 9zM47 22l4-14-14 9z" fill="#F2C14E"/>
       <rect x="12" y="16" width="40" height="38" rx="18" fill="#35A876"/>
       <ellipse cx="32" cy="44" rx="15" ry="11" fill="#8FD9B6"/>${eyes(30, 10)}
       <circle cx="27" cy="41" r="1.8" fill="${INK}"/><circle cx="37" cy="41" r="1.8" fill="${INK}"/>${smile(47, 6)}`],
    '🦉': ['Owl', '#F1E6D8',
      `<path d="M13 9l14 9-14 8zM51 9L37 18l14 8z" fill="#8A5A3B"/>
       <ellipse cx="32" cy="35" rx="22" ry="23" fill="#A8714A"/><ellipse cx="32" cy="47" rx="12" ry="10" fill="#E8CBA8"/>
       <circle cx="23" cy="29" r="10" fill="#fff"/><circle cx="41" cy="29" r="10" fill="#fff"/>
       ${eyes(29, 9, 4.2)}<path d="M28 37h8l-4 7z" fill="#F2A93B"/>`],
    '👾': ['Alien', '#E3F6D8',
      `<path d="M22 19L17 9M42 19l5-10" stroke="#5C9E31" stroke-width="3"/><circle cx="17" cy="9" r="3.5" fill="#00A896"/><circle cx="47" cy="9" r="3.5" fill="#00A896"/>
       <path d="M32 16c14 0 23 9 21 20-2 12-13 20-21 20s-19-8-21-20c-2-11 7-20 21-20z" fill="#7CC242"/>
       <ellipse cx="23" cy="33" rx="6" ry="8" fill="${INK}"/><ellipse cx="41" cy="33" rx="6" ry="8" fill="${INK}"/>
       <circle cx="25" cy="30" r="2" fill="#fff"/><circle cx="43" cy="30" r="2" fill="#fff"/>${smile(46, 4)}`],
    '🐱': ['Cat', '#FFF0CC',
      `<path d="M13 10l15 9-16 15zM51 10l-15 9 16 15z" fill="#D9921F"/>
       <ellipse cx="32" cy="36" rx="22" ry="20" fill="#F2B33D"/>${eyes(33)}
       <path d="M29 40h6l-3 3.5z" fill="#C2476B"/>${smile(45, 4)}
       <path d="M4 36l12 2M4 45l12-2M60 36l-12 2M60 45l-12-2" stroke="${INK}" stroke-width="1.5" opacity=".5"/>`],
    '🌟': ['Star', '#FFF3C4',
      `<path d="M32 6l7.5 16.5L57 25 44 37.5 47.5 56 32 47l-15.500 9L20 37.500 7 25l17.500-2.500z" fill="#FFD23F" stroke="#E9B50F" stroke-width="2" stroke-linejoin="round"/>
       ${eyes(31, 6, 3.2)}${smile(37, 5)}`],
    '🦄': ['Unicorn', '#E3F7F4',
      `<path d="M32 2l5 18H27z" fill="#FFD23F"/><path d="M14 14l12 8-11 10zM50 14l-12 8 11 10z" fill="#fff" stroke="#5ED6C6" stroke-width="2"/>
       <path d="M47 22q13 8 8 28l-9-6z" fill="#00A896"/><path d="M17 22Q4 30 9 50l9-6z" fill="#EC6A9E"/>
       <ellipse cx="32" cy="37" rx="18" ry="20" fill="#fff" stroke="#5ED6C6" stroke-width="2"/>
       <ellipse cx="32" cy="48" rx="11" ry="7" fill="#F6D9F0"/>${eyes(34, 8)}${smile(49, 4)}`]
  };

  const entry = id => ART[id] || ART['🤖'];
  const svg = id => {
    const [, background, body] = entry(id);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false">` +
      `<rect width="64" height="64" rx="18" fill="${background}"/>${body}</svg>`;
  };

  window.BotArt = {
    ids: Object.keys(ART),
    svg,
    label: id => entry(id)[0],
    url: id => `url("data:image/svg+xml,${encodeURIComponent(svg(id))}")`
  };
})();
