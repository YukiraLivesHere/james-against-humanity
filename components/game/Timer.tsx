'use client'

import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'

interface TimerProps {
  seconds: number
  totalSeconds?: number
  onExpire?: () => void
}

const RADIUS = 36
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function Timer({ seconds, totalSeconds = 60, onExpire }: TimerProps) {
  const calledRef = useRef(false)
  const progress = Math.max(0, seconds / totalSeconds)
  const dashOffset = CIRCUMFERENCE * (1 - progress)

  const colour =
    seconds > 20 ? '#4ade80' :
    seconds > 10 ? '#facc15' :
    '#f87171'

  useEffect(() => {
    if (seconds <= 0 && !calledRef.current) {
      calledRef.current = true
      onExpire?.()
    }
    if (seconds > 0) calledRef.current = false
  }, [seconds, onExpire])

  return (
    <div className="relative flex items-center justify-center w-24 h-24">
      <svg
        width="96"
        height="96"
        viewBox="0 0 96 96"
        className="-rotate-90"
      >
        {/* Track */}
        <circle
          cx="48"
          cy="48"
          r={RADIUS}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="5"
        />
        {/* Progress */}
        <circle
          cx="48"
          cy="48"
          r={RADIUS}
          fill="none"
          stroke={colour}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          className="timer-ring transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>

      {/* Number */}
      <motion.span
        key={seconds}
        initial={{ scale: 1.3 }}
        animate={{ scale: 1 }}
        className="absolute text-2xl font-black tabular-nums"
        style={{ color: colour }}
      >
        {seconds}
      </motion.span>
    </div>
  )
}
