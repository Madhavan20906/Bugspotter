// Reads a teacher's own worksheet: typed problems with the answers a student gave.

/** An answer as a person would type it. Decimals are answered by naming the larger number, or "equal". */
export function readAnswer(dom, text, problem) {
  const s = String(text).trim();
  if (dom.id !== 'decimals') return dom.parseAnswer(s);
  if (/^(=|equal|same)$/i.test(s)) return '=';
  if (s === problem.x) return 'A';
  if (s === problem.y) return 'B';
  if (!/^\d*\.?\d+$/.test(s)) return null;
  const x = Number(problem.x), y = Number(problem.y), v = Number(s);
  return x === y ? null : v === x ? 'A' : v === y ? 'B' : null; // .6 is a way of writing 0.6
}

/**
 * rows: [{ problem, answer }] as typed. Rows with no answer were skipped by the student.
 * Returns { obs, errors: [{ row, part: 'problem' | 'answer' }] }, with rows counted from 1.
 */
export function readWorksheet(dom, rows) {
  const obs = [], errors = [];
  rows.forEach(({ problem, answer }, i) => {
    if (!problem.trim() && !answer.trim()) return;
    const p = dom.parse(problem);
    if (!p) { errors.push({ row: i + 1, part: 'problem' }); return; }
    if (!answer.trim()) return;
    const a = readAnswer(dom, answer, p);
    if (a === null) errors.push({ row: i + 1, part: 'answer' });
    else obs.push({ problem: p, answer: a });
  });
  return { obs, errors };
}
