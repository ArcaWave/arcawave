import React, { useRef } from 'react'
import { motion, useTransform } from 'framer-motion'
import useScrollProgress from '../../hooks/useScrollProgress'
import { copyEmail } from '../../lib/copyEmail'

/**
 * Vision — back to nothing. Two sentences, one after the other, then the
 * smallest possible sign-off.
 */
const ABOUT = {
  title: 'AI for how children learn, play, and grow.',
  body:
    'Arcawave builds AI products and experiences designed around children. From creative learning with MongleKids, to interactive exhibitions, to classroom intelligence with Gamani, we use AI to support how children learn, play, stay safe, and grow.',
  keywords: ['Creativity', 'Play', 'Behavior', 'Safety', 'Development'],
}

// TODO: confirm the list — these came from the previous site's partner cards
const PARTNERS = [
  { name: 'Seoul National University', src: '/assets/images/partners/snu.svg', h: 96 },
  { name: 'KAIST', src: '/assets/images/partners/kaist.webp', h: 90 },
  { name: 'UC Berkeley', src: '/assets/images/partners/berkeley.webp', h: 96 },
  { name: 'Purdue University', src: '/assets/images/partners/purdue.webp', h: 84 },
]

/** small entrance: rise + fade, once, as soon as a bit of it is on screen */
const Reveal = ({ children, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.15 }}
    transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
)

const Vision = () => {
  const ref = useRef(null)
  const p = useScrollProgress(ref)

  // About pins for about 1.3 screens of scroll and fades only in the last stretch
  const aboutRef = useRef(null)
  const ap = useScrollProgress(aboutRef)
  const aboutOpacity = useTransform(ap, [0, 0.82, 1], [1, 1, 0])
  const aboutY = useTransform(ap, [0, 0.82, 1], [0, 0, -20])

  // each sentence holds for about 1.2 screens of scroll; the cross-fade between them is short
  const oneOpacity = useTransform(p, [0, 0.38, 0.45], [1, 1, 0])
  const oneY = useTransform(p, [0, 0.38, 0.45], [0, 0, -24])
  const twoOpacity = useTransform(p, [0.47, 0.54], [0, 1])
  const twoY = useTransform(p, [0.47, 0.54], [16, 0])
  const signOpacity = useTransform(p, [0.7, 0.8], [0, 1])

  return (
    <>
      {/* About: who we are (left) · who we work with (right) · scroll on (bottom) */}
      <section id="about" ref={aboutRef} className="relative" style={{ height: '230vh' }}>
        <motion.div
          className="sticky top-0 pin flex flex-col justify-center px-6 md:px-8 pt-12 md:pt-0 overflow-hidden"
          style={{ opacity: aboutOpacity, y: aboutY }}
        >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-9 md:gap-16 items-start max-w-[1240px] w-full mx-auto">
          {/* left — about */}
          <div>
            <Reveal>
              <p className="mono-caps" style={{ color: 'var(--ink-3)' }}>
                About
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className="display mt-4 md:mt-6" style={{ fontSize: 'clamp(28px, 3.6vw, 52px)', maxWidth: '18ch' }}>
                {ABOUT.title}
              </h2>
            </Reveal>
            <Reveal delay={0.16}>
              <p
                className="mt-4 md:mt-6 text-[15px] md:text-[17px] leading-relaxed"
                style={{ color: 'var(--ink-2)', maxWidth: '46ch' }}
              >
                {ABOUT.body}
              </p>
            </Reveal>
            <Reveal delay={0.24}>
              <ul className="mt-6 md:mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-medium">
                {ABOUT.keywords.map((w) => (
                  <li key={w} className="flex items-center gap-2">
                    <span aria-hidden className="block rounded-full" style={{ width: 5, height: 5, background: 'var(--accent)' }} />
                    {w}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* right — partners */}
          <div className="md:pl-8">
            <Reveal delay={0.1}>
              <p className="mono-caps" style={{ color: 'var(--ink-3)' }}>
                Partners &amp; collaborators
              </p>
            </Reveal>
            <div className="mt-5 md:mt-10 flex flex-wrap items-center gap-x-5 gap-y-6 md:gap-y-8 md:gap-x-10">
              {PARTNERS.map((pt, i) => (
                <motion.div
                  key={pt.name}
                  initial={{ opacity: 0, y: 28, scale: 0.9, filter: 'blur(8px)' }}
                  whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.8, delay: 0.25 + i * 0.14, ease: [0.22, 1, 0.36, 1] }}
                >
                  <img
                    src={pt.src}
                    alt={pt.name}
                    title={pt.name}
                    className="partner-logo"
                    style={{ height: pt.h || 96 }}
                    draggable={false}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* bottom — keep going */}
        <motion.div
          className="about-cue absolute inset-x-0 bottom-[6%] flex justify-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.8, delay: 0.9 }}
        >
          <span className="mono flex items-center gap-2" style={{ color: 'var(--ink-3)' }}>
            scroll
            <motion.span
              aria-hidden
              className="inline-block"
              animate={{ y: [0, 4, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              ↓
            </motion.span>
          </span>
        </motion.div>
        </motion.div>
      </section>

      <section id="vision" ref={ref} className="relative" style={{ height: '420vh' }}>
        <div className="sticky top-0 pin overflow-hidden">
          <motion.div
            className="absolute inset-0 flex items-center justify-center text-center px-6"
            style={{ opacity: oneOpacity, y: oneY }}
          >
            <p className="display" style={{ fontSize: 'clamp(30px, 4.6vw, 72px)', maxWidth: '16ch' }}>
              The next interface
              <br />
              is the world around us.
            </p>
          </motion.div>

          <motion.div
            className="absolute inset-0 flex items-center justify-center text-center px-6"
            style={{ opacity: twoOpacity, y: twoY }}
          >
            <p className="display" style={{ fontSize: 'clamp(26px, 3.6vw, 56px)', maxWidth: '22ch', textWrap: 'balance' }}>
              Building the intelligence layer
              <br className="hidden md:inline" />{' '}
              between people and the physical world.
            </p>
          </motion.div>

          <motion.div
            className="absolute inset-x-0 bottom-[10%] flex flex-col items-center gap-4"
            style={{ opacity: signOpacity }}
          >
            <img
              src="/assets/logos/arcawave-lockup-black.png"
              alt="Arcawave"
              width={312}
              height={209}
              className="h-[54px] md:h-[64px] w-auto mb-1"
              draggable={false}
            />
            <div className="flex items-center gap-7 text-[13px] font-medium">
              <a href="#" onClick={copyEmail} title="Copy our email" className="hover:opacity-60 transition-opacity">
                Work with us →
              </a>
              <a
                href="https://www.linkedin.com/company/arcawave/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-60 transition-opacity"
              >
                LinkedIn ↗
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <footer className="px-6 md:px-8 py-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3">
        <span className="mono" style={{ color: 'var(--ink-3)' }}>
          © 2026 Arcawave Inc.
        </span>
        <div className="flex items-center gap-6 mono" style={{ color: 'var(--ink-3)' }}>
          <a href="#" onClick={copyEmail} title="Copy our email" className="hover:text-ink transition-colors">
            help@arcawave.xyz
          </a>
          <a
            href="https://www.linkedin.com/company/arcawave/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-ink transition-colors"
          >
            LinkedIn
          </a>
        </div>
      </footer>
    </>
  )
}

export default Vision
