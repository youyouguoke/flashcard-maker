// Shared renderer for the site's prose pages (legal, refund). It walks the
// approved content file's sections in order and renders the pieces the kit
// already knows how to show: body paragraphs, items, steps, tables, FAQs.
// Inline [label](href) links in copy become real anchors.
import type { PageSection } from "@/lib/content";

export function LinkedText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!m) return <span key={i}>{part}</span>;
        return (
          <a key={i} href={m[2]}>
            {m[1]}
          </a>
        );
      })}
    </>
  );
}

export function ProseSection({ s }: { s: PageSection }) {
  return (
    <section key={s.id} id={s.id} className="fcm-prose-section">
      <h2>{s.title}</h2>
      {s.body ? (
        <p className="fcm-prose-body">
          <LinkedText text={s.body} />
        </p>
      ) : null}
      {"table" in s && s.table ? (
        <div className="ss-scroll">
          <table className="fcm-table">
            {s.table.caption ? <caption>{s.table.caption}</caption> : null}
            <thead>
              <tr>
                {s.table.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.table.rows.map((r) => (
                <tr key={r.recordKey ?? r.cells[0]}>
                  {r.cells.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {s.table.lastCheckedAt ? (
            <p className="fcm-checked">
              Checked <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time>
            </p>
          ) : null}
        </div>
      ) : null}
      {"items" in s && s.items ? (
        <div className="fcm-items">
          {s.items.map((it) => (
            <div key={it.title} className="fcm-item">
              <h3>{it.title}</h3>
              <p>
                <LinkedText text={it.body} />
              </p>
            </div>
          ))}
        </div>
      ) : null}
      {"steps" in s && s.steps ? (
        <ol className="fcm-steps">
          {s.steps.map((st) => (
            <li key={st.title}>
              <h3>{st.title}</h3>
              <p>{st.body}</p>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}

export function ProseFaq({
  faq,
  title,
  intro,
}: {
  faq: { question: string; answer: string }[];
  title: string;
  intro?: string;
}) {
  return (
    <section id="faq" className="fcm-prose-section">
      <h2>{title}</h2>
      {intro ? (
        <p className="fcm-prose-body">
          <LinkedText text={intro} />
        </p>
      ) : null}
      <dl className="fcm-faq">
        {faq.map((f) => (
          <div key={f.question}>
            <dt>{f.question}</dt>
            <dd>
              <LinkedText text={f.answer} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
