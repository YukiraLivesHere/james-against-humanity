'use client'

import { motion } from 'framer-motion'

interface BlackCardProps {
  text: string
  className?: string
  animate?: boolean
}

export default function BlackCard({ text, className = '', animate = false }: BlackCardProps) {
  const formattedText = text.replace(/________/g, '________')

  return (
    <motion.div
      initial={animate ? { opacity: 0, scale: 0.9, y: 20 } : false}
      animate={animate ? { opacity: 1, scale: 1, y: 0 } : false}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className={`
        relative bg-[#1a1a1a] border border-white/10 rounded-2xl
        w-[200px] h-[280px] md:w-[240px] md:h-[330px]
        flex flex-col justify-between
        p-5 shadow-2xl select-none flex-shrink-0
        ${className}
      `}
    >
      {/* Card text */}
      <p className="text-white font-bold text-base md:text-[17px] leading-snug">
        {formattedText}
      </p>

      {/* Watermark */}
      <div className="flex items-end justify-between">
        <span className="game-watermark text-white/20 text-[10px] uppercase tracking-widest">
          James Against Humanity
        </span>
        <div className="w-5 h-5 rounded-full border border-white/20" />
      </div>
    </motion.div>
  )
}
