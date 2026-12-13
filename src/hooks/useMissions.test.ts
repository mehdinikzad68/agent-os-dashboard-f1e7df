import { expect, it } from 'vitest'
import { group } from './useMissions'
const rows = [
  { id: 1, status: 'running', title_fa: 'برنامه‌ریزی', updated_at: '2025-01-01' },
  { id: 2, status: 'needs_decision', plan_id: null },
  { id: 3, status: 'running', plan_id: 'PL-24', last_activity_at: '2025-03-02' },
  { id: 4, status: 'draft' },
  { id: 5, status: 'completed' },
  { id: 6, status: 'unknown' },
]
it('preserves rows without plan ids and sorts each group by newest activity', () => {
  expect(group(rows).map((section) => section.map((row) => row.id))).toEqual([
    [2],
    [3, 1],
    [4],
    [5],
    [6],
  ])
  expect(rows[0].id).toBe(1)
})
it('searches Persian display titles and normalized plan IDs', () => {
  expect(group(rows, 'برنامه ریزی').flat()).toEqual([rows[0]])
  expect(group(rows, 'pl-۲۴').flat()).toEqual([rows[2]])
})
