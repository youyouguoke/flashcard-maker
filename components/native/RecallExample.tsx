"use client";

import { useState } from "react";

/**
 * Recall-then-flip worked example for the active recall guide: one note,
 * run through answer-first retrieval and only then the flip to compare —
 * the same review behaviour the maker's flip cards use. Links back to the
 * homepage tool; shows no print or export step.
 */
export default function RecallExample({ toolHref = "/#tool" }: { toolHref?: string }) {
  const [note, setNote] = useState(
    "Hippocampus — consolidates short-term memories into long-term storage; damage to it stops new memories forming.",
  );
  const [front, setFront] = useState("What does the hippocampus do for memory?");
  const [answer, setAnswer] = useState("");
  const [flipped, setFlipped] = useState(false);
  const back =
    "Consolidates short-term memories into long-term storage; damage stops new memories forming.";

  return (
    <figure className="rcx-example" aria-label="A note run through answer-first retrieval">
      <div className="rcx-pane">
        <p className="fcmx-pane-label">1 · Your note</p>
        <textarea
          className="rcx-note"
          aria-label="The note you start from"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
        />
      </div>

      <div className="rcx-pane">
        <p className="fcmx-pane-label">2 · The card's front — answer before you flip</p>
        <input
          className="rcx-front"
          aria-label="The card front (the retrieval prompt)"
          value={front}
          onChange={(e) => setFront(e.target.value)}
        />
        <textarea
          className="rcx-answer"
          aria-label="Your answer, written or spoken before flipping"
          placeholder="Write or say your answer here, from memory…"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={3}
        />
        <button
          type="button"
          className="fcm-primary"
          aria-pressed={flipped}
          onClick={() => setFlipped((f) => !f)}
        >
          {flipped ? "Flip back" : "Flip and check"}
        </button>
      </div>

      <div className="rcx-pane">
        <p className="fcmx-pane-label">3 · Flip — compare with the back</p>
        <div className="rcx-card" role="figure" aria-label="The card, back showing when flipped">
          {flipped ? (
            <p className="rcx-card-back">{back}</p>
          ) : (
            <p className="rcx-card-front">{front.trim() || "—"}</p>
          )}
        </div>
        {flipped && answer.trim() === "" ? (
          <p className="rcx-compare">
            You flipped without an answer — that's re-reading in card form. Say or write one
            first, then check.
          </p>
        ) : null}
        {flipped && answer.trim() !== "" ? (
          <p className="rcx-compare">Side by side: your answer above, the back here. Missed part of it? The card stays in the deck.</p>
        ) : null}
        <p className="fcmx-small">
          <a href={toolHref}>Make your own deck with the flashcard maker</a>
        </p>
      </div>
    </figure>
  );
}
