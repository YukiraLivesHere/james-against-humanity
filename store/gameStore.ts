import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Room, Player, Round, Submission } from '@/lib/supabase'

export type GamePhase =
  | 'idle'
  | 'lobby'
  | 'dealing'
  | 'submitting'
  | 'judging'
  | 'roundResults'
  | 'finished'

interface GameState {
  // Identity
  playerId: string | null
  playerName: string | null

  // Room
  room: Room | null
  players: Player[]
  currentRound: Round | null
  submissions: Submission[]

  // Local UI state
  phase: GamePhase
  selectedCard: string | null
  hasSubmitted: boolean
  timerSeconds: number
  revealedSubmissions: string[]   // submission ids revealed so far
  roundWinner: Player | null
  jamesSpecialTriggered: boolean

  // Actions
  setPlayerId: (id: string) => void
  setPlayerName: (name: string) => void
  setRoom: (room: Room) => void
  setPlayers: (players: Player[]) => void
  setCurrentRound: (round: Round) => void
  setSubmissions: (submissions: Submission[]) => void
  setPhase: (phase: GamePhase) => void
  selectCard: (card: string | null) => void
  submitCard: () => void
  revealSubmission: (id: string) => void
  setRoundWinner: (player: Player | null) => void
  setTimerSeconds: (seconds: number) => void
  triggerJamesSpecial: () => void
  resetRound: () => void
  resetGame: () => void

  // Derived helpers
  myPlayer: () => Player | undefined
  amICzar: () => boolean
  amIHost: () => boolean
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      playerId: null,
      playerName: null,
      room: null,
      players: [],
      currentRound: null,
      submissions: [],
      phase: 'idle',
      selectedCard: null,
      hasSubmitted: false,
      timerSeconds: 60,
      revealedSubmissions: [],
      roundWinner: null,
      jamesSpecialTriggered: false,

      setPlayerId: (id) => set({ playerId: id }),
      setPlayerName: (name) => set({ playerName: name }),
      setRoom: (room) => set({ room }),
      setPlayers: (players) => set({ players }),
      setCurrentRound: (round) => set({ currentRound: round }),
      setSubmissions: (submissions) => set({ submissions }),
      setPhase: (phase) => set({ phase }),
      selectCard: (card) => set({ selectedCard: card }),

      submitCard: () => set({ hasSubmitted: true, selectedCard: null }),

      revealSubmission: (id) =>
        set((state) => ({
          revealedSubmissions: [...state.revealedSubmissions, id],
        })),

      setRoundWinner: (player) => set({ roundWinner: player }),

      setTimerSeconds: (seconds) => set({ timerSeconds: seconds }),

      triggerJamesSpecial: () => set({ jamesSpecialTriggered: true }),

      resetRound: () =>
        set({
          selectedCard: null,
          hasSubmitted: false,
          timerSeconds: 60,
          revealedSubmissions: [],
          roundWinner: null,
          jamesSpecialTriggered: false,
          submissions: [],
        }),

      resetGame: () =>
        set({
          room: null,
          players: [],
          currentRound: null,
          submissions: [],
          phase: 'idle',
          selectedCard: null,
          hasSubmitted: false,
          timerSeconds: 60,
          revealedSubmissions: [],
          roundWinner: null,
          jamesSpecialTriggered: false,
        }),

      myPlayer: () => {
        const { players, playerId } = get()
        return players.find((p) => p.id === playerId)
      },

      amICzar: () => {
        const me = get().myPlayer()
        return me?.is_czar ?? false
      },

      amIHost: () => {
        const { room, playerId } = get()
        return room?.host_id === playerId
      },
    }),
    {
      name: 'jah-game-store',
      partialize: (state) => ({
        playerId: state.playerId,
        playerName: state.playerName,
      }),
    }
  )
)
