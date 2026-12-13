import { missions } from '../api/client'
import type { Mission } from '../api/types'
import { useLiveRefresh } from './useLiveRefresh'
export const useMissions = () => useLiveRefresh(() => missions())
export const title = (row: Mission) => row.title_fa || row.title || `مأموریت ${row.id}`
export const activity = (row: Mission) =>
  row.last_activity_at || row.activity_at || row.updated_at || row.created_at || ''
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\s‌]/g, '')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
export const groups = ['نیازمند تصمیم شما', 'در حال انجام', 'پیش‌نویس', 'بسته‌شده', 'سایر وضعیت‌ها']
const statuses = [
  [
    'needs_decision',
    'awaiting_approval',
    'needs_approval',
    'pending_approval',
    'awaiting_decision',
    'needs_owner',
    'waiting_for_owner',
    'blocked',
  ],
  ['active', 'running', 'queued', 'in_progress', 'planning', 'researching', 'executing', 'pending'],
  ['draft'],
  ['closed', 'completed', 'done', 'failed', 'cancelled', 'canceled', 'archived', 'succeeded'],
]
export function group(rows: Mission[], query = '') {
  const result = groups.map(() => [] as Mission[])
  for (const row of rows
    .filter((item) =>
      [title(item), String(item.plan_id ?? '')].some((text) =>
        normalize(text).includes(normalize(query)),
      ),
    )
    .sort(
      (first, second) => (Date.parse(activity(second)) || 0) - (Date.parse(activity(first)) || 0),
    )) {
    const index = statuses.findIndex((values) => values.includes(row.status.toLowerCase()))
    result[index < 0 ? 4 : index].push(row)
  }
  return result
}
