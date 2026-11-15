import React, { useEffect, useRef, useState } from 'react'
import { motion, useTransform } from 'framer-motion'
import useScrollProgress from '../../hooks/useScrollProgress'
import Track, { BONES, KP_MIN } from './Track'

/**
 * Core — See. Understand. Respond.
 *
 * The hero showed what the camera sees. This is what the system sees.
 * The page flips to black and the photograph is gone: the room is a point
 * cloud, the children are skeletons, and the scroll performs the process.
 *
 *   See        — a scan line sweeps the room into points.
 *   Understand — the room sinks back; skeletons condense, trails grow out of
 *                each child's motion (the vertical reference: joints + lines
 *                growing on black).
 *   Respond    — rings spread from every child, the cloud around them lights.
 *   Then only the three words remain.
 *
 * Everything is drawn on one canvas from the same track.json the hero uses.
 */

const SCENE = '04-kids-cafe'
const COLS = 168 // point grid resolution across the scene
const ACCENT = [55, 76, 193]

const SPLIT = 0.72 // share of the section used by the animation; the remainder holds the final screen
const SEE = [0.02, 0.3]
const UNDERSTAND = [0.3, 0.57]
const RESPOND = [0.57, 0.82]

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (t) => (t = clamp01(t), t * t * (3 - 2 * t))
const ramp = (p, a, b) => smooth((p - a) / (b - a))
const lerp = (a, b, t) => a + (b - a) * t

// how a child's trail leaves them, by behaviour (unit-ish vectors in scene space)
const TRAIL_DIR = {
  running: [-1, 0.05],
  jumping: [0, 0.9],
  climbing: [0.1, 1],
  sliding: [-0.7, -0.7],
  swinging: [0.9, 0.2],
  sitting: [-0.25, 0.1],
  standing: [-0.3, 0.1],
  reaching: [-0.3, 0.3],
}

const Core = () => {
  const ref = useRef(null)
  const canvasRef = useRef(null)
  const raw = useScrollProgress(ref)
  // the choreography plays over the first SPLIT of the section; the rest is a hold
  // on the two-track screen so it does not flick past
  const p = useTransform(raw, (v) => Math.min(1, v / SPLIT))

  // the hold (after SPLIT) plays two beats: Aggression first, then Early Detection
  const hold = useTransform(raw, (v) => Math.max(0, Math.min(1, (v - SPLIT) / (1 - SPLIT))))
  const beatAggression = useTransform(hold, [0.04, 0.46], [0, 1])
  const beatEarly = useTransform(hold, [0.54, 0.96], [0, 1])
  // desktop: both tracks side by side, the idle one dimmed.
  // phones: there is only room for one, so they swap (one fades out, then the other fades in).
  const phone = useRef(typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const on = () => {
      phone.current = mq.matches
      hold.set(hold.get() + 1e-6) // nudge so the two opacities recompute
    }
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [hold])
  const aggressionDim = useTransform(hold, (h) =>
    phone.current ? 1 - clamp01((h - 0.46) / 0.05) : lerp(1, 0.35, clamp01((h - 0.46) / 0.1)),
  )
  const earlyDim = useTransform(hold, (h) =>
    phone.current ? clamp01((h - 0.51) / 0.05) : lerp(0.35, 1, clamp01((h - 0.46) / 0.1)),
  )

  // words + final block (DOM, on top of the canvas)
  const finalOpacity = useTransform(p, [0.85, 0.91], [0, 1])
  const finalY = useTransform(p, [0.85, 0.91], [10, 0])
  const creditOpacity = useTransform(p, [0.92, 0.98], [0, 1])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let raf = 0
    let alive = true
    let scene = null // { W, H, points, people }

    const loadImage = (src) =>
      new Promise((res, rej) => {
        const im = new Image()
        im.onload = () => res(im)
        im.onerror = rej
        im.src = src
      })

    // ---- build the point cloud from the fragment + the people cutout ----
    ;(async () => {
      const base = `/assets/scenes/${SCENE}`
      const [track, chunk, people] = await Promise.all([
        fetch(`${base}/track.json`).then((r) => r.json()),
        loadImage(`${base}/chunk.webp`),
        loadImage(`${base}/people.webp`),
      ])
      if (!alive) return
      const W = track.width
      const H = track.height
      const rows = Math.round((COLS * H) / W)
      const off = document.createElement('canvas')
      off.width = COLS
      off.height = rows
      const octx = off.getContext('2d', { willReadFrequently: true })
      octx.drawImage(chunk, 0, 0, COLS, rows)
      const c = octx.getImageData(0, 0, COLS, rows).data
      octx.clearRect(0, 0, COLS, rows)
      octx.drawImage(people, 0, 0, COLS, rows)
      const pp = octx.getImageData(0, 0, COLS, rows).data

      const persons = track.people.map((q) => ({
        ...q,
        cx: (q.box[0] + q.box[2]) / 2,
        cy: (q.box[1] + q.box[3]) / 2,
        h: q.box[3] - q.box[1],
        dir: TRAIL_DIR[q.label] || TRAIL_DIR.standing,
        seed: Math.random() * 1000,
      }))

      const points = []
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < COLS; i++) {
          const k = (j * COLS + i) * 4
          const a = c[k + 3] / 255
          if (a < 0.35) continue
          const lum = (0.2126 * c[k] + 0.7152 * c[k + 1] + 0.0722 * c[k + 2]) / 255
          const x = (i + 0.5) / COLS
          const y = (j + 0.5) / rows
          const person = pp[k + 3] > 120
          // distance to the nearest child, in units of that child's height
          let near = 9
          for (const q of persons) {
            const d = Math.hypot((x - q.cx) * (W / H), y - q.cy) / Math.max(0.12, q.h)
            if (d < near) near = d
          }
          points.push({ x, y, lum, person, near, r: Math.random() })
        }
      }
      scene = { W, H, points, people: persons }
    })()

    // ---- draw ----
    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const cw = canvas.clientWidth
      const ch = canvas.clientHeight
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr
        canvas.height = ch * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, cw, ch)
      if (!scene) return

      const t = now / 1000
      const pr = p.get()
      const { W, H, points, people } = scene

      // scene box: contained under the word, centred
      const maxW = cw * 0.86
      const maxH = ch * 0.62
      const sw = Math.min(maxW, maxH * (W / H))
      const sh = sw * (H / W)
      const sx = (cw - sw) / 2
      // phones: the scene is short, so it sits right under the word instead of mid-box
      const sy = cw < 768 ? ch * 0.4 : ch * 0.3 + (maxH - sh) / 2
      const X = (u) => sx + u * sw
      const Y = (v) => sy + v * sh

      // phase envelopes
      const reveal = ramp(pr, SEE[0], SEE[0] + 0.2) // scan sweep
      const inSee = pr < UNDERSTAND[0]
      const cloud = pr < 0.82 ? lerp(1, 0.22, ramp(pr, UNDERSTAND[0], UNDERSTAND[0] + 0.06)) : lerp(0.22, 0, ramp(pr, 0.82, 0.86))
      const skel = pr < 0.82 ? ramp(pr, UNDERSTAND[0] + 0.01, UNDERSTAND[0] + 0.07) : 1 - ramp(pr, 0.82, 0.86)
      const trail = ramp(pr, UNDERSTAND[0] + 0.05, UNDERSTAND[1] - 0.02)
      const respond = pr < 0.82 ? ramp(pr, RESPOND[0], RESPOND[0] + 0.06) : 1 - ramp(pr, 0.82, 0.86)
      const gone = ramp(pr, 0.82, 0.86)
      if (gone >= 1) return

      // ---- point cloud ----
      const cell = sw / COLS
      for (const q of points) {
        if (inSee && q.x > reveal) continue
        let a = q.lum * 0.55 * cloud
        if (q.person) a = Math.max(a, 0.5 * cloud + 0.35 * skel)
        // Understand: non-person points settle, person points hum
        let jx = 0
        let jy = 0
        if (q.person && skel > 0 && respond < 1) {
          jx = Math.sin(t * 3 + q.r * 40) * 0.6 * skel
          jy = Math.cos(t * 2.6 + q.r * 30) * 0.6 * skel
        }
        // Respond: the room near each child turns accent, pulsing outward
        let rr = 255
        let gg = 255
        let bb = 255
        if (respond > 0 && !q.person) {
          const wave = 0.5 + 0.5 * Math.sin(t * 2.2 - q.near * 3.2)
          const k = clamp01(1 - q.near / 2.6) * respond * (0.55 + 0.45 * wave)
          rr = lerp(255, ACCENT[0], k)
          gg = lerp(255, ACCENT[1], k)
          bb = lerp(255, ACCENT[2], k)
          a = Math.max(a, k * 0.5)
        }
        if (a < 0.02) continue
        const size = q.person ? Math.max(1.4, cell * 0.5) : Math.max(1, cell * 0.38)
        ctx.fillStyle = `rgba(${rr | 0},${gg | 0},${bb | 0},${a.toFixed(3)})`
        ctx.fillRect(X(q.x) + jx - size / 2, Y(q.y) + jy - size / 2, size, size)
      }

      // ---- See: scan line ----
      if (inSee && reveal > 0 && reveal < 1) {
        const lx = X(reveal)
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.fillRect(lx, sy - 12, 1, sh + 24)
        ctx.font = '10px IBM Plex Mono, ui-monospace, monospace'
        ctx.fillStyle = 'rgba(255,255,255,0.55)'
        ctx.fillText(`scanning  ${Math.round(reveal * 100)}%`, lx + 8, sy - 14)
      }

      // ---- Respond: rings from every child ----
      if (respond > 0) {
        ctx.lineWidth = 1
        for (const q of people) {
          const cx = X(q.cx)
          const cy = Y(q.cy)
          const maxR = q.h * sh * 1.05
          for (let j = 0; j < 3; j++) {
            const ph = (t * 0.45 + j / 3 + q.seed) % 1
            const r = ph * maxR
            const a = (1 - ph) * 0.55 * respond
            ctx.strokeStyle = `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${a.toFixed(3)})`
            ctx.beginPath()
            ctx.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2)
            ctx.stroke()
          }
        }
      }

      // ---- Understand: trails + skeletons + boxes ----
      if (skel > 0) {
        for (const q of people) {
          const kp = q.kp
          const [dx, dy] = q.dir
          const N = 9
          const step = q.h * 0.075 // per ghost, in scene units
          // ghosts, far to near
          for (let g = N; g >= 1; g--) {
            const f = g / N
            if (f > trail) continue
            const amp = q.h * 0.06 * Math.sin(g * 0.75 + q.seed)
            const ox = dx * step * g + -dy * amp
            const oy = dy * step * g * (W / H) + dx * amp
            const a = (1 - f) * 0.48 * skel
            drawSkeleton(ctx, kp, W, H, (u) => X(u + ox), (v) => Y(v + oy), a, false)
          }
          // the child now
          drawSkeleton(ctx, kp, W, H, X, Y, skel, true)

          // box + chip
          const x0 = X(q.box[0])
          const y0 = Y(q.box[1])
          const bw = (q.box[2] - q.box[0]) * sw
          const bh = (q.box[3] - q.box[1]) * sh
          ctx.setLineDash([4, 3])
          ctx.strokeStyle = `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${(0.85 * skel).toFixed(3)})`
          ctx.lineWidth = 1
          ctx.strokeRect(x0 + 0.5, y0 + 0.5, bw, bh)
          ctx.setLineDash([])
          const label = respond > 0.5 ? RESPONSES[(q.id - 1) % RESPONSES.length] : q.label
          ctx.font = '9.5px IBM Plex Mono, ui-monospace, monospace'
          const tw = ctx.measureText(label).width + 12
          ctx.globalAlpha = skel
          ctx.fillStyle = `rgb(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]})`
          const lx = Math.min(x0, sx + sw - tw)
          ctx.fillRect(lx, y0 - 19, tw, 15)
          ctx.fillStyle = '#fff'
          ctx.fillText(label, lx + 6, y0 - 8)
          ctx.globalAlpha = 1
        }
      }
    }
    raf = requestAnimationFrame(draw)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
    }
  }, [p])

  return (
    <section id="core" ref={ref} className="relative" style={{ height: '600vh', background: '#0B0B0C' }}>
      <div className="sticky top-0 pin overflow-hidden" style={{ background: '#0B0B0C' }}>
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-hidden />

        <Word p={p} range={SEE}>See.</Word>
        <Word p={p} range={UNDERSTAND}>Understand.</Word>
        <Word p={p} range={RESPOND}>Respond.</Word>

        {/* what it becomes: two tracks on the same intelligence */}
        <motion.div
          className="absolute inset-0 flex flex-col justify-center px-6 md:px-8 pt-14 md:pt-0"
          style={{ opacity: finalOpacity, y: finalY }}
        >
          <div className="max-w-[1240px] w-full mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7 md:gap-16">
              {TRACKS.map((t) => (
                <motion.div
                  key={t.title}
                  className="col-start-1 row-start-1 md:col-auto md:row-auto"
                  style={{ opacity: t.mode === 'aggression' ? aggressionDim : earlyDim }}
                >
                  <TrackVisual mode={t.mode} scene={t.scene} pick={t.pick} beat={t.mode === 'aggression' ? beatAggression : beatEarly} />
                  <h3 className="display text-white mt-4 md:mt-8" style={{ fontSize: 'clamp(26px, 4.6vw, 64px)' }}>
                    {t.title}
                  </h3>
                  <p className="mt-3 md:mt-5 text-[13px] md:text-[17px] leading-relaxed max-w-[38ch]" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {t.body}
                  </p>
                  <div className="mt-4 md:mt-6 hidden md:flex flex-wrap gap-2">
                    {t.tags.map((g) => (
                      <span key={g} className="mono" style={{ border: '1px solid rgba(255,255,255,0.22)', color: 'rgba(255,255,255,0.8)', padding: '5px 8px' }}>
                        {g}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// TODO: draft copy — replace with the company's own words
// The two axes Gamani works on (team decision, Nov 2026). The device stays non-identifying:
// children are numbered per day, records are pose replays, and nothing here is a diagnosis.
const TRACKS = [
  {
    title: 'Aggression',
    mode: 'aggression',
    scene: '02-classroom-play',
    pick: [1, 2], // the two children closest together in this scene
    body: 'Fights, rough contact, a child getting hurt. The space flags the moment and keeps a pose-only replay, so teachers have a clear record of what happened.',
    tags: ['rough-contact alerts', 'pose replay', 'incident records'],
  },
  {
    title: 'Early Detection',
    mode: 'early',
    scene: '01-classroom-desk',
    pick: [3], // the child whose pattern the sample follows
    body: 'Small patterns that repeat for weeks: leaving the seat, repeated movement, staying apart. Observation records that help teachers and specialists act sooner, never a diagnosis.',
    tags: ['weekly patterns', 'personal baseline', 'observation records'],
  },
]

/**
 * TrackVisual — a small live sample of one axis, drawn on a real scene.
 *   aggression: two children close in; when the gap closes, a rough-contact alert fires
 *               and a ±5 s pose replay is kept for teacher review.
 *   early:      days pass with scroll; one numbered child's "away from seat" count climbs
 *               above their own baseline and is noted as a pattern, not a diagnosis.
 */
const TrackVisual = ({ mode, scene, pick = [], beat }) => {
  const [track, setTrack] = useState(null)
  const stageRef = useRef(null)
  const [k, setK] = useState(2)
  const [t, setT] = useState(0) // 0..1 within this axis's beat
  useEffect(() => {
    let alive = true
    fetch(`/assets/scenes/${scene}/track.json`).then((r) => r.json()).then((d) => alive && setTrack(d))
    return () => {
      alive = false
    }
  }, [scene])
  useEffect(() => {
    const el = stageRef.current
    if (!el || !track) return
    const measure = () => setK(track.width / Math.max(1, el.clientWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [track])
  useEffect(() => {
    if (!beat) return
    setT(beat.get())
    return beat.on('change', (v) => setT(v))
  }, [beat])

  const base = `/assets/scenes/${scene}`
  const isAgg = mode === 'aggression'
  const ALERT_AT = 0.55
  const alert = t >= ALERT_AT
  const logged = t >= 0.82
  const RED = '#FF4D4D'

  // aggression: gap between the two picked children shrinks with scroll
  const gap = (1.8 * (1 - Math.min(1, t / ALERT_AT)) + 0.1).toFixed(1)
  // early detection: day counter and the picked child's "away from seat" rate vs. baseline
  const day = Math.max(1, Math.round(1 + 27 * Math.min(1, t / 0.75)))
  const rate = Math.round(2 + 6 * Math.min(1, Math.max(0, (t - 0.15) / 0.6)))

  const accent = alert ? (isAgg ? RED : 'var(--accent)') : 'var(--accent)'
  const value = isAgg ? gap : String(rate)
  const unit = isAgg ? 'm' : '× / hr'
  // the brand blue is too dark on near-black, so readouts use lifted tones of the same hues
  const LIFT = isAgg ? '#FF6B6B' : '#9AA8FF'
  const readoutLabel = isAgg ? (alert ? 'rough contact' : 'gap between two') : 'away from seat'
  const readoutSub = !isAgg && alert ? 'baseline 2×' : null

  return (
    <div className="relative">
      <div className="mono mb-2 pl-[3%] hidden md:block" style={{ color: 'rgba(255,255,255,0.55)' }}>
          {isAgg ? (
            'aggression · live'
          ) : (
            <>
              <span className="hidden md:inline">early detection · day {day} of 28</span>
              <span className="md:hidden">day {day} / 28</span>
            </>
          )}
        </div>
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden"
        style={{
          aspectRatio: 'var(--sv-ratio, 16 / 9)',
          WebkitMaskImage: 'url(/assets/masks/torn-2.png)',
          maskImage: 'url(/assets/masks/torn-2.png)',
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
        }}
      >
        <img src={`${base}/chunk.webp`} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: 'grayscale(1) brightness(0.5) contrast(1.1)' }} draggable={false} />
        <img src={`${base}/people.webp`} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: 'grayscale(0.7) brightness(0.85)' }} draggable={false} />
        {track && (
          <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox={`0 0 ${track.width} ${track.height}`}>
            {(() => {
              const W = track.width
              const H = track.height
              const P = track.people
              const box = (q) => [q.box[0] * W, q.box[1] * H, q.box[2] * W, q.box[3] * H]
              const chip = (x0, y, text, fill, cls) => {
                const cw = (text.length * 6.1 + 14) * k
                const x = Math.max(W * 0.1, Math.min(x0, W * 0.88 - cw))
                return (
                <g>
                  <rect x={x} y={y - 19 * k} width={(text.length * 6.1 + 14) * k} height={15 * k} fill={fill} className={cls} />
                  <text x={x + 6 * k} y={y - 19 * k + 15 * k * 0.72} fontFamily="var(--font-mono)" fontSize={9.5 * k} letterSpacing="0.05em" fill="#fff">
                    {text}
                  </text>
                </g>
                )
              }
              const others = P.filter((_, i) => !pick.includes(i))
              const picked = pick.map((i) => P[i]).filter(Boolean)

              if (isAgg && picked.length === 2) {
                const [a, b] = picked.map(box)
                const ca = [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2]
                const cb = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]
                const mid = [(ca[0] + cb[0]) / 2, (ca[1] + cb[1]) / 2]
                const ux = Math.min(a[0], b[0])
                const uy = Math.min(a[1], b[1])
                return (
                  <>
                    {others.map((q) => (
                      <Track key={q.id} p={q} W={W} H={H} k={k} animate={false} showChip={false} />
                    ))}
                    {picked.map((q) => (
                      <Track key={q.id} p={q} W={W} H={H} k={k} animate={false} showChip={false} />
                    ))}
                    {/* the link between the two: dashed while closing in, solid red on contact */}
                    <line
                      x1={ca[0]} y1={ca[1]} x2={cb[0]} y2={cb[1]}
                      stroke={alert ? RED : 'rgba(255,255,255,0.75)'}
                      strokeWidth={alert ? 2 : 1}
                      strokeDasharray={alert ? undefined : `${4 * k} ${3 * k}`}
                      vectorEffect="non-scaling-stroke"
                    />
                    {alert &&
                      [0, 1, 2].map((r) => (
                        <circle
                          key={r}
                          cx={mid[0]} cy={mid[1]} r={(a[2] - a[0]) * 0.55}
                          fill="none" stroke={RED} strokeWidth="1.5" vectorEffect="non-scaling-stroke"
                          className="sv-ring"
                          style={{ animationDelay: `${r * 0.7}s`, transformOrigin: `${mid[0]}px ${mid[1]}px` }}
                        />
                      ))}
                    {/* one box around the pair once it is an incident */}
                    {alert && (
                      <rect
                        x={ux - 6 * k} y={uy - 6 * k}
                        width={Math.max(a[2], b[2]) - ux + 12 * k} height={Math.max(a[3], b[3]) - uy + 12 * k}
                        fill="none" stroke={RED} strokeWidth="1.5" vectorEffect="non-scaling-stroke"
                      />
                    )}
                    {chip(ux - 6 * k, uy - 6 * k, alert ? 'alert · rough contact' : 'two children · closing in', alert ? RED : 'var(--accent)', alert ? 'sv-pulse' : '')}
                  </>
                )
              }

              // early detection
              const q = picked[0]
              const qb = q ? box(q) : null
              return (
                <>
                  {others.map((o) => (
                    <Track key={o.id} p={o} W={W} H={H} k={k} animate={false} showChip={false} />
                  ))}
                  {q && <Track p={q} W={W} H={H} k={k} animate={false} showChip={false} />}
                  {qb && chip(qb[0], qb[1], alert ? 'No. 4 · pattern' : `No. 4 · day ${day}`, 'var(--accent)', alert ? 'sv-pulse' : '')}
                  {/* the seat zone this child keeps leaving */}
                  {qb && (
                    <rect
                      x={qb[0] - 10 * k} y={qb[3] - (qb[3] - qb[1]) * 0.45}
                      width={qb[2] - qb[0] + 20 * k} height={(qb[3] - qb[1]) * 0.45 + 8 * k}
                      fill="rgba(55,76,193,0.12)" stroke="var(--accent)" strokeWidth="1"
                      strokeDasharray={`${3 * k} ${3 * k}`} vectorEffect="non-scaling-stroke"
                    />
                  )}
                </>
              )
            })()}
          </svg>
        )}
      </div>

      {/* below the visual: outcome line (left) and, on phones, the big number (right) */}
      <div className="mt-3 flex items-end justify-between gap-4">
        <div
          className="mono pl-[3%] transition-opacity duration-500 text-[10px] md:text-[11px] leading-snug"
          style={{ color: isAgg ? '#FF6B6B' : '#9AA8FF', opacity: logged ? 1 : 0 }}
        >
          {isAgg ? (
            <>
              <span className="hidden md:inline">incident logged · ±5 s pose replay · sent for teacher review</span>
              <span className="md:hidden">incident logged · teacher review</span>
            </>
          ) : (
            <>
              <span className="hidden md:inline">pattern over 4 weeks · shared with teacher · not a diagnosis</span>
              <span className="md:hidden">4-week pattern · no diagnosis</span>
            </>
          )}
        </div>
        <div
          className="shrink-0 text-right md:absolute md:right-[3%] md:bottom-[12%]"
          style={{ color: alert ? LIFT : '#fff', textShadow: '0 2px 18px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)' }}
        >
          <div className="display flex items-baseline justify-end gap-2" style={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
            <span style={{ fontSize: 'clamp(32px, 4.6vw, 68px)', fontWeight: 500 }}>{value}</span>
            <span style={{ fontSize: 'clamp(14px, 1.5vw, 22px)', fontWeight: 500, opacity: 0.8 }}>{unit}</span>
          </div>
          <div className="mono mt-2" style={{ color: alert ? LIFT : 'rgba(255,255,255,0.75)' }}>
            {readoutLabel}
            {readoutSub && <span className="block mt-1">{readoutSub}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}

const RESPONSES = ['light → warm', 'sound → soft', 'wall → follow', 'floor → glow', 'guide → next']

function drawSkeleton(ctx, kp, W, H, X, Y, alpha, joints) {
  const pts = kp.map(([x, y, c]) => [X(x), Y(y), c])
  ctx.lineWidth = 1
  ctx.strokeStyle = `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${(0.9 * alpha).toFixed(3)})`
  ctx.beginPath()
  for (const [a, b] of BONES) {
    if (pts[a][2] > KP_MIN && pts[b][2] > KP_MIN) {
      ctx.moveTo(pts[a][0], pts[a][1])
      ctx.lineTo(pts[b][0], pts[b][1])
    }
  }
  ctx.stroke()
  const s = joints ? 4 : 2.5
  ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`
  for (const [x, y, c] of pts) {
    if (c > KP_MIN) ctx.fillRect(x - s / 2, y - s / 2, s, s)
  }
}

const Word = ({ p, range, children }) => {
  const [a, b] = range
  const opacity = useTransform(p, [a, a + 0.03, b - 0.02, b], [0, 1, 1, 0])
  const y = useTransform(p, [a, b], [8, -8])
  return (
    <motion.div
      style={{ opacity, y }}
      className="core-word absolute inset-x-0 flex justify-center pointer-events-none"
    >
      <span className="display text-white" style={{ fontSize: 'clamp(44px, 7.4vw, 108px)' }}>
        {children}
      </span>
    </motion.div>
  )
}

export default Core
