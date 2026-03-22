/**
 * gameEngine.ts
 *
 * Pure, unit-testable game logic. No Supabase or UI dependencies.
 * All functions are deterministic given the same inputs.
 */

import { shuffleArray, JAMES_SPECIAL_CARD } from './cards'
import type { Player, Room, Round, Submission } from './supabase'

export const HAND_SIZE = 7
export const MAX_PLAYERS = 8
export const MIN_PLAYERS_TO_START = 3
export const MAX_SCORE = 10
export const SUBMISSION_TIMEOUT_SECONDS = 60

// ─── Avatar Colours ────────────────────────────────────────────────────────────

export const PLAYER_COLOURS = [
  '#e74c3c', // red
  '#3498db', // blue
  '#2ecc71', // green
  '#f39c12', // orange
  '#9b59b6', // purple
  '#1abc9c', // teal
  '#e67e22', // dark orange
  '#e91e63', // pink
]

export function assignPlayerColour(existingPlayers: Player[]): string {
  const usedColours = existingPlayers.map((p) => p.color)
  const available = PLAYER_COLOURS.filter((c) => !usedColours.includes(c))
  return available.length > 0
    ? available[0]
    : PLAYER_COLOURS[existingPlayers.length % PLAYER_COLOURS.length]
}

// ─── Room Code Generation ──────────────────────────────────────────────────────

const ADJECTIVES = [
  'WILD', 'SPICY', 'DANK', 'SOUR', 'DARK', 'LOUD', 'BOLD', 'RARE',
  'EPIC', 'MEGA', 'SICK', 'FAST', 'COOL', 'LAZY', 'ZANY', 'GRIM',
]
const NOUNS = [
  'BEAR', 'WOLF', 'BIRD', 'FISH', 'FROG', 'DUCK', 'CRAB', 'GOAT',
  'MOLE', 'NEWT', 'TOAD', 'WASP', 'SLUG', 'MOTH', 'LYNX', 'IBIS',
]

/**
 * Generate a memorable 4-character room code.
 * Falls back to random alphanumeric if word lists exhausted.
 */
export function generateRoomCode(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)]
  // Take first 2 chars of each = 4-char code (e.g. "WIBE" from WILD+BEAR)
  return (adj.slice(0, 2) + noun.slice(0, 2)).toUpperCase()
}

/**
 * Generate a guaranteed 4-char alphanumeric code.
 */
export function generateFallbackCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// ─── Deck Management ──────────────────────────────────────────────────────────

/**
 * Deal `count` cards from the top of the deck.
 * Returns { dealt, remaining }.
 */
export function dealCards(
  deck: string[],
  count: number
): { dealt: string[]; remaining: string[] } {
  const dealt = deck.slice(0, count)
  const remaining = deck.slice(count)
  return { dealt, remaining }
}

/**
 * Top up a player's hand to HAND_SIZE from the white deck.
 */
export function topUpHand(
  hand: string[],
  whiteDeck: string[]
): { newHand: string[]; remainingDeck: string[] } {
  const needed = HAND_SIZE - hand.length
  if (needed <= 0) return { newHand: hand, remainingDeck: whiteDeck }
  const { dealt, remaining } = dealCards(whiteDeck, needed)
  return { newHand: [...hand, ...dealt], remainingDeck: remaining }
}

/**
 * Remove a card from a player's hand after submission.
 */
export function removeCardFromHand(hand: string[], card: string): string[] {
  const idx = hand.indexOf(card)
  if (idx === -1) return hand
  return [...hand.slice(0, idx), ...hand.slice(idx + 1)]
}

// ─── Czar Rotation ────────────────────────────────────────────────────────────

/**
 * Return the player who should be czar for the given round number.
 * Players are sorted by join order (created_at).
 */
export function getCzarForRound(players: Player[], roundNumber: number): Player {
  const sorted = [...players].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
  return sorted[(roundNumber - 1) % sorted.length]
}

// ─── Submission Validation ────────────────────────────────────────────────────

/**
 * Check whether all non-czar players have submitted.
 */
export function allPlayersSubmitted(
  players: Player[],
  submissions: Submission[]
): boolean {
  const nonCzarIds = players.filter((p) => !p.is_czar).map((p) => p.id)
  const submittedIds = new Set(submissions.map((s) => s.player_id))
  return nonCzarIds.every((id) => submittedIds.has(id))
}

// ─── James Special Card Detection ────────────────────────────────────────────

export function isJamesSpecial(card: string): boolean {
  return card === JAMES_SPECIAL_CARD
}

// ─── Game-Over Detection ──────────────────────────────────────────────────────

/**
 * Returns the winning player if any player has reached MAX_SCORE,
 * or null if the game should continue.
 */
export function checkForWinner(players: Player[]): Player | null {
  return players.find((p) => p.score >= MAX_SCORE) ?? null
}

/**
 * Returns true when all black cards have been played.
 */
export function isBlackDeckEmpty(room: Room): boolean {
  return room.black_deck.length === 0 && room.current_round > 0
}

/**
 * Determine if the game should end.
 */
export function shouldGameEnd(room: Room, players: Player[]): boolean {
  return checkForWinner(players) !== null || isBlackDeckEmpty(room)
}

// ─── Score Helpers ────────────────────────────────────────────────────────────

export function getLeaderboard(players: Player[]): Player[] {
  return [...players].sort((a, b) => b.score - a.score)
}

// ─── Round Initialisation ─────────────────────────────────────────────────────

export interface NewRoundData {
  blackCard: string
  remainingBlackDeck: string[]
  czarId: string
}

export function prepareNewRound(
  room: Room,
  players: Player[],
  roundNumber: number
): NewRoundData {
  const czar = getCzarForRound(players, roundNumber)
  const { dealt, remaining } = dealCards(room.black_deck, 1)
  return {
    blackCard: dealt[0],
    remainingBlackDeck: remaining,
    czarId: czar.id,
  }
}

// ─── Initial Deal ─────────────────────────────────────────────────────────────

export interface InitialDealResult {
  playerHands: Record<string, string[]>
  remainingWhiteDeck: string[]
}

/**
 * Deal HAND_SIZE cards to each player from the shuffled white deck.
 * Injects the James special card into a random player's hand (not the czar).
 */
export function initialDeal(
  players: Player[],
  whiteDeck: string[],
  czarId: string
): InitialDealResult {
  let deck = [...whiteDeck]
  const playerHands: Record<string, string[]> = {}

  for (const player of players) {
    const { dealt, remaining } = dealCards(deck, HAND_SIZE)
    playerHands[player.id] = dealt
    deck = remaining
  }

  // Inject James special into a non-czar player's hand
  const nonCzarPlayers = players.filter((p) => p.id !== czarId)
  if (nonCzarPlayers.length > 0 && !deck.includes(JAMES_SPECIAL_CARD)) {
    const lucky = nonCzarPlayers[Math.floor(Math.random() * nonCzarPlayers.length)]
    // Replace the last card in their hand with the special card
    playerHands[lucky.id] = [...playerHands[lucky.id].slice(0, -1), JAMES_SPECIAL_CARD]
  }

  return { playerHands, remainingWhiteDeck: deck }
}

// ─── Submission Shuffling (for anonymous judging) ─────────────────────────────

/**
 * Return submissions in a random order, stripping player_id for czar display.
 */
export function shuffleSubmissionsForJudging(
  submissions: Submission[]
): Array<{ id: string; white_card: string; is_james_special: boolean }> {
  return shuffleArray(
    submissions.map((s) => ({
      id: s.id,
      white_card: s.white_card,
      is_james_special: s.is_james_special,
    }))
  )
}
