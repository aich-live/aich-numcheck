// Build a planar survey path from points and circular bends.
// All angles are in radians and lengths share one unit.
export function polar(radius, angle) {
  const x = radius * Math.cos(angle)
  const y = radius * Math.sin(angle)
  return { x, y }
}

export function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export function heading(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x)
}

export function shift(point, delta) {
  const x = point.x + delta.x
  const y = point.y + delta.y
  return { x, y }
}

export function rotate(point, angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const x = c * point.x - s * point.y
  const y = s * point.x + c * point.y
  return { x, y }
}

export function localFrame(a, b) {
  const angle = heading(a, b)
  return {
    origin: a,
    length: distance(a, b),
    toWorld(p) {
      return shift(a, rotate(p, angle))
    },
    toLocal(p) {
      const x = p.x - a.x
      const y = p.y - a.y
      return rotate({ x, y }, -angle)
    },
  }
}

export function closestOnSegment(a, b, p) {
  if (distance(a, b) === 0) return a
  const frame = localFrame(a, b)
  const local = frame.toLocal(p)
  const x = Math.max(0, Math.min(local.x, frame.length))
  return frame.toWorld({ x, y: 0 })
}

export function turn(a, b, c) {
  const delta = heading(b, c) - heading(a, b)
  return Math.atan2(Math.sin(delta), Math.cos(delta))
}

export function bend(a, b, c, radius) {
  const angle = turn(a, b, c)
  const trim = radius * Math.tan(Math.abs(angle) / 2)
  const available = Math.min(distance(a, b), distance(b, c))
  if (!angle || radius <= 0 || trim > available) return null
  const incoming = heading(a, b)
  const start = shift(b, polar(-trim, incoming))
  const normal = incoming + Math.sign(angle) * Math.PI / 2
  const center = shift(start, polar(radius, normal))
  const from = heading(center, start)
  return { center, radius, from, angle }
}

export function onBend(arc, fraction) {
  const angle = arc.from + fraction * arc.angle
  return shift(arc.center, polar(arc.radius, angle))
}

export function sampleBend(arc, tolerance) {
  if (tolerance <= 0) throw new RangeError("Positive tolerance required")
  const ratio = Math.min(1, tolerance / arc.radius)
  const step = 4 * Math.asin(Math.sqrt(ratio / 2))
  const count = Math.ceil(Math.abs(arc.angle) / step)
  const points = []
  for (let i = 0; i <= count; i++) {
    points.push(onBend(arc, i / count))
  }
  return points
}

export function stations(points) {
  const offsets = [0]
  for (let i = 1; i < points.length; i++) {
    const length = distance(points[i - 1], points[i])
    offsets.push(offsets[i - 1] + length)
  }
  return offsets
}

export function crossSection(a, b, halfWidth) {
  const angle = heading(a, b) + Math.PI / 2
  const left = shift(b, polar(halfWidth, angle))
  const right = shift(b, polar(-halfWidth, angle))
  return { left, right }
}

// Model a transition in width along the path.
export function taper(start, end, fraction, exponent) {
  const t = fraction ** exponent
  return start + (end - start) * t
}

export function corridor(points, start, end, exponent) {
  const offsets = stations(points)
  const length = offsets.at(-1)
  if (!length) return []
  return points.slice(1).map((p, i) => {
    const t = offsets[i + 1] / length
    const width = taper(start, end, t, exponent)
    return crossSection(points[i], p, width / 2)
  })
}

// Project the path onto a plane with a constant grade.
export function incline(points, grade) {
  const pitch = Math.atan(grade)
  const scale = 1 / Math.cos(pitch)
  const offsets = stations(points)
  return points.map((point, i) => ({
    ...point,
    z: grade * offsets[i],
    length: offsets[i] * scale,
  }))
}

export function slope(a, b) {
  const rise = b.z - a.z
  const run = distance(a, b)
  const angle = Math.atan2(rise, run)
  const length = Math.hypot(rise, run)
  return { angle, length }
}
export function surfaceArea(sections) {
  let area = 0
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1]
    const b = sections[i]
    area += (a.width + b.width) * slope(a, b).length / 2
  }
  return area
}
