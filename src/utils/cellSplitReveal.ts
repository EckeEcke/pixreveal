const EMPTY_LIMIT = 0.75
const LEVEL_GROWTH = 1.7

type PixelArray = number[][]
type Random = () => number

interface Cell {
  x: number
  y: number
  w: number
  h: number
  size: number
  val: number
}

interface Split {
  at: number
  parent: Cell
  children: Cell[]
}

export interface VisibleCell extends Cell {
  ageMs: number
}

export interface CellSplitResult {
  changed: boolean
  cells: VisibleCell[]
}

export interface CellSplitReveal {
  setPaused(value: boolean, now: number): void
  advance(now: number): CellSplitResult
  readonly progress: number
}

const createRandom = (seed?: string | number | null): Random => {
  if (seed === undefined || seed === null || seed === '') {
    return Math.random
  }

  let h = 2166136261

  for (const char of String(seed)) {
    h = Math.imul(h ^ char.charCodeAt(0), 16777619)
  }

  // mulberry32
  return () => {
    h = (h + 0x6d2b79f5) | 0

    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const shuffle = <T>(list: T[], random: Random): T[] => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))

    const current = list[i]!
    list[i] = list[j]!
    list[j] = current
  }

  return list
}

export const createCellSplitReveal = (
  pixelArray: PixelArray,
  durationMs: number,
  startTime: number,
  seed?: string | number | null,
): CellSplitReveal => {
  const rows = pixelArray.length
  const columns = pixelArray[0]?.length ?? 0

  const random = createRandom(seed)

  if (rows === 0 || columns === 0) {
    throw new Error('CellSplitReveal requires a non-empty pixel array.')
  }

  let rootSize = 1

  while (rootSize < Math.max(rows, columns)) {
    rootSize *= 2
  }

  const createCell = (x: number, y: number, size: number): Cell => {
    const w = Math.min(size, columns - x)
    const h = Math.min(size, rows - y)

    const counts = new Map<number, number>()
    let empty = 0

    for (let row = y; row < y + h; row++) {
      const pixelRow = pixelArray[row]

      if (!pixelRow) continue

      for (let col = x; col < x + w; col++) {
        const val = pixelRow[col]

        if (val === undefined || val === 0) {
          empty++
        } else {
          counts.set(val, (counts.get(val) ?? 0) + 1)
        }
      }
    }

    let val = 0
    let best = 0

    if (empty <= w * h * EMPTY_LIMIT) {
      counts.forEach((count, color) => {
        if (count > best) {
          best = count
          val = color
        }
      })
    }

    return { x, y, w, h, size, val }
  }

  const getChildren = ({ x, y, size }: Cell): Cell[] => {
    const half = size / 2

    const positions: [number, number][] = [
      [x, y],
      [x + half, y],
      [x, y + half],
      [x + half, y + half],
    ]

    return positions
      .filter(([cx, cy]) => cx < columns && cy < rows)
      .map(([cx, cy]) => createCell(cx, cy, half))
  }

  // Alle Teilungen samt Zeitpunkt vorab berechnen
  const root = createCell(0, 0, rootSize)
  const levels = Math.log2(rootSize)

  const weights = Array.from(
    { length: levels },
    (_, i) => LEVEL_GROWTH ** i,
  )

  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)

  const splits: Split[] = []
  let level: Cell[] = [root]
  let levelStart = 0

  weights.forEach((weight) => {
    const levelDuration = (durationMs * weight) / totalWeight
    const next: Cell[] = []

    shuffle(level, random).forEach((parent, i) => {
      const children = getChildren(parent)

      next.push(...children)

      splits.push({
        at: levelStart + (levelDuration * (i + 1)) / level.length,
        parent,
        children,
      })
    })

    levelStart += levelDuration
    level = next
  })

  const cells = new Map<Cell, number>([[root, 0]])

  let index = 0
  let elapsed = 0
  let lastTime = startTime
  let paused = false

  const tick = (now: number): void => {
    if (!paused) {
      elapsed += Math.max(0, now - lastTime)
    }

    lastTime = now
  }

  return {
    setPaused(value: boolean, now: number): void {
      tick(now)
      paused = value
    },

    // Liefert die sichtbaren Zellen und ob seit dem letzten Aufruf geteilt wurde
    advance(now: number): CellSplitResult {
      tick(now)

      let changed = false

      // Toleranz, damit die letzte Teilung nicht an Rundungsfehlern hängt
      while (index < splits.length) {
        const split = splits[index]

        if (!split || split.at > elapsed + 0.001) {
          break
        }

        index++

        cells.delete(split.parent)

        split.children.forEach((child) => {
          cells.set(child, split.at)
        })

        changed = true
      }

      return {
        changed,
        cells: Array.from(cells, ([cell, at]) => ({
          ...cell,
          ageMs: elapsed - at,
        })),
      }
    },

    get progress(): number {
      return Math.min(1, elapsed / durationMs)
    },
  }
}

// Zeitpunkte (Anteil der Gesamtdauer), an denen sich die gespiegelten Viertel auflösen
const UNFOLD_AT = [0.45, 0.6, 0.75]

/**
 * Cell Split als Kaleidoskop: Zuerst wird das inhaltsreichste Viertel in alle
 * vier Ecken gespiegelt. Nacheinander zeigen die anderen Viertel ihr echtes Bild.
 */
export const createKaleidoReveal = (
  pixelArray: PixelArray,
  durationMs: number,
  startTime: number,
  seed?: string | number | null,
): CellSplitReveal => {
  const rows = pixelArray.length
  const columns = pixelArray[0]?.length ?? 0
  const halfRows = Math.ceil(rows / 2)
  const halfColumns = Math.ceil(columns / 2)

  // Viertel: 0 oben links, 1 oben rechts, 2 unten links, 3 unten rechts
  const quadrantOf = (x: number, y: number) =>
    (y >= halfRows ? 2 : 0) + (x >= halfColumns ? 1 : 0)

  const filled = [0, 0, 0, 0]

  pixelArray.forEach((row, y) => {
    row.forEach((val, x) => {
      if (val !== 0) {
        const quadrant = quadrantOf(x, y)
        filled[quadrant] = (filled[quadrant] ?? 0) + 1
      }
    })
  })

  const source = filled.indexOf(Math.max(...filled))
  const sourceBottom = source >= 2
  const sourceRight = source % 2 === 1

  // Das inhaltsreichste der übrigen Viertel löst sich zuletzt auf
  const order = [0, 1, 2, 3]
    .filter((quadrant) => quadrant !== source)
    .sort((a, b) => (filled[a] ?? 0) - (filled[b] ?? 0))

  const reveal = createCellSplitReveal(pixelArray, durationMs, startTime, seed)
  let unfoldedCount = 0

  return {
    setPaused(value: boolean, now: number): void {
      reveal.setPaused(value, now)
    },

    advance(now: number): CellSplitResult {
      const result = reveal.advance(now)
      const progress = reveal.progress

      const count = UNFOLD_AT.filter((at) => progress >= at).length
      const unfoldedNow = count !== unfoldedCount
      unfoldedCount = count

      const folded = order.slice(count)
      const cells: VisibleCell[] = []

      result.cells.forEach((cell) => {
        // Ganz am Anfang ist eine Zelle noch größer als ein Viertel
        if (cell.w > halfColumns || cell.h > halfRows) {
          cells.push(cell)
          return
        }

        const quadrant = quadrantOf(cell.x, cell.y)

        // Noch gespiegelte Viertel zeigen ihr eigenes Bild nicht
        if (folded.includes(quadrant)) return

        if (quadrant !== source) {
          // Frisch aufgelöste Zellen poppen neu auf
          const sinceUnfold = (progress - (UNFOLD_AT[order.indexOf(quadrant)] ?? 0)) * durationMs
          cells.push({ ...cell, ageMs: Math.min(cell.ageMs, sinceUnfold) })
          return
        }

        cells.push(cell)

        folded.forEach((target) => {
          const flipX = target % 2 !== source % 2
          const flipY = target >= 2 !== source >= 2

          cells.push({
            ...cell,
            x: flipX ? columns - cell.x - cell.w : cell.x,
            y: flipY ? rows - cell.y - cell.h : cell.y,
          })
        })
      })

      return { changed: result.changed || unfoldedNow, cells }
    },

    get progress(): number {
      return reveal.progress
    },
  }
}