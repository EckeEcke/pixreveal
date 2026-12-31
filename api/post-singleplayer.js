import { createClient } from "redis"

const COUNTRY_STARS_V1_KEY = "stars:v1:countries"
const COUNTRY_STARS_V2_KEY = "stars:v2:countries:sum"
const COUNTRY_COUNT_V2_KEY = "stars:v2:countries:count"

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  const minCount = Math.max(0, Number(req.query.minCount ?? 0) || 0)
  const includeAllTime = req.query.includeAllTime === "1"

  const client = createClient({
    url: process.env.KV_REDIS_URL,
  })

  client.on("error", (err) => console.log("Redis Client Error", err))

  try {
    await client.connect()

    const queries = [
      client.hGetAll(COUNTRY_STARS_V2_KEY),
      client.hGetAll(COUNTRY_COUNT_V2_KEY),
    ]

    if (includeAllTime) {
      queries.push(client.hGetAll(COUNTRY_STARS_V1_KEY))
    }

    const [sums, counts, allTimeStars] = await Promise.all(queries)

    await client.disconnect()

    const codes = new Set([
      ...Object.keys(counts ?? {}),
      ...(includeAllTime ? Object.keys(allTimeStars ?? {}) : []),
    ])

    const countries = Array.from(codes)
      .map((code) => {
        const sum = Number(sums?.[code] ?? 0)
        const count = Number(counts?.[code] ?? 0)
        const avg = count > 0 ? Number((sum / count).toFixed(2)) : 0

        const entry = {
          country: code,
          sum,
          count,
          avg,
        }

        if (includeAllTime) {
          entry.allTimeStars = Number(allTimeStars?.[code] ?? 0)
        }

        return entry
      })
      .filter((entry) => entry.count >= minCount)
      .sort((a, b) => b.avg - a.avg || b.count - a.count)

    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300")

    return res.status(200).json({
      version: "v2",
      countries,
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