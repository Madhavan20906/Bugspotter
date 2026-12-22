import { domains } from '../engine/domains.js';

export const domainSwitch = active => `<div class="seg" role="group" aria-label="Topic">${Object.values(domains).map(d => `<button type="button" data-topic="${d.id}" aria-pressed="${d.id === active}">${d.short}</button>`).join('')}</div>`;

// Bars render at their final width; replay growth from where each rule stood last time,
// so a new answer reads as beliefs shifting rather than a fresh chart.
const last = new Map();
export function animateBars(root) {
  const items = [...root.querySelectorAll('.beliefs li')].map(li => ({ f: li.querySelector('.fill'), k: li.querySelector('b').textContent }));
  const widths = items.map(({ f }) => f.style.width);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) items.forEach(({ f, k }) => (f.style.width = last.get(k) || '0'));
  requestAnimationFrame(() => requestAnimationFrame(() => items.forEach(({ f, k }, i) => { f.style.width = widths[i]; last.set(k, widths[i]); })));
}
