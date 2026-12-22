import { domain as subtraction } from './subtraction.js';
import { domain as fractions } from './fractions.js';
import { domain as decimals } from './decimals.js';

export const domains = { subtraction, fractions, decimals };
// Reuse one pool per domain so cached predictions stay warm.
for (const d of Object.values(domains)) {
  const make = d.pool;
  let cached;
  d.pool = (...args) => (args.length ? make(...args) : (cached ||= make()));
}
export { subtraction, fractions, decimals };
