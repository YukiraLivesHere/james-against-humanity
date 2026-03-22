'use client'

import { motion } from 'framer-motion'
import WhiteCard from './WhiteCard'

interface CardHandProps {
  cards: string[]
  selectedCard: string | null
  selectedCards?: string[]
  blanksNeeded?: number
  hasSubmitted: boolean
  isCzar: boolean
  onSelectCard: (card: string) => void
}

export default function CardHand({
  cards,
  selectedCard,
  selectedCards = [],
  blanksNeeded = 1,
  hasSubmitted,
  isCzar,
  onSelectCard,
}: CardHandProps) {
  if (isCzar) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 px-4">
        <div className="text-2xl">👑</div>
        <p className="text-white/60 text-sm text-center max-w-xs">
          You&apos;re the Card Czar this round. Wait for everyone to submit, then pick the best answer.
        </p>
      </div>
    )
  }

  if (hasSubmitted) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 px-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 400 }}
          className="text-4xl"
        >
          ✅
        </motion.div>
        <p className="text-white/60 text-sm">Card submitted — waiting for others...</p>
      </div>
    )
  }

  return (
    <div className="w-full">
      <p className="text-white/40 text-xs uppercase tracking-widest text-center mb-3">
        {blanksNeeded === 2
          ? `Your Hand — pick 2 cards (${selectedCards.length}/2 selected)`
          : 'Your Hand — tap to select'}
      </p>

      {/* Mobile: vertical stack (full-width cards, easy to tap) */}
      {/* Desktop: horizontal scroll */}
      <div className="
        flex flex-col gap-3 px-4
        sm:flex-row sm:overflow-x-auto sm:pb-4 sm:snap-x sm:snap-mandatory
      ">
        {cards.map((card, i) => (
          <motion.div
            key={card + i}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, type: 'spring', stiffness: 300 }}
            className="w-full sm:flex-shrink-0 sm:snap-start sm:w-auto"
          >
            <WhiteCard
              text={card}
              selected={blanksNeeded === 2 ? selectedCards.includes(card) : selectedCard === card}
              selectable
              onClick={() => onSelectCard(card)}
            />
          </motion.div>
        ))}
      </div>
    </div>
  )
}
