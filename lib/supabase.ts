import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ─── Database Types ────────────────────────────────────────────────────────────

export type RoomStatus = 'waiting' | 'playing' | 'finished'
export type RoundStatus = 'submitting' | 'judging' | 'complete'

export interface Room {
  id: string
  code: string
  host_id: string
  status: RoomStatus
  current_round: number
  black_deck: string[]   // remaining black cards (jsonb)
  white_deck: string[]   // remaining white cards (jsonb)
  created_at: string
}

export interface Player {
  id: string
  room_id: string
  name: string
  score: number
  hand: string[]         // jsonb array of white card text
  is_czar: boolean
  is_ready: boolean
  color: string          // auto-assigned avatar colour
  created_at: string
}

export interface Round {
  id: string
  room_id: string
  round_number: number
  black_card: string
  status: RoundStatus
  created_at: string
}

export interface Submission {
  id: string
  round_id: string
  player_id: string
  white_card: string
  is_winner: boolean
  is_james_special: boolean
  created_at: string
}

// ─── Realtime Channel Helpers ──────────────────────────────────────────────────

export function getRoomChannel(roomCode: string) {
  return supabase.channel(`room:${roomCode}`)
}

// ─── Query Helpers ─────────────────────────────────────────────────────────────

export async function getRoom(code: string): Promise<Room | null> {
  const { data } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', code.toUpperCase())
    .single()
  return data
}

export async function getPlayers(roomId: string): Promise<Player[]> {
  const { data } = await supabase
    .from('players')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
  return data ?? []
}

export async function getCurrentRound(roomId: string): Promise<Round | null> {
  const { data } = await supabase
    .from('rounds')
    .select('*')
    .eq('room_id', roomId)
    .order('round_number', { ascending: false })
    .limit(1)
    .single()
  return data
}

export async function getSubmissions(roundId: string): Promise<Submission[]> {
  const { data } = await supabase
    .from('submissions')
    .select('*')
    .eq('round_id', roundId)
  return data ?? []
}
