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

      {/* Mobile: single column stack. Desktop: wrap grid */}
      <div className="flex flex-col gap-6 items-center sm:flex-row sm:flex-wrap sm:justify-center">
        <AnimatePresence>
          {submissions.map((sub, i) => {
            const isRevealed = revealedIds.includes(sub.id)
            const isWinner = sub.id === winnerSubmissionId
            const submitterName = getSubmitterName(sub.id, fullSubmissions, players)
            const canReveal = isCzar && !isRevealed && phase === 'judging'
            const canPick = isCzar && isRevealed && !winnerSubmissionId && phase === 'judging'

            return (
              <motion.div
                key={sub.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="relative w-full max-w-[300px]"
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

                {/* Submitter name (shown after judging complete) */}
                {phase === 'complete' && submitterName && (
                  <div className="text-center text-white/50 text-xs mb-1">{submitterName}</div>
                )}

                <FlipCard
                  text={sub.white_card}
                  isRevealed={isRevealed}
                  isWinner={isWinner}
                  isFocused={focusedId === sub.id}
                  canReveal={canReveal}
                  onReveal={() => {
                    setFocusedId(sub.id)
                    onReveal(sub.id)
                  }}
                />

                {/* Pick button lives OUTSIDE the flip card — reliable touch target */}
                {canPick && (
                  <motion.button
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onPickWinner(sub.id)
                    }}
                    className="
                      mt-3 w-full py-4 rounded-2xl
                      bg-white text-black font-black text-base
                      active:scale-95 transition-transform
                      touch-manipulation select-none
                      shadow-lg shadow-white/10
                    "
                  >
                    Pick this one 👑
                  </motion.button>
                )}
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
  onReveal,
}: {
  text: string
  isRevealed: boolean
  isWinner: boolean
  isFocused: boolean
  canReveal: boolean
  onReveal: () => void
}) {
  return (
    <div className="card-perspective w-full">
      <div
        className={`card-inner w-full h-[280px] sm:w-[240px] sm:h-[330px] ${isRevealed ? 'flipped' : ''}`}
        style={{ margin: '0 auto' }}
      >
        {/* Face-down (back) — tap/click to reveal */}
        <button
          disabled={!canReveal}
          onClick={canReveal ? onReveal : undefined}
          className={`
            card-face bg-[#1a1a1a] border border-white/10 rounded-2xl
            flex flex-col items-center justify-center gap-3
            touch-manipulation select-none w-full
            ${canReveal ? 'cursor-pointer active:scale-[0.97] transition-transform' : ''}
            ${isWinner ? 'border-yellow-400/50' : ''}
          `}
          style={{ WebkitTapHighlightColor: 'transparent' }}
        >
          <div className="game-watermark text-white/20 text-xs uppercase tracking-widest text-center px-4">
            James Against Humanity
          </div>
          {canReveal && (
            <div className="text-white/50 text-sm font-semibold mt-2">Tap to reveal</div>
          )}
        </button>

        {/* Face-up (front) */}
        <div className="card-face card-face-back">
          <div className={`
            w-full h-full relative
            ${isWinner ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-[#0d0d0d] rounded-2xl' : ''}
          `}>
            <WhiteCard text={text} />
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
