export type Id = string | number
export interface Entry {
  title?: string
  message?: string
  status?: string
  timestamp?: string
  description?: string
}
export interface Mission {
  id: Id
  title?: string
  title_fa?: string
  status: string
  state?: string
  plan_id?: Id | null
  last_activity_at?: string
  activity_at?: string
  updated_at?: string
  created_at?: string
  plan?: { steps?: Entry[]; proposal?: string }
  steps?: Entry[]
  job?: { state?: string; started_at?: string; finished_at?: string; elapsed_seconds?: number }
  events?: Entry[]
  proposal?: string
}
export type FlowDirection = 'input' | 'output'
export interface Connection {
  provider: string
  name: string
  status: string
  direction?: FlowDirection
  keyed?: boolean
  rate_limit?: string | number
}
export interface Health {
  status?: string
  seats?: Record<string, string | string[]>
  active_executor?: string
  direction?: FlowDirection
  connections?: Connection[]
  tools?: { name: string; version?: string; status: string; seats?: string[]; direction?: FlowDirection }[]
}
export interface Answer {
  reply?: string
  answer?: string
  message?: string
  model?: string
}
