'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { Avatar } from '@/components/game/PlayerList'
import type { Player } from '@/lib/supabase'

interface ConfettiPiece {
  id: number
  x: number
  delay: number
  duration: number
  colour: string
  size: number
  rotation: number
}

const CONFETTI_COLOURS = ['#ffffff', '#ffd700', '#ff6b35', '#4ade80', '#60a5fa', '#f472b6']

function generateConfetti(count = 80): ConfettiPiece[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 1.5,
    duration: 2.5 + Math.random() * 2,
    colour: CONFETTI_COLOURS[Math.floor(Math.random() * CONFETTI_COLOURS.length)],
    size: 6 + Math.random() * 10,
    rotation: Math.random() * 720 - 360,
  }))
}

export default function ResultsPage() {
  const params = useParams()
  const router = useRouter()
  const roomCode = (params.roomCode as string).toUpperCase()

  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [confetti] = useState(() => generateConfetti())
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: room } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', roomCode)
        .single()

      if (!room) { router.push('/'); return }

      const { data: playersData } = await supabase
        .from('players')
        .select('*')
        .eq('room_id', room.id)
        .order('score', { ascending: false })

      setPlayers(playersData ?? [])
      setLoading(false)
      setTimeout(() => setShowConfetti(true), 300)
    }
    load()
  }, [roomCode, router])

  const winner = players[0]
  const rest = players.slice(1)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white/40">Loading results...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex flex-col items-center px-4 py-10 max-w-lg mx-auto overflow-hidden relative">
      {/* Confetti */}
      <AnimatePresence>
        {showConfetti && confetti.map((piece) => (
          <motion.div
            key={piece.id}
            initial={{ y: -20, x: `${piece.x}vw`, opacity: 1, rotate: 0 }}
            animate={{ y: '110vh', opacity: 0, rotate: piece.rotation }}
            transition={{
              duration: piece.duration,
              delay: piece.delay,
              ease: 'linear',
            }}
            className="fixed top-0 pointer-events-none z-50 rounded-sm"
            style={{
              width: piece.size,
              height: piece.size,
              backgroundColor: piece.colour,
              left: 0,
            }}
          />
        ))}
      </AnimatePresence>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h1 className="text-4xl font-black uppercase tracking-tight">Game Over</h1>
        <p className="text-white/40 mt-2">James Against Humanity</p>
      </motion.div>

      {/* Winner spotlight */}
      {winner && (
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.3 }}
          className="flex flex-col items-center gap-4 mb-10 p-8 bg-white/5 border border-white/10 rounded-3xl w-full relative overflow-hidden"
        >
          {/* Background glow */}
          <div
            className="absolute inset-0 opacity-10 blur-3xl"
            style={{ backgroundColor: winner.color }}
          />

          <div className="text-5xl mb-1">🏆</div>
          <Avatar player={winner} size="lg" />
          <div className="text-center z-10">
            <h2 className="text-3xl font-black">{winner.name}</h2>
            <p className="text-white/50 mt-1">{winner.score} points · Champion</p>
          </div>

          {/* Trophy stars */}
          <div className="flex gap-2 z-10">
            {Array.from({ length: Math.min(winner.score, 10) }).map((_, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 + i * 0.07 }}
                className="text-lg"
              >
                ⭐
              </motion.span>
            ))}
          </div>
        </motion.div>
      )}

      {/* Rest of leaderboard */}
      {rest.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="w-full space-y-2 mb-8"
        >
          <p className="text-white/40 text-xs uppercase tracking-widest mb-3">Final Scores</p>
          {rest.map((player, i) => (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 + i * 0.07 }}
              className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-3"
            >
              <span className="text-white/30 font-bold w-5 text-center">{i + 2}</span>
              <Avatar player={player} size="sm" />
              <span className="flex-1 font-semibold truncate">{player.name}</span>
              <div className="flex gap-0.5">
                {Array.from({ length: 10 }).map((_, j) => (
                  <div
                    key={j}
                    className={`w-2 h-2 rounded-full ${j < player.score ? 'bg-white' : 'bg-white/15'}`}
                  />
                ))}
              </div>
              <span className="text-white/40 text-sm tabular-nums ml-2">{player.score}pt</span>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="w-full space-y-3"
      >
        <button
          onClick={() => router.push('/')}
          className="w-full bg-white text-black font-bold py-4 px-8 rounded-2xl text-base uppercase tracking-wider hover:bg-white/90 active:scale-95 transition-all"
        >
          Play Again
        </button>
        <p className="text-white/20 text-xs text-center mt-4">
          Thanks for playing James Against Humanity 🃏
        </p>
      </motion.div>
    </div>
  )
}
