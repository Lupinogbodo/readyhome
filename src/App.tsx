import { useEffect, useMemo, useState } from "react";
import { buildKit, HAZARDS, NEEDS, PLAN_FIELDS, people, type Hazard, type Household, type Need } from "./kit";

const KEY = "readyhome:v1";

interface Saved {
  household: Household;
  done: string[];
  plan: Record<string, string>;
}

const DEFAULT: Saved = {
  household: { adults: 2, seniors: 0, children: 1, infants: 0, pets: 0, days: 3, hazards: ["flood"], needs: [] },
  done: [],
  plan: {},
};

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Saved;
      return { household: { ...DEFAULT.household, ...p.household }, done: p.done ?? [], plan: p.plan ?? {} };
    }
  } catch {
    /* ignore */
  }
  return DEFAULT;
}

function Counter({ label, value, onChange, hint }: { label: string; value: number; onChange: (n: number) => void; hint?: string }) {
  return (
    <div className="counter">
      <div>
        <span className="cl">{label}</span>
        {hint && <small>{hint}</small>}
      </div>
      <div className="ctl">
        <button type="button" aria-label={`Fewer ${label}`} onClick={() => onChange(Math.max(0, value - 1))}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`More ${label}`} onClick={() => onChange(Math.min(20, value + 1))}>+</button>
      </div>
    </div>
  );
}

export default function App() {
  const [state, setState] = useState<Saved>(load);
  const [tab, setTab] = useState<"kit" | "plan">("kit");
  const { household: h, done, plan } = state;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* optional */
    }
  }, [state]);

  const patch = (p: Partial<Household>) => setState((s) => ({ ...s, household: { ...s.household, ...p } }));
  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const sections = useMemo(() => buildKit(h), [h]);
  const allIds = useMemo(() => new Set(sections.flatMap((s) => s.items.map((i) => i.id))), [sections]);
  const total = allIds.size;
  const complete = done.filter((d) => allIds.has(d)).length;
  const pct = total ? Math.round((complete / total) * 100) : 0;
  const doneSet = new Set(done);

  const tick = (id: string) => setState((s) => ({ ...s, done: s.done.includes(id) ? s.done.filter((d) => d !== id) : [...s.done, id] }));

  return (
    <div className="app">
      <header className="no-print">
        <div className="stripe" aria-hidden />
        <p className="kicker">Be ready before it happens</p>
        <h1>Readyhome</h1>
        <p className="lede">
          Tell us who lives in your home and what you might face. You get exact quantities for your emergency kit, a
          checklist you can tick off, and a one-page family plan to print.
        </p>
      </header>

      <div className="layout">
        <aside className="setup no-print">
          <section>
            <h2>Your household</h2>
            <Counter label="Adults" value={h.adults} onChange={(n) => patch({ adults: n })} />
            <Counter label="Older people" hint="65 and over" value={h.seniors} onChange={(n) => patch({ seniors: n })} />
            <Counter label="Children" hint="1 to 12" value={h.children} onChange={(n) => patch({ children: n })} />
            <Counter label="Babies" hint="under 1" value={h.infants} onChange={(n) => patch({ infants: n })} />
            <Counter label="Pets" value={h.pets} onChange={(n) => patch({ pets: n })} />
          </section>

          <section>
            <h2>How long to prepare for</h2>
            <div className="seg" role="group" aria-label="Days of supplies">
              {([3, 7, 14] as const).map((d) => (
                <button key={d} type="button" className={h.days === d ? "on" : ""} onClick={() => patch({ days: d })}>{d} days</button>
              ))}
            </div>
            <p className="tip">Three days is the minimum. If roads or supply lines could be cut for longer, choose 7 or 14.</p>
          </section>

          <section>
            <h2>What could happen near you</h2>
            <ul className="opts">
              {HAZARDS.map((x) => (
                <li key={x.id}>
                  <label>
                    <input type="checkbox" checked={h.hazards.includes(x.id)} onChange={() => patch({ hazards: toggle<Hazard>(h.hazards, x.id) })} />
                    <span><b>{x.label}</b><small>{x.hint}</small></span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Special needs</h2>
            <ul className="opts">
              {NEEDS.map((x) => (
                <li key={x.id}>
                  <label>
                    <input type="checkbox" checked={h.needs.includes(x.id)} onChange={() => patch({ needs: toggle<Need>(h.needs, x.id) })} />
                    <span><b>{x.label}</b></span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <main>
          <div className="tabs no-print" role="tablist">
            <button role="tab" aria-selected={tab === "kit"} className={tab === "kit" ? "on" : ""} onClick={() => setTab("kit")}>Kit checklist</button>
            <button role="tab" aria-selected={tab === "plan"} className={tab === "plan" ? "on" : ""} onClick={() => setTab("plan")}>Family plan</button>
            <button className="print" onClick={() => window.print()}>Print</button>
          </div>

          {people(h) === 0 && <p className="empty">Add at least one person to build your kit.</p>}

          {(tab === "kit" || false) && people(h) > 0 && (
            <div className="kit">
              <div className="progress no-print" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Kit progress">
                <div className="bar"><div style={{ width: `${pct}%` }} /></div>
                <span>{complete} of {total} done · {pct}%</span>
              </div>
              <h2 className="print-only">Emergency kit for {people(h)} {people(h) === 1 ? "person" : "people"}, {h.days} days</h2>
              {sections.map((s) => (
                <section key={s.id} className="group">
                  <h3>{s.title}</h3>
                  <ul>
                    {s.items.map((i) => (
                      <li key={i.id} className={doneSet.has(i.id) ? "done" : ""}>
                        <label>
                          <input type="checkbox" checked={doneSet.has(i.id)} onChange={() => tick(i.id)} />
                          <span className="txt">
                            <span className="main">{i.text}{i.qty && <em>{i.qty}</em>}</span>
                            {i.note && <small>{i.note}</small>}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {tab === "plan" && (
            <div className="plan">
              <h2 className="print-only">Family emergency plan</h2>
              <p className="tip no-print">Fill this in together, then print it and keep a copy at home, in the go bag and on your phone.</p>
              {PLAN_FIELDS.map((f) => (
                <label key={f.id} className="pf">
                  <span className="pl">{f.label}</span>
                  <small>{f.hint}</small>
                  <textarea rows={2} value={plan[f.id] ?? ""} onChange={(e) => setState((s) => ({ ...s, plan: { ...s.plan, [f.id]: e.target.value } }))} />
                </label>
              ))}
            </div>
          )}

          <p className="disclaimer">
            Quantities follow commonly used humanitarian and civil-protection planning figures: about 4 litres of water
            per adult per day and about 2,100 kcal of food. Always follow advice from your own local authority, which
            knows your hazards better than any general tool. Your data stays in this browser.
          </p>
        </main>
      </div>
    </div>
  );
}
