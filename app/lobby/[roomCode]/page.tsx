'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { useGameStore } from '@/store/gameStore'
import RoomCode from '@/components/lobby/RoomCode'
import { Avatar } from '@/components/game/PlayerList'
import { ToastProvider, useToast } from '@/components/game/Toast'
import {
  MIN_PLAYERS_TO_START,
  MAX_PLAYERS,
  prepareNewRound,
  initialDeal,
} from '@/lib/gameEngine'
import type { Player, Room } from '@/lib/supabase'

export default function LobbyPage() {
  return (
    <ToastProvider>
      <LobbyInner />
    </ToastProvider>
  )
}

function LobbyInner() {
  const params = useParams()
  const router = useRouter()
  const roomCode = (params.roomCode as string).toUpperCase()
  const { toast } = useToast()

  const { playerId, setRoom, setPlayers, setPlayerId, setPlayerName } = useGameStore()

  const [room, setLocalRoom] = useState<Room | null>(null)
  const [players, setLocalPlayers] = useState<Player[]>([])
  const [isReady, setIsReady] = useState(false)
  const [starting, setStarting] = useState(false)

  const amIHost = room?.host_id === playerId
  const readyCount = players.filter((p) => p.is_ready).length
  const canStart = readyCount >= MIN_PLAYERS_TO_START && amIHost

  // ─── Load room & players ───────────────────────────────────────────────────

  const loadRoom = useCallback(async () => {
    const { data: roomData } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', roomCode)
      .single()

    if (!roomData) {
      router.push('/')
      return
    }

    // If game already started, redirect to game
    if (roomData.status === 'playing') {
      router.push(`/game/${roomCode}`)
      return
    }

    setLocalRoom(roomData)
    setRoom(roomData)

    const { data: playerData } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomData.id)
      .order('created_at', { ascending: true })

    if (playerData) {
      setLocalPlayers(playerData)
      setPlayers(playerData)

      // Restore player identity from store if needed
      if (!playerId && playerData.length > 0) {
        // Can't restore without playerId in store — prompt is handled by store persistence
      }
    }
  }, [roomCode, router, setRoom, setPlayers, playerId])

  useEffect(() => {
    loadRoom()
  }, [loadRoom])

  // ─── Realtime subscriptions ────────────────────────────────────────────────

  useEffect(() => {
    if (!room?.id) return

    const channel = supabase
      .channel(`lobby:${room.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'players',
        filter: `room_id=eq.${room.id}`,
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const newPlayer = payload.new as Player
          setLocalPlayers((prev) => {
            if (prev.find((p) => p.id === newPlayer.id)) return prev
            toast(`${newPlayer.name} joined!`, 'info')
            return [...prev, newPlayer]
          })
        }
        if (payload.eventType === 'UPDATE') {
          setLocalPlayers((prev) =>
            prev.map((p) => (p.id === payload.new.id ? (payload.new as Player) : p))
          )
        }
        if (payload.eventType === 'DELETE') {
          const removed = payload.old as Player
          setLocalPlayers((prev) => {
            toast(`${removed.name} left`, 'warning')
            return prev.filter((p) => p.id !== removed.id)
          })
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${room.id}`,
      }, (payload) => {
        const updatedRoom = payload.new as Room
        setLocalRoom(updatedRoom)
        if (updatedRoom.status === 'playing') {
          router.push(`/game/${roomCode}`)
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [room?.id, roomCode, router, toast])

  // ─── Toggle ready ──────────────────────────────────────────────────────────

  async function toggleReady() {
    if (!playerId) return
    const newReady = !isReady
    setIsReady(newReady)
    await supabase
      .from('players')
      .update({ is_ready: newReady })
      .eq('id', playerId)
  }

  // ─── Start game ────────────────────────────────────────────────────────────

  async function startGame() {
    if (!room || !canStart || starting) return
    setStarting(true)

    try {
      // Prepare first round
      const freshPlayers = await supabase
        .from('players')
        .select('*')
        .eq('room_id', room.id)
        .order('created_at', { ascending: true })
        .then((r) => r.data ?? [])

      const roundData = prepareNewRound(room, freshPlayers, 1)

      // Deal hands
      const dealResult = initialDeal(freshPlayers, room.white_deck, roundData.czarId)

      // Actually deal from white deck
      const { playerHands, remainingWhiteDeck } = dealResult

      // Update all player hands
      await Promise.all(
        freshPlayers.map((p) =>
          supabase
            .from('players')
            .update({ hand: playerHands[p.id] ?? [], is_czar: p.id === roundData.czarId })
            .eq('id', p.id)
        )
      )

      // Create round 1
      const { data: round } = await supabase
        .from('rounds')
        .insert({
          room_id: room.id,
          round_number: 1,
          black_card: roundData.blackCard,
          status: 'submitting',
        })
        .select()
        .single()

      // Update room status
      await supabase
        .from('rooms')
        .update({
          status: 'playing',
          current_round: 1,
          black_deck: roundData.remainingBlackDeck,
          white_deck: remainingWhiteDeck,
        })
        .eq('id', room.id)

    } catch (e) {
      console.error('Failed to start game', e)
      setStarting(false)
    }
  }

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white/40">Loading room...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex flex-col items-center px-4 py-10 max-w-lg mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h1 className="text-2xl font-black uppercase tracking-tight">James Against Humanity</h1>
        <p className="text-white/40 text-sm mt-1">Waiting for players...</p>
      </motion.div>

      {/* Room code */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="mb-8"
      >
        <RoomCode code={roomCode} />
      </motion.div>

      {/* Player list */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="w-full mb-6"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-white/40 text-xs uppercase tracking-widest">
            Players ({players.length}/{MAX_PLAYERS})
          </p>
          <p className="text-white/40 text-xs">
            {readyCount} ready
          </p>
        </div>

        <div className="space-y-2">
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
                <span className="flex-1 font-semibold truncate">{player.name}</span>
                {room.host_id === player.id && (
                  <span className="text-xs text-white/30 bg-white/10 px-2 py-0.5 rounded-full">Host</span>
                )}
                <ReadyIndicator ready={player.is_ready} />
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Empty slots */}
          {players.length < MIN_PLAYERS_TO_START && (
            <div className="flex items-center gap-3 bg-white/[0.02] rounded-xl px-4 py-3 border border-dashed border-white/10">
              <div className="w-10 h-10 rounded-full border-2 border-dashed border-white/20 flex items-center justify-center">
                <span className="text-white/20 text-lg">+</span>
              </div>
              <span className="text-white/20 text-sm">
                Need {MIN_PLAYERS_TO_START - players.length} more player{MIN_PLAYERS_TO_START - players.length !== 1 ? 's' : ''} to start
              </span>
            </div>
          )}
        </div>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="w-full space-y-3"
      >
        {/* Ready toggle (non-host) */}
        {playerId && !amIHost && (
          <button
            onClick={toggleReady}
            className={`
              w-full py-4 px-8 rounded-2xl font-bold text-base uppercase tracking-wider transition-all active:scale-95
              ${isReady
                ? 'bg-green-500 text-white hover:bg-green-400'
                : 'border border-white/20 text-white hover:bg-white/10'
              }
            `}
          >
            {isReady ? '✓ Ready!' : 'Ready Up'}
          </button>
        )}

        {/* Start game (host only) */}
        {amIHost && (
          <button
            onClick={startGame}
            disabled={!canStart || starting}
            className={`
              w-full py-4 px-8 rounded-2xl font-bold text-base uppercase tracking-wider transition-all active:scale-95
              ${canStart && !starting
                ? 'bg-white text-black hover:bg-white/90'
                : 'bg-white/10 text-white/30 cursor-not-allowed'
              }
            `}
          >
            {starting ? 'Starting…' : canStart ? 'Start Game 🎲' : `Need ${MIN_PLAYERS_TO_START - readyCount} more ready`}
          </button>
        )}
      </motion.div>

      {/* Waiting indicator */}
      {!amIHost && (
        <motion.p
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-white/40 text-xs mt-6"
        >
          Waiting for host to start
          <span className="dot-1">.</span>
          <span className="dot-2">.</span>
          <span className="dot-3">.</span>
        </motion.p>
      )}
    </div>
  )
}

function ReadyIndicator({ ready }: { ready: boolean }) {
  return (
    <div
      className={`
        w-3 h-3 rounded-full flex-shrink-0 transition-colors duration-300
        ${ready ? 'bg-green-500 shadow-[0_0_8px_rgba(74,222,128,0.6)]' : 'bg-white/20'}
      `}
    />
  )
}
