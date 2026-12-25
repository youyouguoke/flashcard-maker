"use client";

import { useState } from "react";

type Row = { front: string; back: string };

const INITIAL: Row[] = [
  { front: "Capital of France", back: "Paris" },
  { front: "Capital of Japan", back: "Tokyo" },
  { front: "Capital of Canada", back: "Ottawa" },
  { front: "Capital of Brazil", back: "Brasília" },
  { front: "Capital of Egypt", back: "Cairo" },
  { front: "Capital of Kenya", back: "Nairobi" },
  { front: "Capital of Norway", back: "Oslo" },
  { front: "Capital of Peru", back: "Lima" },
];

/**
 * Worked example: eight editable note lines ("before") rendered live as a
 * two-column printable sheet ("after") — the same output the maker prints.
 */
export default function WorkedExample({
  toolHref = "#tool",
}: {
  /** Where "open the maker" points: the homepage tool on guide pages. */
  toolHref?: string;
}) {
  const [rows, setRows] = useState<Row[]>(INITIAL);

  const update = (i: number, key: keyof Row, value: string) => {
    setRows((r) => r.map((row, j) => (j === i ? { ...row, [key]: value } : row)));
  };

  const filled = rows.filter((r) => r.front.trim() || r.back.trim());

  return (
    <div className="fcmx-example">
      <div className="fcmx-pane">
        <p className="fcmx-pane-label">Before — your notes, one line per card</p>
        <div className="fcmx-notes">
          {rows.map((row, i) => (
            <div key={i} className="fcmx-note-row">
              <input
                aria-label={`Front ${i + 1}`}
                value={row.front}
                onChange={(e) => update(i, "front", e.target.value)}
              />
              <input
                aria-label={`Back ${i + 1}`}
                value={row.back}
                onChange={(e) => update(i, "back", e.target.value)}
              />
            </div>
          ))}
        </div>
        <p className="fcmx-small">
          <a href={toolHref}>Open the flashcard maker to make your own deck</a>
        </p>
      </div>

      <div className="fcmx-pane">
        <p className="fcmx-pane-label">After — the printable two-column sheet</p>
        <div className="fcmx-sheet" role="figure" aria-label="Printable two-column flashcard sheet">
          <div className="fcmx-sheet-head">
            <span>World capitals</span>
            <span>Front / back</span>
          </div>
          <div className="fcmx-sheet-grid">
            {filled.map((row, i) => (
              <div key={i} className="fcmx-cell">
                <span className="fcmx-cell-front">{row.front.trim() || "—"}</span>
                <span className="fcmx-cell-back">{row.back.trim() || "—"}</span>
              </div>
            ))}
            {filled.length === 0 && (
              <div className="fcmx-cell fcmx-cell-empty">Type a line above to see the card here.</div>
            )}
          </div>
          <p className="fcmx-cut-note">✂ dashed lines = cut lines · A4 / Letter · fold or cut apart</p>
        </div>
      </div>
    </div>
  );
}
