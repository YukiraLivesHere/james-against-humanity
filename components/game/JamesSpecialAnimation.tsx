'use client'

import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

interface JamesSpecialAnimationProps {
  onComplete?: () => void
}

export default function JamesSpecialAnimation({ onComplete }: JamesSpecialAnimationProps) {
  const [particles, setParticles] = useState<Array<{ id: number; x: number; emoji: string }>>([])

  useEffect(() => {
    const emojis = ['🎰', '🍾', '🎲', '👑', '🔥', '💥', '🎯', '🤯', '👀', '🚨']
    const newParticles = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
    }))
    setParticles(newParticles)

    const t = setTimeout(() => onComplete?.(), 3500)
    return () => clearTimeout(t)
  }, [onComplete])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 pointer-events-none"
    >
      {/* Particle burst */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: '100vh', x: `${p.x}vw`, opacity: 1, scale: 0.5 }}
          animate={{ y: '-20vh', opacity: 0, scale: 1.5 }}
          transition={{ duration: 2.5, delay: p.id * 0.05, ease: 'easeOut' }}
          className="absolute text-3xl"
        >
          {p.emoji}
        </motion.div>
      ))}

      {/* Central message */}
      <motion.div
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.2 }}
        className="text-center z-10 james-special-glow rounded-3xl p-8 bg-black border border-yellow-400/50"
      >
        <div className="text-6xl mb-3">🤴</div>
        <h2 className="text-3xl font-black text-yellow-400 uppercase tracking-wider">
          Whatever James Would Do
        </h2>
        <p className="text-white/60 mt-2 text-sm">The legend speaks from beyond.</p>
      </motion.div>
    </motion.div>
  )
}
