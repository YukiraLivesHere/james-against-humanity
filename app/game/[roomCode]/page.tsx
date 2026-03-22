'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { useGameStore } from '@/store/gameStore'
import BlackCard from '@/components/cards/BlackCard'
import CardHand from '@/components/cards/CardHand'
import Timer from '@/components/game/Timer'
import SubmissionPile from '@/components/game/SubmissionPile'
import JamesSpecialAnimation from '@/components/game/JamesSpecialAnimation'
import { ToastProvider, useToast } from '@/components/game/Toast'
import { Avatar } from '@/components/game/PlayerList'
import {
  allPlayersSubmitted,
  shuffleSubmissionsForJudging,
  topUpHand,
  prepareNewRound,
  shouldGameEnd,
  isJamesSpecial,
  SUBMISSION_TIMEOUT_SECONDS,
} from '@/lib/gameEngine'
import { countBlanks, DOUBLE_BLANK_SEPARATOR } from '@/lib/cards'
import type { Player, Round, Submission, Room } from '@/lib/supabase'

export default function GamePage() {
  return (
    <ToastProvider>
      <GameInner />
    </ToastProvider>
  )
}

type JudgingSubmission = { id: string; white_card: string; is_james_special: boolean }

function GameInner() {
  const params = useParams()
  const router = useRouter()
  const roomCode = (params.roomCode as string).toUpperCase()
  const { toast } = useToast()

  const {
    playerId,
    room,
    players,
    currentRound,
    submissions,
    phase,
    selectedCard,
    hasSubmitted,
    timerSeconds,
    revealedSubmissions,
    roundWinner,
    setRoom,
    setPlayers,
    setCurrentRound,
    setSubmissions,
    setPhase,
    selectCard,
    submitCard,
    revealSubmission,
    setRoundWinner,
    setTimerSeconds,
    triggerJamesSpecial,
    resetRound,
    myPlayer,
    amICzar,
    amIHost,
  } = useGameStore()

  const [judgingSubmissions, setJudgingSubmissions] = useState<JudgingSubmission[]>([])
  const [winnerSubmissionId, setWinnerSubmissionId] = useState<string | null>(null)
  const [showJamesSpecial, setShowJamesSpecial] = useState(false)
  const [localSelectedCards, setLocalSelectedCards] = useState<string[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // ─── Load initial state ────────────────────────────────────────────────────

  const loadGameState = useCallback(async () => {
    const { data: roomData } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', roomCode)
      .single()

    if (!roomData) { router.push('/'); return }
    if (roomData.status === 'finished') { router.push(`/results/${roomCode}`); return }

    setRoom(roomData)

    const [playersRes, roundRes] = await Promise.all([
      supabase.from('players').select('*').eq('room_id', roomData.id).order('created_at'),
      supabase
        .from('rounds')
        .select('*')
        .eq('room_id', roomData.id)
        .order('round_number', { ascending: false })
        .limit(1)
        .single(),
    ])

    const playersData = playersRes.data ?? []
    setPlayers(playersData)

    const round = roundRes.data
    if (round) {
      setCurrentRound(round)
      const { data: subs } = await supabase
        .from('submissions')
        .select('*')
        .eq('round_id', round.id)
      setSubmissions(subs ?? [])

      if (round.status === 'submitting') {
        setPhase('submitting')
        startTimer()
      } else if (round.status === 'judging') {
        setPhase('judging')
        setJudgingSubmissions(shuffleSubmissionsForJudging(subs ?? []))
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, router, setRoom, setPlayers, setCurrentRound, setSubmissions, setPhase])

  useEffect(() => {
    loadGameState()
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [loadGameState])

  // ─── Timer ─────────────────────────────────────────────────────────────────

  function startTimer() {
    if (timerRef.current) clearInterval(timerRef.current)
    setTimerSeconds(SUBMISSION_TIMEOUT_SECONDS)
    timerRef.current = setInterval(() => {
      const current = useGameStore.getState().timerSeconds
      if (current <= 0) {
        clearInterval(timerRef.current!)
        timerRef.current = null
        return
      }
      setTimerSeconds(current - 1)
    }, 1000)
  }

  function stopTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  // Auto-submit on timer expire
  async function handleTimerExpire() {
    stopTimer()
    const state = useGameStore.getState()
    if (state.hasSubmitted || state.amICzar()) return
    if (state.selectedCard) {
      await handleSubmitCard()
    } else {
      // Auto-submit first card in hand
      const me = state.myPlayer()
      if (me && me.hand.length > 0) {
        state.selectCard(me.hand[0])
        await handleSubmitCard()
      }
    }
  }

  // ─── Realtime subscriptions ────────────────────────────────────────────────

  useEffect(() => {
    if (!room?.id) return

    const channel = supabase
      .channel(`game:${room.id}:${currentRound?.id ?? 'none'}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'players',
        filter: `room_id=eq.${room.id}`,
      }, (payload) => {
        if (payload.eventType === 'UPDATE') {
          setPlayers(
            useGameStore.getState().players.map((p) =>
              p.id === payload.new.id ? (payload.new as Player) : p
            )
          )
        }
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'submissions',
        filter: `round_id=eq.${currentRound?.id}`,
      }, async (payload) => {
        const newSub = payload.new as Submission
        const state = useGameStore.getState()
        const newSubs = [...state.submissions, newSub]
        setSubmissions(newSubs)
        toast('Someone submitted a card', 'info')

        // Check if all non-czar players have submitted
        if (allPlayersSubmitted(state.players, newSubs)) {
          stopTimer()
          if (currentRound) {
            await supabase
              .from('rounds')
              .update({ status: 'judging' })
              .eq('id', currentRound.id)
          }
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'rounds',
        filter: `room_id=eq.${room.id}`,
      }, (payload) => {
        const round = payload.new as Round
        setCurrentRound(round)
        if (round.status === 'judging') {
          stopTimer()
          setPhase('judging')
          const state = useGameStore.getState()
          setJudgingSubmissions(shuffleSubmissionsForJudging(state.submissions))
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'submissions',
      }, (payload) => {
        const updated = payload.new as Submission
        if (updated.is_winner) {
          setWinnerSubmissionId(updated.id)
          const winner = useGameStore.getState().players.find(
            (p) => p.id === updated.player_id
          )
          if (winner) {
            setRoundWinner(winner)
            toast(`${winner.name} wins this round! 🏆`, 'success')
          }
          if (updated.is_james_special) {
            setShowJamesSpecial(true)
          }
          setTimeout(() => setPhase('roundResults'), 2500)
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${room.id}`,
      }, async (payload) => {
        const updatedRoom = payload.new as Room
        const prevRound = useGameStore.getState().room?.current_round
        setRoom(updatedRoom)
        if (updatedRoom.status === 'finished') {
          router.push(`/results/${roomCode}`)
          return
        }
        if (updatedRoom.current_round !== prevRound) {
          await loadGameState()
          resetRound()
          startTimer()
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [room?.id, currentRound?.id, roomCode, router, toast, setPlayers, setSubmissions, setCurrentRound, setPhase, setRoundWinner, resetRound, loadGameState])

  // ─── Submit card ───────────────────────────────────────────────────────────

  async function handleSubmitCard() {
    const state = useGameStore.getState()
    if (!state.playerId || !currentRound) return
    if (state.hasSubmitted) return

    const blanksNeeded = countBlanks(currentRound.black_card)
    const cardsToSubmit = blanksNeeded === 2 ? localSelectedCards : (state.selectedCard ? [state.selectedCard] : [])
    if (cardsToSubmit.length < blanksNeeded) return

    submitCard()
    setLocalSelectedCards([])

    const card = cardsToSubmit.join(DOUBLE_BLANK_SEPARATOR)
    const special = cardsToSubmit.some(isJamesSpecial)

    await supabase.from('submissions').insert({
      round_id: currentRound.id,
      player_id: state.playerId,
      white_card: card,
      is_winner: false,
      is_james_special: special,
    })

    // Remove submitted cards from hand
    const me = state.myPlayer()
    if (me) {
      const newHand = me.hand.filter((c) => !cardsToSubmit.includes(c))
      await supabase.from('players').update({ hand: newHand }).eq('id', me.id)
    }
  }

  // ─── Czar picks winner ─────────────────────────────────────────────────────

  async function handlePickWinner(submissionId: string) {
    if (!amICzar() || winnerSubmissionId) return

    const sub = judgingSubmissions.find((s) => s.id === submissionId)
    if (!sub) return

    if (sub.is_james_special) triggerJamesSpecial()

    await supabase
      .from('submissions')
      .update({ is_winner: true })
      .eq('id', submissionId)

    const fullSub = submissions.find((s) => s.id === submissionId)
    if (fullSub) {
      const winner = players.find((p) => p.id === fullSub.player_id)
      if (winner) {
        await supabase
          .from('players')
          .update({ score: winner.score + 1 })
          .eq('id', winner.id)
      }
    }
  }

  // ─── Advance to next round ─────────────────────────────────────────────────

  async function handleNextRound() {
    if (!amIHost() || !room) return

    const [freshPlayers, freshRoomRes] = await Promise.all([
      supabase
        .from('players')
        .select('*')
        .eq('room_id', room.id)
        .order('created_at')
        .then((r) => r.data ?? []),
      supabase.from('rooms').select('*').eq('id', room.id).single(),
    ])

    const freshRoom = freshRoomRes.data
    if (!freshRoom) return

    if (shouldGameEnd(freshRoom, freshPlayers)) {
      await supabase.from('rooms').update({ status: 'finished' }).eq('id', room.id)
      return
    }

    const nextRoundNum = freshRoom.current_round + 1
    const roundData = prepareNewRound(freshRoom, freshPlayers, nextRoundNum)

    let currentDeck = freshRoom.white_deck ?? []

    const playerUpdates = freshPlayers.map((p) => {
      const { newHand, remainingDeck } = topUpHand(p.hand, currentDeck)
      currentDeck = remainingDeck
      return { id: p.id, hand: newHand, is_czar: p.id === roundData.czarId }
    })

    await Promise.all([
      ...playerUpdates.map((u) =>
        supabase.from('players').update({ hand: u.hand, is_czar: u.is_czar }).eq('id', u.id)
      ),
    ])

    const { data: newRound } = await supabase
      .from('rounds')
      .insert({
        room_id: room.id,
        round_number: nextRoundNum,
        black_card: roundData.blackCard,
        status: 'submitting',
      })
      .select()
      .single()

    await supabase.from('rooms').update({
      current_round: nextRoundNum,
      black_deck: roundData.remainingBlackDeck,
      white_deck: currentDeck,
    }).eq('id', room.id)

    resetRound()
    if (newRound) setCurrentRound(newRound)
    setSubmissions([])
    setJudgingSubmissions([])
    setWinnerSubmissionId(null)
    setPhase('submitting')
    startTimer()
  }

  // ─── Derived state ─────────────────────────────────────────────────────────

  const me = myPlayer()
  const iCzar = amICzar()
  const iHost = amIHost()
  const submittedPlayerIds = submissions.map((s) => s.player_id)

  // ─── Render ────────────────────────────────────────────────────────────────

  if (!room || !currentRound) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white/40">Loading game...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex flex-col">
      {/* James special animation overlay */}
      <AnimatePresence>
        {showJamesSpecial && (
          <JamesSpecialAnimation onComplete={() => setShowJamesSpecial(false)} />
        )}
      </AnimatePresence>

      {/* Header bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="font-black text-sm uppercase tracking-wider">JAH</span>
          <span className="text-white/30 text-xs">Round {room.current_round}</span>
        </div>

        <div className="flex items-center gap-1">
          {players.slice(0, 6).map((p) => (
            <div key={p.id} className="relative">
              <Avatar player={p} size="sm" />
              {p.is_czar && (
                <span className="absolute -top-1 -right-1 text-[8px]">👑</span>
              )}
            </div>
          ))}
          {players.length > 6 && (
            <span className="text-white/30 text-xs ml-1">+{players.length - 6}</span>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex flex-col items-center px-4 py-6 gap-6 overflow-y-auto max-w-2xl mx-auto w-full">

        {/* Phase: Submitting */}
        {phase === 'submitting' && (
          <>
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="flex items-start gap-4 w-full justify-center">
                <BlackCard text={currentRound.black_card} animate />
                <div className="flex flex-col items-center pt-2 gap-3">
                  {!iCzar && <Timer seconds={timerSeconds} onExpire={handleTimerExpire} />}
                  {iCzar && (
                    <div className="text-center">
                      <div className="text-3xl mb-1">👑</div>
                      <p className="text-white/40 text-xs">You are<br />Card Czar</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 text-white/40 text-xs">
                {submissions.length} / {players.length - 1} submitted
                {submissions.length > 0 && (
                  <div className="flex gap-1">
                    {Array.from({ length: players.length - 1 }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-2 h-2 rounded-full ${i < submissions.length ? 'bg-green-500' : 'bg-white/20'}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="w-full">
              {(() => {
                const blanksNeeded = countBlanks(currentRound.black_card)
                const canSubmit = blanksNeeded === 2
                  ? localSelectedCards.length === 2
                  : !!selectedCard
                return (
                  <>
                    <CardHand
                      cards={me?.hand ?? []}
                      selectedCard={selectedCard}
                      selectedCards={blanksNeeded === 2 ? localSelectedCards : undefined}
                      blanksNeeded={blanksNeeded}
                      hasSubmitted={hasSubmitted}
                      isCzar={iCzar}
                      onSelectCard={(card) => {
                        if (blanksNeeded === 2) {
                          setLocalSelectedCards((prev) =>
                            prev.includes(card)
                              ? prev.filter((c) => c !== card)
                              : prev.length < 2 ? [...prev, card] : prev
                          )
                        } else {
                          selectCard(selectedCard === card ? null : card)
                        }
                      }}
                    />

                    {!iCzar && !hasSubmitted && canSubmit && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-center mt-4"
                      >
                        <button
                          onClick={handleSubmitCard}
                          className="bg-white text-black font-bold py-4 px-12 rounded-2xl text-base uppercase tracking-wider hover:bg-white/90 active:scale-95 transition-all"
                        >
                          Submit {blanksNeeded === 2 ? '2 Cards' : 'Card'}
                        </button>
                      </motion.div>
                    )}
                  </>
                )
              })()}
            </div>
          </>
        )}

        {/* Phase: Judging / Results */}
        {(phase === 'judging' || phase === 'roundResults') && (
          <>
            <BlackCard text={currentRound.black_card} />

            <SubmissionPile
              submissions={judgingSubmissions}
              totalPlayers={players.length}
              isCzar={iCzar}
              phase={phase === 'roundResults' ? 'complete' : 'judging'}
              revealedIds={revealedSubmissions}
              winnerSubmissionId={winnerSubmissionId ?? undefined}
              onReveal={revealSubmission}
              onPickWinner={handlePickWinner}
              players={players}
              fullSubmissions={submissions}
            />

            <AnimatePresence>
              {roundWinner && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="flex flex-col items-center gap-3 p-6 bg-white/5 border border-white/10 rounded-2xl w-full"
                >
                  <Avatar player={roundWinner} size="lg" />
                  <div className="text-center">
                    <div className="text-2xl font-black">{roundWinner.name} wins!</div>
                    <div className="text-white/40 text-sm mt-1">{roundWinner.score + 1} points</div>
                  </div>
                  {iHost && (
                    <button
                      onClick={handleNextRound}
                      className="mt-2 bg-white text-black font-bold py-3 px-8 rounded-xl uppercase tracking-wider hover:bg-white/90 active:scale-95 transition-all"
                    >
                      Next Round →
                    </button>
                  )}
                  {!iHost && (
                    <p className="text-white/30 text-xs mt-1">Waiting for host to continue...</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </main>

      {/* Scoreboard footer */}
      <footer className="border-t border-white/5 px-4 py-3">
        <div className="flex gap-4 overflow-x-auto max-w-2xl mx-auto">
          {[...players].sort((a, b) => b.score - a.score).map((p) => (
            <div key={p.id} className="flex items-center gap-2 flex-shrink-0">
              <Avatar player={p} size="sm" />
              <div className="flex flex-col">
                <span className="text-xs font-semibold leading-tight">{p.name}</span>
                <span className="text-xs text-white/40">{p.score}pt</span>
              </div>
            </div>
          ))}
        </div>
      </footer>
    </div>
  )
}
