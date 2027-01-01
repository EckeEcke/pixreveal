import { createHmac } from "node:crypto"
import { createClient } from "redis"

const ALLOWED_MODES = ["classic", "inspect", "gravity", "cell-split"]
const ALLOWED_REVEAL_TIMES = [5, 10, 15, 20]
const ALLOWED_ROUNDS = [5, 10, 15, 20]

const COUNTRY_STARS_V1_KEY = "stars:v1:countries"
const COUNTRY_STARS_V2_KEY = "stars:v2:countries:sum"
const COUNTRY_COUNT_V2_KEY = "stars:v2:countries:count"

// Maximal 20 gespeicherte Scores pro IP in 10 Minuten
const RATE_LIMIT_MAX = 20
const RATE_LIMIT_WINDOW_SECONDS = 600

// Pro Modus bleiben nur die neuesten 50.000 Scores, ältere werden gelöscht
const MAX_SCORE_ENTRIES = 50_000

const getCountry = (req) => {
  const country = req.headers["x-vercel-ip-country"]
  return /^[A-Z]{2}$/.test(country ?? "") ? country : null
}

// IP wird nur gehasht gespeichert
const getRateLimitKey = (req) => {
  const ip =
    req.headers["x-real-ip"] ??
    req.headers["x-forwarded-for"]?.split(",")[0].trim() ??
    "unknown"

  const hash = createHmac("sha256", process.env.RATE_LIMIT_SALT ?? "pixreveal")
    .update(ip)
    .digest("hex")

  return `ratelimit:singleplayer:${hash}`
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST")
    return res.status(405).json({ error: "Method not allowed" })
  }

  if (!req.headers["content-type"]?.startsWith("application/json")) {
    return res.status(415).json({ error: "Content-Type must be application/json" })
  }

  // req.body wirft bei ungültigem JSON
  let body
  try {
    body = req.body ?? {}
  } catch {
    return res.status(400).json({ error: "Invalid JSON" })
  }

  const { mode, score, revealTime, rounds } = body

  if (!ALLOWED_MODES.includes(mode)) {
    return res.status(400).json({ error: "Invalid mode" })
  }

  if (score === undefined || revealTime === undefined || rounds === undefined) {
    return res.status(400).json({
      error: "score, revealTime and rounds required",
    })
  }

  const stars = Number(score)
  const time = Number(revealTime)
  const roundCount = Number(rounds)

  if (
    !ALLOWED_REVEAL_TIMES.includes(time) ||
    !ALLOWED_ROUNDS.includes(roundCount)
  ) {
    return res.status(400).json({ error: "Invalid game settings" })
  }

  const maxScore = time * roundCount

  if (!Number.isInteger(stars) || stars < 0 || stars > maxScore) {
    return res.status(400).json({ error: "Invalid score" })
  }

  if (stars === 0) {
    return res.status(200).json({ success: true, skipped: true })
  }

  const normalizedScore = stars / maxScore
  const country = getCountry(req)

  const client = createClient({
    url: process.env.KV_REDIS_URL,
    socket: {
      connectTimeout: 3000,
      reconnectStrategy: false,
    },
  })

  client.on("error", (err) => console.error("Redis Client Error", err))

  try {
    await client.connect()

    const rateLimitKey = getRateLimitKey(req)
    const [, requestCount] = await client
      .multi()
      .set(rateLimitKey, "0", { NX: true, EX: RATE_LIMIT_WINDOW_SECONDS })
      .incr(rateLimitKey)
      .exec()

    if (Number(requestCount) > RATE_LIMIT_MAX) {
      res.setHeader("Retry-After", String(RATE_LIMIT_WINDOW_SECONDS))
      return res.status(429).json({ error: "Too many requests" })
    }

    const key = `singleplayer:v1:${mode}`
    const transaction = client.multi().rPush(key, normalizedScore.toFixed(4))

    if (country) {
      transaction.hIncrBy(COUNTRY_STARS_V1_KEY, country, stars)
      transaction.hIncrBy(COUNTRY_STARS_V2_KEY, country, stars)
      transaction.hIncrBy(COUNTRY_COUNT_V2_KEY, country, 1)
    }

    // am Ende, damit sich die Indizes der Antworten nicht verschieben
    transaction.lTrim(key, -MAX_SCORE_ENTRIES, -1)

    const replies = await transaction.exec()

    // Reihenfolge der Antworten: rPush, v1, v2 sum, v2 count, lTrim
    return res.status(200).json({
      success: true,
      ...(country && { country, total: Number(replies[2]) }),
    })
  } catch (error) {
    console.error("Saving score failed", error)
    return res.status(500).json({ error: "Internal server error" })
  } finally {
    if (client.isOpen) {
      await client.disconnect()
    }
  }
}