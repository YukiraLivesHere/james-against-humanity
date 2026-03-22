'use client'

import { motion, AnimatePresence } from 'framer-motion'
import type { Player } from '@/lib/supabase'

interface PlayerListProps {
  players: Player[]
  submissions?: string[]   // player ids that have submitted
  czarId?: string
  showScore?: boolean
  compact?: boolean
}

export default function PlayerList({
  players,
  submissions = [],
  czarId,
  showScore = false,
  compact = false,
}: PlayerListProps) {
  if (compact) {
    return (
      <div className="flex flex-wrap gap-2">
        {players.map((player) => (
          <PlayerAvatar
            key={player.id}
            player={player}
            isCzar={player.id === czarId}
            hasSubmitted={submissions.includes(player.id)}
            showScore={showScore}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 w-full">
      <AnimatePresence>
        {players.map((player, i) => (
          <motion.div
            key={player.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ delay: i * 0.05 }}
            className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-3"
          >
            <Avatar player={player} size="md" />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold truncate">{player.name}</span>
                {player.id === czarId && (
                  <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full font-bold shrink-0">
                    Czar 👑
                  </span>
                )}
              </div>
              {showScore && (
                <span className="text-white/40 text-xs">{player.score} pts</span>
              )}
            </div>

            {/* Status indicator */}
            {!showScore && (
              <div
                className={`
                  w-3 h-3 rounded-full flex-shrink-0
                  ${submissions.includes(player.id)
                    ? 'bg-green-500'
                    : player.id === czarId
                    ? 'bg-yellow-500'
                    : 'bg-white/20'
                  }
                `}
              />
            )}

            {showScore && (
              <ScoreBar score={player.score} />
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function PlayerAvatar({
  player,
  isCzar,
  hasSubmitted,
  showScore,
}: {
  player: Player
  isCzar: boolean
  hasSubmitted: boolean
  showScore: boolean
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative">
        <Avatar player={player} size="sm" />
        {isCzar && (
          <span className="absolute -top-2 -right-1 text-[10px]">👑</span>
        )}
        {hasSubmitted && !isCzar && (
          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border border-[#0d0d0d]" />
        )}
      </div>
      {showScore && (
        <span className="text-white/50 text-[10px] tabular-nums">{player.score}pt</span>
      )}
    </div>
  )
}

export function Avatar({
  player,
  size = 'md',
}: {
  player: Player
  size?: 'sm' | 'md' | 'lg'
}) {
  const initials = player.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
  }

  return (
    <div
      className={`rounded-full flex items-center justify-center font-black flex-shrink-0 ${sizes[size]}`}
      style={{ backgroundColor: player.color, color: '#fff' }}
    >
      {initials}
    </div>
  )
}

function ScoreBar({ score }: { score: number }) {
  return (
    <div className="flex gap-0.5 items-center">
      {Array.from({ length: 10 }).map((_, i) => (
        <motion.div
          key={i}
          initial={false}
          animate={{
            backgroundColor: i < score ? '#fff' : 'rgba(255,255,255,0.15)',
          }}
          className="w-2 h-2 rounded-full"
        />
      ))}
    </div>
  )
}
