'use client'

import { motion } from 'framer-motion'
import { JAMES_SPECIAL_CARD } from '@/lib/cards'

interface WhiteCardProps {
  text: string
  selected?: boolean
  submitted?: boolean
  selectable?: boolean
  onClick?: () => void
  size?: 'normal' | 'small'
  className?: string
}

export default function WhiteCard({
  text,
  selected = false,
  submitted = false,
  selectable = false,
  onClick,
  size = 'normal',
  className = '',
}: WhiteCardProps) {
  const isSpecial = text === JAMES_SPECIAL_CARD
  const isSmall = size === 'small'

  return (
    <motion.button
      whileHover={selectable && !submitted ? { y: -6, scale: 1.02 } : {}}
      whileTap={selectable && !submitted ? { scale: 0.97 } : {}}
      onClick={selectable && !submitted ? onClick : undefined}
      disabled={!selectable || submitted}
      style={{ WebkitTapHighlightColor: 'transparent', textAlign: 'left' }}
      className={`
        relative bg-[#f9f8f4] rounded-2xl flex flex-col justify-between
        shadow-lg flex-shrink-0
        transition-shadow duration-150
        touch-manipulation select-none
        ${isSmall
          ? 'w-[140px] h-[196px] p-3'
          : 'w-full h-[200px] p-4 sm:w-[200px] sm:h-[280px] sm:p-5 md:w-[240px] md:h-[330px]'
        }
        ${selectable && !submitted ? 'cursor-pointer active:scale-[0.97]' : ''}
        ${selected
          ? 'ring-4 ring-white ring-offset-2 ring-offset-[#0d0d0d] shadow-[0_24px_48px_rgba(255,255,255,0.15)]'
          : 'shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
        }
        ${submitted ? 'opacity-50 scale-95' : ''}
        ${isSpecial ? 'james-special-glow' : ''}
        ${className}
      `}
    >
      {/* Special badge */}
      {isSpecial && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider whitespace-nowrap z-10">
          James&apos;s Pick ✨
        </div>
      )}

      {/* Card text */}
      <p
        className={`
          text-[#1a1a1a] font-bold leading-snug
          ${isSmall ? 'text-xs' : 'text-base md:text-[17px]'}
          ${isSpecial ? 'text-yellow-800' : ''}
        `}
      >
        {text}
      </p>

      {/* Watermark */}
      <div className="flex items-end justify-between">
        <span
          className={`
            game-watermark text-black/20 uppercase tracking-widest
            ${isSmall ? 'text-[7px]' : 'text-[10px]'}
          `}
        >
          James Against Humanity
        </span>
        <div
          className={`
            rounded-full border border-black/20
            ${isSmall ? 'w-3 h-3' : 'w-5 h-5'}
          `}
        />
      </div>
    </motion.button>
  )
}
