import assert from "node:assert/strict";
import { test } from "node:test";
import { readCourtSession, saveCourtSession, type CourtSession } from "../src/lib/court-session.ts";

function useStorage() {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "window", { configurable: true, value: { sessionStorage: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  } } });
  return values;
}

const answers = { own: "B", why: "A", pile: "A", when: "C", stock: "A", price: "A" } as const;
const film = { id: 7, title: "KEEPER／キーパー", originalTitle: "Keeper", releaseYear: "2025", posterPath: null };
const recorded = { attemptId: "a7118e2e-645f-4b5d-82fb-11422bd47379", revision: 2, tmdbId: 7, verdict: "clear" } as const;

test("restores a finished hearing with its appeal, closing and docket attempt", () => {
  useStorage();
  const session: CourtSession = { movie: { title: film.title, price: 3800, tmdb: film }, answers: { ...answers }, appeal: "screening", after: "closed", fromFilmPage: true, recorded };
  saveCourtSession(session);
  assert.deepEqual(readCourtSession(), session);
  saveCourtSession(null);
  assert.equal(readCourtSession(), null);
});

test("ignores unfinished, tampered or mismatched hearings", () => {
  const values = useStorage();
  const save = (value: unknown) => values.set("disc-or-die:court:result:v1", JSON.stringify(value));
  const movie = { title: "手入力", price: null };
  save({ movie, answers: { ...answers, price: undefined } });
  assert.equal(readCourtSession(), null, "unfinished");
  save({ movie, answers: { ...answers, own: "Z" } });
  assert.equal(readCourtSession(), null, "unknown answer");
  save({ movie, answers, appeal: "bribe" });
  assert.equal(readCourtSession(), null, "unknown appeal");
  save({ movie: { title: "", price: null }, answers });
  assert.equal(readCourtSession(), null, "empty title");
  save({ movie: { title: "x", price: null, tmdb: { ...film, posterPath: "https://evil.example/a.jpg" } }, answers });
  assert.equal(readCourtSession(), null, "bad poster");
  values.set("disc-or-die:court:result:v1", "{not json");
  assert.equal(readCourtSession(), null, "broken JSON");
  save({ movie, answers, recorded });
  assert.equal(readCourtSession()?.recorded, null, "an attempt for another film is dropped");
});
