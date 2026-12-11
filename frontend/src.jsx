import React, { useEffect, useState as state } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
async function api(path, data) {
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const j = await r.json();
  if (!r.ok)
    throw Error(
      typeof j.detail === "string"
        ? j.detail
        : r.status === 429
          ? "Please wait a minute."
          : "Check your details and try again.",
    );
  return j;
}
function FAQ() {
  const [list, set] = state([]);
  useEffect(() => {
    api("faqs")
      .then(set)
      .catch(() => set(null));
  }, []);
  return (
    <section>
      <h2>Courier FAQs</h2>
      {list
        ? list.map((f) => (
            <details key={f.id}>
              <summary>{f.question}</summary>
              <p>{f.answer}</p>
            </details>
          ))
        : "Help unavailable. Refresh to retry."}
    </section>
  );
}
function Home() {
  return (
    <>
      <div className="hero">
        <div>
          <small>INTERCITY COURIER • INDIA</small>
          <h1>
            Send a parcel.
            <br />
            <em>Follow every stop.</em>
          </h1>
          <p>
            Choose a speed, see the full price and follow your parcel from
            pickup to delivery.
          </p>
          <a className="btn" href="/book">
            Book a courier ↗
          </a>{" "}
          <a className="ghost" href="/chat">
            AI support
          </a>
        </div>
        <div className="poster">
          <svg
            viewBox="0 0 360 270"
            role="img"
            aria-label="Parcel on a route from Tirupati to Hyderabad"
          >
            <path
              d="M0 220 Q190 260 110 160 T310 45"
              fill="none"
              stroke="#c2ffdf"
              strokeWidth="4"
              strokeDasharray="9 8"
            />
            <circle cx="310" cy="45" r="12" fill="#c2ffdf" />
            <g transform="translate(135 85) rotate(-9 80 70)">
              <path fill="#ffcf90" d="M0 40 80 0 160 40 80 80Z" />
              <path fill="#ffac59" d="M0 40 80 80V167L0 127Z" />
              <path fill="#de7535" d="M160 40 80 80V167L160 127Z" />
              <path fill="#fff0bc" d="M32 24 49 16 129 56V92L112 101V64Z" />
              <text x="12" y="105" fill="#572f22" fontWeight="900">
                Skyppy
              </text>
            </g>
            <text x="194" y="49" fill="white">
              Hyderabad
            </text>
            <text x="20" y="202" fill="white">
              Tirupati
            </text>
          </svg>
          <b>● In transit</b>　 Sample route
        </div>
      </div>
      <h2>How it works</h2>
      <div className="cards">
        {[
          "01 / Enter both addresses",
          "02 / Compare delivery speeds",
          "03 / Track with your private ID",
        ].map((t, i) => (
          <article key={t}>
            <b>{t}</b>
            <p>
              {
                [
                  "Pack a sealed box up to 10 kg.",
                  "Standard from ₹99 or Express from ₹169.",
                  "Check the latest scan and next update.",
                ][i]
              }
            </p>
          </article>
        ))}
      </div>
      <FAQ />
    </>
  );
}
function Chat() {
  const [log, set] = state([]),
    [busy, wait] = state(false);
  async function ask(q) {
    if (!q.trim() || busy) return;
    wait(true);
    try {
      let a = await api("chat", {
        question: q,
        previous: log.at(-1)?.mode === "clarify" ? 0 : log.at(-1)?.source?.id,
      });
      set([...log, { q, ...a }]);
    } catch {
      set([
        ...log,
        { q, answer: "Connection unavailable. Please retry.", mode: "handoff" },
      ]);
    } finally {
      wait(false);
    }
  }
  return (
    <section>
      <small>LOCAL RETRIEVAL • DEMO POLICIES</small>
      <h2>Ask Skyppy</h2>
      {[
        "Shipping cost",
        "Maximum weight",
        "When will I receive my refund?",
        "Insurance?",
      ].map((q) => (
        <button key={q} className="ghost" onClick={() => ask(q)}>
          {q}
        </button>
      ))}
      <div aria-live="polite">
        {log.map(({ q, answer, source, mode }, i) => (
          <article key={i}>
            <b>{q}</b>
            <p>{answer}</p>
            {source ? (
              <details>
                <summary>
                  Source · FAQ {source.id} — {source.question}
                </summary>
                {source.answer}
              </details>
            ) : mode === "handoff" ? (
              <a href="/support">Request human help (demo)</a>
            ) : null}
          </article>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(e.target.q.value);
          e.target.reset();
        }}
      >
        <input
          name="q"
          required
          maxLength="400"
          aria-label="Question"
          placeholder="Ask about a courier policy"
        />
        <button disabled={busy}>{busy ? "Searching…" : "Ask ↗"}</button>
      </form>
    </section>
  );
}
function Support() {
  const [msg, set] = state("");
  return (
    <section>
      <h2>Request human help</h2>
      <p>
        Demo only. This logs a topic locally on the service. No agent will be
        contacted.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            set(
              "Demo ticket " +
                (await api("support", { topic: e.target.topic.value })).id,
            );
          } catch {
            set("Please retry.");
          }
        }}
      >
        <select aria-label="Topic" name="topic">
          <option>Refund</option>
          <option>Tracking</option>
          <option>Other</option>
        </select>
        <button>Create demo request</button>
      </form>
      {msg}
    </section>
  );
}
function Book() {
  const [s, step] = state(0),
    [d, set] = state({
      slot: "10 am – 1 pm",
      category: "Clothing",
      kind: "Box",
      fragile: false,
      tier: "Standard",
      payment: "UPI",
    }),
    [prices, price] = state({}),
    [err, error] = state(""),
    [busy, wait] = state(false);
  const over = +d.weight > 10,
    today = new Date().toISOString().slice(0, 10);
  function field(k, label, type = "text", props = {}) {
    return (
      <label key={k}>
        {label}
        <input
          required
          name={k}
          type={type}
          value={d[k] ?? ""}
          onChange={(e) => set({ ...d, [k]: e.target.value })}
          {...props}
        />
      </label>
    );
  }
  function select(k, label, options) {
    return (
      <label>
        {label}
        <select
          value={d[k]}
          onChange={(e) => set({ ...d, [k]: e.target.value })}
        >
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  function contact(k) {
    return Object.fromEntries(
      ["name", "phone", "address", "pin"].map((n) => [n, d[k + n]]),
    );
  }
  async function next(e) {
    e.preventDefault();
    error("");
    wait(true);
    try {
      if (s === 1) price(await api("quotes", d));
      if (s === 3) {
        const r = await api("bookings", {
          ...d,
          sender: contact("Sender"),
          receiver: contact("Receiver"),
        });
        sessionStorage.setItem("id", r.id);
        location.href = "/confirmed";
        return;
      }
      step(s + 1);
      window.scrollTo(0, 0);
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section>
      <small>STEP {s + 1} / 5</small>
      <h2>
        {
          [
            "Pickup and drop",
            "Parcel details",
            "Choose delivery",
            "Review and pay",
          ][s]
        }
      </h2>
      <form onSubmit={next}>
        {s === 0 && (
          <>
            <p>Use fictional details only.</p>
            {["Sender", "Receiver"].map((k) => (
              <article key={k}>
                <b>{k}</b>
                {field(k + "name", "Name", "text", {
                  minLength: 2,
                  maxLength: 60,
                })}
                {field(k + "phone", "Mobile number", "tel", {
                  pattern: "[6-9][0-9]{9}",
                  placeholder: "10 digits",
                })}
                {field(k + "address", "Street and city", "text", {
                  minLength: 6,
                  maxLength: 180,
                })}
                {field(k + "pin", "PIN code", "text", {
                  pattern: "[1-9][0-9]{5}",
                })}
              </article>
            ))}
            {field("pickup", "Pickup date", "date", { min: today })}
            {select("slot", "Window (IST)", ["10 am – 1 pm", "2 pm – 5 pm"])}
          </>
        )}
        {s === 1 && (
          <>
            {select("category", "Contents", [
              "Clothing",
              "Books",
              "Documents",
              "Household",
            ])}
            {select("kind", "Packaging", ["Box", "Envelope"])}
            <div className="dims">
              {["length", "width", "height"].map((k, i) =>
                field(k, k + " (cm)", "number", {
                  step: 0.1,
                  min: 0.1,
                  max: i ? 40 : 60,
                }),
              )}
            </div>
            {field("weight", "Weight (kg)", "number", {
              min: 0.01,
              max: 10,
              step: 0.01,
              "aria-invalid": over,
            })}
            {over && (
              <p role="alert">
                Your parcel exceeds the maximum allowed weight of 10 kg. Please
                reduce the weight or split it into separate parcels.{" "}
                <button
                  type="button"
                  onClick={() =>
                    document.querySelector("[name=weight]").select()
                  }
                >
                  Edit weight
                </button>
              </p>
            )}
            <label>
              <input
                type="checkbox"
                checked={d.fragile}
                onChange={(e) => set({ ...d, fragile: e.target.checked })}
              />{" "}
              Fragile
            </label>
            <p>
              Cushion and seal contents. Maximum 60 × 40 × 40 cm. No cash,
              illegal goods, explosives or flammable liquids.
            </p>
          </>
        )}
        {s === 2 &&
          Object.entries(prices).map(([k, v]) => (
            <article key={k}>
              <label>
                <input
                  type="radio"
                  checked={k === d.tier}
                  onChange={() => set({ ...d, tier: k })}
                />{" "}
                {k} • ₹{v.total}
              </label>
              <p>
                {v.eta} · ₹{v.base} base + ₹{v.extra} extra
              </p>
            </article>
          ))}
        {s === 3 && (
          <>
            <article>
              {["Sender", "Receiver"].map((k) => (
                <p key={k}>
                  {k} · {Object.values(contact(k)).join(", ")}
                </p>
              ))}
              <b>
                {d.category} • {d.weight} kg • {d.tier}
              </b>
              <p>
                Pickup {d.pickup} · {d.slot}
                <br />
                Arrival {prices[d.tier].eta}
              </p>
            </article>
            {select(
              "payment",
              "Simulated payment • Card includes debit and credit",
              ["UPI", "Card"],
            )}
            <p>No money will be charged.</p>
          </>
        )}
        {err && <p role="alert">{err}</p>}
        {s > 0 && (
          <button
            className="ghost"
            type="button"
            onClick={() => {
              step(s - 1);
              error("");
            }}
          >
            Back
          </button>
        )}
        <button disabled={busy || over}>
          {s === 3 ? "Simulate payment ₹" + prices[d.tier].total : "Continue"}
        </button>
      </form>
    </section>
  );
}
function Track() {
  const [id, set] = state(sessionStorage.getItem("id") || ""),
    [r, show] = state(null),
    [err, error] = state("");
  useEffect(() => {
    if (!id) return;
    let active = true;
    async function read() {
      try {
        let v = await api("tracking/" + encodeURIComponent(id));
        if (active) {
          show(v);
          error("");
        }
      } catch (e) {
        if (active) error(e.message);
      }
    }
    read();
    let t = setInterval(read, 4000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [id]);
  return (
    <section>
      <small>SIMULATION • 30 SECONDS PER STAGE</small>
      <h2>
        {location.pathname === "/confirmed" && id
          ? "Booking confirmed"
          : "Track a parcel"}
      </h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (id !== e.target.code.value.trim()) {
            sessionStorage.setItem("id", e.target.code.value.trim());
            show(null);
            set(e.target.code.value.trim());
          } else location.reload();
        }}
      >
        <input
          name="code"
          aria-label="Tracking ID"
          placeholder="Private tracking ID"
          required
          pattern="[a-f0-9]{32}"
          defaultValue={id}
        />
        <button>Track</button>
      </form>
      {err && <p>{err}</p>}
      {r && (
        <article>
          <b>{r.cancelled ? "Cancelled" : r.stages[r.step]}</b>
          <p>Private ID · {r.id}</p>
          {!r.cancelled && (
            <>
              <p>
                {r.tier} • ₹{r.total} • ETA {r.eta}
              </p>
              <progress value={r.step + 1} max="6" />
              {r.stages.map((v, i) => (
                <p key={v}>
                  {i <= r.step ? "✅" : "○"} {v}
                </p>
              ))}
              Last scan {new Date(r.last * 1000).toLocaleTimeString()}{" "}
              {r.next &&
                " · Next " + new Date(r.next * 1000).toLocaleTimeString()}
              <p>
                {r.step < 2 && (
                  <button
                    onClick={async () => {
                      try {
                        show(await api("bookings/" + id + "/cancel", {}));
                      } catch (e) {
                        error(e.message);
                      }
                    }}
                  >
                    Cancel
                  </button>
                )}
              </p>
            </>
          )}
          <a href="/support">Get support</a>
        </article>
      )}
    </section>
  );
}
const Page =
  {
    "/chat": Chat,
    "/book": Book,
    "/track": Track,
    "/confirmed": Track,
    "/faq": FAQ,
    "/support": Support,
  }[location.pathname] || Home;
createRoot(document.getElementById("root")).render(
  <>
    <header>
      <a href="/" className="brand">
        Skyppy ↗
      </a>
      <nav>
        <a href="/track">Track</a>
        <a href="/faq">FAQs</a>
        <a href="/chat">AI support</a>
        <a href="/book" className="btn">
          Book
        </a>
      </nav>
    </header>
    <main>
      <Page />
    </main>
    <footer>
      Skyppy • Assessment demo · Fictional policies and simulated shipments ·
      Temporary records · <a href="/support">Help</a>
    </footer>
  </>,
);
