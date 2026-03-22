'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import WhiteCard from '@/components/cards/WhiteCard'
import type { Submission } from '@/lib/supabase'
import type { Player } from '@/lib/supabase'

interface AnonymousSubmission {
  id: string
  white_card: string
  is_james_special: boolean
}

interface SubmissionPileProps {
  submissions: AnonymousSubmission[]
  totalPlayers: number
  isCzar: boolean
  phase: 'collecting' | 'judging' | 'complete'
  revealedIds: string[]
  winnerSubmissionId?: string
  onReveal: (id: string) => void
  onPickWinner: (id: string) => void
  players?: Player[]
  fullSubmissions?: Submission[]
}

export default function SubmissionPile({
  submissions,
  totalPlayers,
  isCzar,
  phase,
  revealedIds,
  winnerSubmissionId,
  onReveal,
  onPickWinner,
  players,
  fullSubmissions,
}: SubmissionPileProps) {
  const [focusedId, setFocusedId] = useState<string | null>(null)

  if (phase === 'collecting') {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-white/60 text-sm">
          {submissions.length} / {totalPlayers - 1} submitted
        </p>
        <StackedCards count={submissions.length} />
      </div>
    )
  }

  return (
    <div className="w-full space-y-4">
      {phase === 'judging' && isCzar && (
        <p className="text-white/60 text-sm text-center">
          Tap each card to reveal, then pick your favourite 👑
        </p>
      )}

      <div className="flex flex-wrap gap-4 justify-center">
        <AnimatePresence>
          {submissions.map((sub, i) => {
            const isRevealed = revealedIds.includes(sub.id)
            const isWinner = sub.id === winnerSubmissionId
            const submitterName = getSubmitterName(sub.id, fullSubmissions, players)

            return (
              <motion.div
                key={sub.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="relative"
              >
                {/* Winner ribbon */}
                {isWinner && (
                  <motion.div
                    initial={{ scale: 0, rotate: -15 }}
                    animate={{ scale: 1, rotate: -15 }}
                    className="absolute -top-4 -right-3 bg-yellow-400 text-black text-[11px] font-black px-3 py-1 rounded-full z-20 whitespace-nowrap shadow-lg"
                  >
                    Winner! 🏆
                  </motion.div>
                )}

                {/* Submitter name (shown after judging) */}
                {phase === 'complete' && submitterName && (
                  <div className="text-center text-white/50 text-xs mb-1">{submitterName}</div>
                )}

                <FlipCard
                  text={sub.white_card}
                  isRevealed={isRevealed}
                  isWinner={isWinner}
                  isFocused={focusedId === sub.id}
                  canReveal={isCzar && !isRevealed && phase === 'judging'}
                  canPick={isCzar && isRevealed && !winnerSubmissionId && phase === 'judging'}
                  onReveal={() => {
                    setFocusedId(sub.id)
                    onReveal(sub.id)
                  }}
                  onPick={() => onPickWinner(sub.id)}
                />
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ─── Flip Card ─────────────────────────────────────────────────────────────────

function FlipCard({
  text,
  isRevealed,
  isWinner,
  isFocused,
  canReveal,
  canPick,
  onReveal,
  onPick,
}: {
  text: string
  isRevealed: boolean
  isWinner: boolean
  isFocused: boolean
  canReveal: boolean
  canPick: boolean
  onReveal: () => void
  onPick: () => void
}) {
  return (
    <div className="card-perspective">
      <div className={`card-inner w-[200px] h-[280px] md:w-[240px] md:h-[330px] ${isRevealed ? 'flipped' : ''}`}>
        {/* Face-down (back) */}
        <div
          className={`
            card-face bg-[#1a1a1a] border border-white/10 rounded-2xl
            flex flex-col items-center justify-center gap-3
            ${canReveal ? 'cursor-pointer hover:border-white/30' : ''}
            ${isWinner ? 'border-yellow-400/50' : ''}
          `}
          onClick={canReveal ? onReveal : undefined}
        >
          <div className="game-watermark text-white/20 text-xs uppercase tracking-widest text-center px-4">
            James Against Humanity
          </div>
          {canReveal && (
            <div className="text-white/40 text-xs">Tap to reveal</div>
          )}
        </div>

        {/* Face-up (front) */}
        <div className="card-face card-face-back">
          <div className={`
            w-full h-full relative
            ${isWinner ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-[#0d0d0d] rounded-2xl' : ''}
          `}>
            <WhiteCard text={text} />
            {canPick && (
              <button
                onClick={onPick}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black text-white text-xs font-bold px-4 py-2 rounded-full border border-white/30 hover:bg-white hover:text-black transition-colors whitespace-nowrap"
              >
                Pick this one 👑
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Stacked face-down cards ───────────────────────────────────────────────────

function StackedCards({ count }: { count: number }) {
  const offsets = [
    { rotate: -4, x: -8, y: 4 },
    { rotate: 2, x: 4, y: 2 },
    { rotate: -1, x: -2, y: 0 },
  ]

  return (
    <div className="relative w-[200px] h-[280px]">
      {offsets.slice(0, Math.min(count, 3)).map((o, i) => (
        <div
          key={i}
          className="absolute inset-0 bg-[#1a1a1a] border border-white/10 rounded-2xl"
          style={{ transform: `rotate(${o.rotate}deg) translate(${o.x}px, ${o.y}px)`, zIndex: i }}
        />
      ))}
      {count > 0 && (
        <div className="absolute inset-0 bg-[#1a1a1a] border border-white/20 rounded-2xl z-10 flex items-center justify-center">
          <span className="text-white/40 font-black text-4xl">{count}</span>
        </div>
      )}
      {count === 0 && (
        <div className="absolute inset-0 border-2 border-dashed border-white/10 rounded-2xl flex items-center justify-center">
          <span className="text-white/20 text-sm">Waiting...</span>
        </div>
      )}
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getSubmitterName(
  submissionId: string,
  submissions?: Submission[],
  players?: Player[]
): string | null {
  if (!submissions || !players) return null
  const sub = submissions.find((s) => s.id === submissionId)
  if (!sub) return null
  const player = players.find((p) => p.id === sub.player_id)
  return player?.name ?? null
}
