export type StatusKey = 'new' | 'noans' | 'cb' | 'int' | 'sent' | 'no' | 'dead'

export interface Club {
  id: string
  pr: number
  n: string
  cat: string
  rel: 'A' | 'B'
  rub: string
  adr: string
  lat: number | null
  lon: number | null
  ph: string[]
  em: string[]
  site: string
  vk: string
  tg: string
  wa: string
  hrs: string
  rt: number | null
  rv: number
  ch: number
  w: 0 | 1
}

export interface CallRec { t: number; st: StatusKey; by: string; dur?: number }

export type ClubOverride = Partial<Pick<Club, 'n' | 'adr' | 'hrs' | 'ph' | 'em' | 'site' | 'vk' | 'tg' | 'wa'>>

export interface CallState {
  ov?: ClubOverride | null
  st?: StatusKey
  by?: string
  at?: number
  tries?: number
  cb?: string
  contact?: string
  mail?: string
  note?: string
  calls?: CallRec[]
}

export type CallMap = Record<string, CallState>

export interface Filters {
  q: string
  st: string[]
  cat: string[]
  rub: string
  rel: string[]
  wave: string[]
  has: string[]
  chain: 'any' | 'single' | 'chain'
  chmin: string
  rtmin: string
  rvmin: string
  rvmax: string
  adr: string
  by: string
  trmin: string
  note: boolean
  last: string
}

export interface SortKey { k: string; dir: 1 | -1 }
