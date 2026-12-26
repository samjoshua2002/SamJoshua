// One account on several devices. Each device sends what is new on it and gets what is new elsewhere. Games are known by their id, and days and puzzles are kept per device and added up on the way out, so nothing counts twice.
const ID = /^[\w-]{1,40}$/, DAY = /^\d{4}-\d\d-\d\d$/, plain = x => !!x && typeof x === 'object' && !Array.isArray(x), whole = (n, most) => Math.max(0, Math.min(most, Math.floor(+n) || 0)), json = (x, most) => { const s = JSON.stringify(x); return s.length <= most ? s : null; }, short = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
const days = d => Object.fromEntries(Object.entries(plain(d) ? d : {}).filter(([k, v]) => DAY.test(k) && plain(v)).slice(-4000).map(([k, v]) => [k, { g: whole(v.g, 999), p: whole(v.p, 9999), t: whole(v.t, 9999) }])), puzzles = p => ({ solved: whole(p?.solved, 1e6), tried: whole(p?.tried, 1e6), run: whole(p?.run, 1e6), best: whole(p?.best, 1e6), at: whole(p?.at, 1e14) });
/** One finished game in a line, with only the parts that belong there. */
function line(x) {
  if (!plain(x) || !ID.test(x.id) || !(x.won === null || [1, 0, -1].includes(x.won)) || ![1, -1, 2].includes(x.me)) return null;
  return { id: x.id, at: whole(x.at, 1e14), me: x.me, won: x.won, how: short(x.how, 24), kind: short(x.kind, 24), speed: short(x.speed, 24), foe: short(x.foe, 12), level: whole(x.level, 99), name: short(x.name, 40), moves: whole(x.moves, 2000), opening: typeof x.opening === 'string' ? x.opening.slice(0, 80) : null, acc: x.acc === null || x.acc === undefined ? null : Math.min(100, whole(x.acc, 100)), kinds: plain(x.kinds) ? Object.fromEntries(Object.entries(x.kinds).filter(([k]) => /^[a-z]{1,14}$/.test(k)).slice(0, 16).map(([k, n]) => [k, whole(n, 999)])) : null, best: plain(x.best) && json(x.best, 600) ? x.best : null, ...(x.v && { v: whole(x.v, 99) }), ...(x.unread && { unread: true }) };
}
export function share({ db, sql }, who, d) {
  if (!ID.test(d.device ?? '')) return null; const since = whole(d.since, 1e12), rows = sql.news.all(who, since), more = rows.length === 200; let rev = sql.rev.get(who).n;
  db.exec('BEGIN'); try {
    const put = (id, at, l, s) => { const was = sql.line.get(who, id), old = was?.line ? JSON.parse(was.line) : null, best = !l ? old : old && old.acc !== null && l.acc === null ? old : l, save = s ?? was?.save ?? null, text = best && JSON.stringify(best); if (was && text === was.line && save === was.save) return; sql.write.run(who, id, best?.at || at, ++rev, text, save); };
    for (const x of (Array.isArray(d.log) ? d.log : []).slice(0, 200)) { const l = line(x); if (l) put(l.id, l.at, l, null); }
    for (const g of (Array.isArray(d.games) ? d.games : []).slice(0, 40)) { const s = plain(g) && ID.test(g.id) && plain(g.save) && Array.isArray(g.save.line) && plain(g.foe) && Array.isArray(g.names) ? json({ id: g.id, save: g.save, me: g.me, foe: g.foe, names: g.names.slice(0, 2).map(n => short(n, 40)), left: whole(g.left, 1e14) }, 9e4) : null; if (s) put(g.id, whole(g.left, 1e14), null, s); }
    sql.trim.run(who); sql.light.run(who);
    const own = json({ days: days(d.own?.days), puzzles: puzzles(d.own?.puzzles) }, 4e5); if (own) sql.tally.run(who, d.device, own);
    const p = plain(d.prefs) && plain(d.prefs.all) ? json(d.prefs.all, 4000) : null, at = Math.min(Date.now() + 6e4, whole(d.prefs?.at, 1e14)), had = sql.choices.get(who); if (p && at > (had?.at ?? 0)) sql.choose.run(who, at, p);
    /* a person with very many devices: the two oldest become one, so the list stays short */
    const all = sql.devices.all(who); if (all.length > 40) { const [a, b] = all.filter(x => x.device !== d.device && x.device !== 'before').slice(0, 2), old = all.find(x => x.device === 'before'); sql.tally.run(who, 'before', JSON.stringify(sum([old, a, b].filter(Boolean).map(x => JSON.parse(x.body))))); sql.forget.run(who, a.device); sql.forget.run(who, b.device); }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  const c = sql.choices.get(who); return { seen: more ? rows.at(-1).rev : rev, more, log: rows.filter(r => r.line).map(r => JSON.parse(r.line)), games: rows.filter(r => r.save).map(r => JSON.parse(r.save)), others: sum(sql.devices.all(who).filter(x => x.device !== d.device).map(x => JSON.parse(x.body))), prefs: c ? { at: c.at, all: JSON.parse(c.body) } : null };
}
function sum(l) { const o = { days: {}, puzzles: { solved: 0, tried: 0, run: 0, best: 0, at: 0 } }; for (const x of l) { for (const k in x.days) { const t = o.days[k] ??= { g: 0, p: 0, t: 0 }; for (const n of ['g', 'p', 't']) t[n] += x.days[k][n]; } const p = o.puzzles, q = x.puzzles; p.solved += q.solved; p.tried += q.tried; p.best = Math.max(p.best, q.best); if (q.at > p.at) { p.at = q.at; p.run = q.run; } } return o; }
