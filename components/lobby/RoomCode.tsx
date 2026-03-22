'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface RoomCodeProps {
  code: string
}

export default function RoomCode({ code }: RoomCodeProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for browsers that don't support clipboard API
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-white/40 text-xs uppercase tracking-widest">Room Code</p>
      <button
        onClick={handleCopy}
        className="group relative"
        title="Tap to copy"
      >
        <div className="bg-white/10 border border-white/20 rounded-2xl px-8 py-4 hover:bg-white/15 transition-colors">
          <span className="text-5xl font-black tracking-[0.2em] font-mono">{code}</span>
        </div>
        <AnimatePresence>
          {copied && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: -4 }}
              exit={{ opacity: 0, y: -16 }}
              className="absolute -top-8 left-1/2 -translate-x-1/2 bg-white text-black text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap"
            >
              Copied!
            </motion.div>
          )}
        </AnimatePresence>
      </button>
      <p className="text-white/30 text-xs">Share this code with your friends</p>
    </div>
  )
}
