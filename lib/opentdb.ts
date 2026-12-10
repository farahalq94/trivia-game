/**
 * Open Trivia Database client (https://opentdb.com), run in the browser.
 *
 * - Category 15 is "Entertainment: Video Games".
 * - A session token stops the API from repeating questions across games.
 * - The API allows one request per IP every 5 seconds; a rate-limited call
 *   waits and retries.
 * - Text comes URL-encoded (RFC 3986) so it decodes cleanly, without HTML
 *   entities.
 */

const BASE = "https://opentdb.com";
export const VIDEO_GAMES_CATEGORY_ID = 15;
const TOKEN_KEY = "opentdb-token";
/** Tokens expire after 6 hours of inactivity; renew a bit earlier. */
const TOKEN_MAX_AGE_MS = 5 * 60 * 60 * 1000;
const RATE_LIMIT_WAIT_MS = 5200;

export type Difficulty = "easy" | "medium" | "hard";

export type ApiQuestion = {
  question: string;
  answer: string;
  wrong: string[];
  difficulty: Difficulty;
};

type RawQuestion = {
  type: string;
  difficulty: Difficulty;
  category: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
};

/** Response codes documented at https://opentdb.com/api_config.php */
enum Code {
  Success = 0,
  NoResults = 1,
  InvalidParameter = 2,
  TokenNotFound = 3,
  TokenEmpty = 4,
  RateLimit = 5,
}

export class TriviaApiError extends Error {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const decode = (s: string) => decodeURIComponent(s);

let lastRequestAt = 0;
let servedWithoutToken = false;

/** GET a JSON endpoint, spacing calls 5s apart to respect the rate limit. */
async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const wait = lastRequestAt + RATE_LIMIT_WAIT_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequestAt = Date.now();
  const res = await fetch(url, { signal, cache: "no-store" });
  // Rate-limited calls come back as HTTP 429; treat them like response code 5.
  if (res.status === 429) return { response_code: Code.RateLimit, results: [] } as T;
  if (!res.ok) throw new TriviaApiError(`Open Trivia DB answered ${res.status}`);
  return res.json() as Promise<T>;
}

function readStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const { token, at } = JSON.parse(raw) as { token: string; at: number };
    return Date.now() - at < TOKEN_MAX_AGE_MS ? token : null;
  } catch {
    return null;
  }
}

function storeToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, JSON.stringify({ token, at: Date.now() }));
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage unavailable (private mode): the game still works, questions may repeat.
  }
}

async function requestToken(signal?: AbortSignal): Promise<string | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const data = await getJson<{ response_code: number; token?: string }>(`${BASE}/api_token.php?command=request`, signal);
    if (data.response_code === Code.Success && data.token) return data.token;
    if (data.response_code !== Code.RateLimit) return null;
  }
  return null;
}

async function resetToken(token: string, signal?: AbortSignal) {
  await getJson(`${BASE}/api_token.php?command=reset&token=${encodeURIComponent(token)}`, signal);
}

/**
 * Fetch `amount` multiple-choice Video Games questions, optionally of one
 * difficulty. Equivalent to
 * https://opentdb.com/api.php?amount=10&category=15&difficulty=easy&type=multiple
 * Throws TriviaApiError if the API can't supply them.
 */
export async function fetchVideoGameQuestions(
  amount: number,
  difficulty: Difficulty | null,
  signal?: AbortSignal,
): Promise<ApiQuestion[]> {
  let token = readStoredToken();
  // A first-time visitor gets questions straight away; the token (a second
  // request, 5s later under the rate limit) is fetched for the next game.
  if (!token && servedWithoutToken) {
    token = await requestToken(signal).catch(() => null);
    storeToken(token);
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const params = new URLSearchParams({
      amount: String(amount),
      category: String(VIDEO_GAMES_CATEGORY_ID),
      ...(difficulty ? { difficulty } : {}),
      type: "multiple",
      encode: "url3986",
    });
    if (token) params.set("token", token);

    const data = await getJson<{ response_code: number; results: RawQuestion[] }>(`${BASE}/api.php?${params}`, signal);

    switch (data.response_code) {
      case Code.Success:
        if (token) storeToken(token); // refresh the token's age
        else servedWithoutToken = true;
        return data.results.map((r) => ({
          question: decode(r.question),
          answer: decode(r.correct_answer),
          wrong: r.incorrect_answers.map(decode),
          difficulty: r.difficulty,
        }));
      case Code.RateLimit:
        continue; // getJson already spaces the retry 5s out
      case Code.TokenNotFound:
        token = await requestToken(signal).catch(() => null);
        storeToken(token);
        continue;
      case Code.TokenEmpty:
      case Code.NoResults:
        // Every question has been seen with this token: start the cycle again.
        if (token) {
          await resetToken(token, signal).catch(() => undefined);
          continue;
        }
        throw new TriviaApiError("Open Trivia DB has no questions to give");
      default:
        throw new TriviaApiError(`Open Trivia DB response code ${data.response_code}`);
    }
  }
  throw new TriviaApiError("Open Trivia DB is busy; try again in a moment");
}
