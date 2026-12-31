import { createClient } from "redis"

const ALLOWED_MODES = ["classic", "inspect", "gravity", "cell-split"]
const ALLOWED_REVEAL_TIMES = [5, 10, 15, 20]
const ALLOWED_ROUNDS = [5, 10, 15, 20]

const COUNTRY_STARS_V1_KEY = "stars:v1:countries"
const COUNTRY_STARS_V2_KEY = "stars:v2:countries:sum"
const COUNTRY_COUNT_V2_KEY = "stars:v2:countries:count"

const getCountry = (req) => {
  const country = req.headers["x-vercel-ip-country"]
  return /^[A-Z]{2}$/.test(country ?? "") ? country : null
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  const { mode, score, revealTime, rounds } = req.body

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
    return res.status(400).json({
      error: "Invalid score",
    })
  }

  if (stars === 0) {
    return res.status(200).json({ success: true, skipped: true })
  }

  const normalizedScore = stars / maxScore
  const country = getCountry(req)

  const client = createClient({
    url: process.env.KV_REDIS_URL,
  })

  client.on("error", (err) => console.log("Redis Client Error", err))

  try {
    await client.connect()

    const key = `singleplayer:v1:${mode}`
    const transaction = client.multi().rPush(key, normalizedScore.toFixed(4))

    if (country) {
      transaction.hIncrBy(COUNTRY_STARS_V1_KEY, country, stars)
      transaction.hIncrBy(COUNTRY_STARS_V2_KEY, country, stars)
      transaction.hIncrBy(COUNTRY_COUNT_V2_KEY, country, 1)
    }

    const replies = await transaction.exec()

    await client.disconnect()

    // Reihenfolge der Antworten: rPush, v1, v2 sum, v2 count
    return res.status(200).json({
      success: true,
      ...(country && { country, total: Number(replies[2]) }),
    })
  } catch (error) {
    if (client.isOpen) {
      await client.disconnect()
    }

    return res.status(500).json({
      error: error.message,
    })
  }
}