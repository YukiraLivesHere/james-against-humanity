'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { generateRoomCode, generateFallbackCode, assignPlayerColour } from '@/lib/gameEngine'
import { createDeck } from '@/lib/cards'
import { useGameStore } from '@/store/gameStore'

type Mode = 'idle' | 'create' | 'join'

/** Extract a human-readable message from any thrown value */
function toMessage(e: unknown): string {
  if (e instanceof Error) return e.message
  if (typeof e === 'object' && e !== null && 'message' in e) return String((e as { message: unknown }).message)
  return 'Something went wrong'
}

export default function LandingPage() {
  const router = useRouter()
  const { setPlayerId, setPlayerName } = useGameStore()

  const [mode, setMode] = useState<Mode>('idle')
  const [name, setName] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function createGame() {
    if (!name.trim()) return setError('Enter your name first')
    setLoading(true)
    setError(null)

    try {
      const { blackCards, whiteCards } = createDeck()

      // Try a few generated codes until we find a unique one
      let code = generateRoomCode()
      for (let attempts = 0; attempts < 10; attempts++) {
        const { data: existing } = await supabase
          .from('rooms')
          .select('id')
          .eq('code', code)
          .eq('status', 'waiting')
          .maybeSingle()
        if (!existing) break
        code = attempts < 8 ? generateRoomCode() : generateFallbackCode()
      }

      // Create the room
      const { data: room, error: roomError } = await supabase
        .from('rooms')
        .insert({
          code,
          status: 'waiting',
          current_round: 0,
          black_deck: blackCards,
          white_deck: whiteCards,
        })
        .select()
        .single()

      if (roomError) throw new Error(roomError.message)
      if (!room) throw new Error('Failed to create room')

      // Create the host player — marked ready so they count toward the minimum
      const { data: player, error: playerError } = await supabase
        .from('players')
        .insert({
          room_id: room.id,
          name: name.trim(),
          score: 0,
          hand: [],
          is_czar: false,
          is_ready: true,
          color: PLAYER_COLOURS[0],
        })
        .select()
        .single()

      if (playerError) throw new Error(playerError.message)
      if (!player) throw new Error('Failed to create player')

      // Set host_id now that we have the player id
      const { error: updateError } = await supabase
        .from('rooms')
        .update({ host_id: player.id })
        .eq('id', room.id)

      if (updateError) throw new Error(updateError.message)

      setPlayerId(player.id)
      setPlayerName(name.trim())
      router.push(`/lobby/${code}`)
    } catch (e: unknown) {
      setError(toMessage(e))
    } finally {
      setLoading(false)
    }
  }

  async function joinGame() {
    if (!name.trim()) return setError('Enter your name first')
    if (!roomCode.trim()) return setError('Enter a room code')
    setLoading(true)
    setError(null)

    try {
      const code = roomCode.trim().toUpperCase()

      const { data: room, error: roomError } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', code)
        .eq('status', 'waiting')
        .maybeSingle()

      if (roomError) throw new Error(roomError.message)
      if (!room) throw new Error('Room not found or game already started')

      const { data: existingPlayers } = await supabase
        .from('players')
        .select('*')
        .eq('room_id', room.id)

      if ((existingPlayers?.length ?? 0) >= 8) throw new Error('Room is full (max 8 players)')

      const colour = assignPlayerColour(existingPlayers ?? [])

      const { data: player, error: playerError } = await supabase
        .from('players')
        .insert({
          room_id: room.id,
          name: name.trim(),
          score: 0,
          hand: [],
          is_czar: false,
          is_ready: false,
          color: colour,
        })
        .select()
        .single()

      if (playerError) throw new Error(playerError.message)
      if (!player) throw new Error('Failed to join room')

      setPlayerId(player.id)
      setPlayerName(name.trim())
      router.push(`/lobby/${code}`)
    } catch (e: unknown) {
      setError(toMessage(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex flex-col items-center justify-center px-4">
      {/* Background texture */}
      <div className="fixed inset-0 opacity-[0.03] bg-[radial-gradient(circle_at_50%_50%,white_1px,transparent_1px)] bg-[length:24px_24px] pointer-events-none" />

      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <h1 className="text-5xl md:text-7xl font-black tracking-tight uppercase leading-none">
          James
          <br />
          <span className="text-white/40">Against</span>
          <br />
          Humanity
        </h1>
        <p className="mt-4 text-white/40 text-sm md:text-base tracking-widest uppercase">
          A party game for terrible people who know James
        </p>
      </motion.div>

      {/* Card preview decoration */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="relative mb-10 w-32 h-44"
      >
        <div className="absolute right-0 top-0 w-28 h-40 bg-[#f9f8f4] rounded-xl rotate-6 shadow-2xl" />
        <div className="absolute left-0 bottom-0 w-28 h-40 bg-[#1a1a1a] border border-white/10 rounded-xl -rotate-3 shadow-2xl flex flex-col justify-between p-3">
          <div className="text-white text-[10px] font-bold uppercase tracking-wider">James Against Humanity</div>
          <div className="text-white/60 text-[9px] font-bold uppercase tracking-widest">JAH</div>
        </div>
      </motion.div>

      {/* Action area */}
      <AnimatePresence mode="wait">
        {mode === 'idle' && (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col sm:flex-row gap-4 w-full max-w-xs"
          >
            <button
              onClick={() => setMode('create')}
              className="flex-1 bg-white text-black font-bold py-4 px-8 rounded-2xl text-base uppercase tracking-wider hover:bg-white/90 active:scale-95 transition-all"
            >
              Create Game
            </button>
            <button
              onClick={() => setMode('join')}
              className="flex-1 border border-white/20 text-white font-bold py-4 px-8 rounded-2xl text-base uppercase tracking-wider hover:bg-white/10 active:scale-95 transition-all"
            >
              Join Game
            </button>
          </motion.div>
        )}

        {mode === 'create' && (
          <motion.div
            key="create"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-xs space-y-3"
          >
            <input
              autoFocus
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && createGame()}
              maxLength={20}
              className="w-full bg-white/10 border border-white/20 rounded-2xl px-5 py-4 text-white placeholder-white/30 focus:outline-none focus:border-white/60 text-base"
            />
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <button
              onClick={createGame}
              disabled={loading}
              className="w-full bg-white text-black font-bold py-4 px-8 rounded-2xl text-base uppercase tracking-wider hover:bg-white/90 active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Creating…' : 'Create Room'}
            </button>
            <button
              onClick={() => { setMode('idle'); setError(null) }}
              className="w-full text-white/40 text-sm hover:text-white/70 transition-colors py-2"
            >
              Back
            </button>
          </motion.div>
        )}

        {mode === 'join' && (
          <motion.div
            key="join"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-xs space-y-3"
          >
            <input
              autoFocus
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              className="w-full bg-white/10 border border-white/20 rounded-2xl px-5 py-4 text-white placeholder-white/30 focus:outline-none focus:border-white/60 text-base"
            />
            <input
              type="text"
              placeholder="Room code (e.g. WIBE)"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && joinGame()}
              maxLength={4}
              className="w-full bg-white/10 border border-white/20 rounded-2xl px-5 py-4 text-white placeholder-white/30 focus:outline-none focus:border-white/60 text-base uppercase tracking-[0.2em] font-mono"
            />
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <button
              onClick={joinGame}
              disabled={loading}
              className="w-full bg-white text-black font-bold py-4 px-8 rounded-2xl text-base uppercase tracking-wider hover:bg-white/90 active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Joining…' : 'Join Room'}
            </button>
            <button
              onClick={() => { setMode('idle'); setError(null) }}
              className="w-full text-white/40 text-sm hover:text-white/70 transition-colors py-2"
            >
              Back
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-12 text-white/20 text-xs">3–8 players · Dark mode only · No mercy</p>
    </div>
  )
}

const PLAYER_COLOURS = [
  '#e74c3c', '#3498db', '#2ecc71', '#f39c12',
  '#9b59b6', '#1abc9c', '#e67e22', '#e91e63',
]
