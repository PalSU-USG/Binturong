export const OTHER_POSITION = 'other'

/** Dropdown order is this order. Codes are stable by index: append, never reorder. */
export const positions = [
  'President',
  'Executive Secretary',
  'Assistant Executive Secretary',
  'Press Relations Officer',
  'Secretary for Student Activities and Development',
  'Undersecretary for Student Activities and Development',
  'Secretary for Budget, Finance, and Management',
  'Assistant Secretary for Budget, Finance, and Management',
  'Procurement Officer',
  'Property Custodian',
  'Assistant Property Custodian',
  'Secretary for Internal Auditing',
  'Assistant Secretary for Internal Auditing',
  'Secretary for Evaluation',
  'Undersecretary for Program Evaluation',
  'Undersecretary for Service Evaluation',
  'Assistant Secretary for Evaluation',
  'Secretary for External Affairs',
  'Undersecretary for Communications and Sponsorships',
  'Undersecretary for Linkages and Partnerships',
  'Assistant Secretary for External Affairs',
  'Media and Creatives Director',
  'Media and Creatives Associate Director',
  'Internal Media and Creatives Officer',
  'External Media and Creatives Officer',
  'Secretary for Income Generating Projects and Marketing',
  'Undersecretary for Income Generating Projects',
  'Undersecretary for Marketing',
  'Assistant Secretary for Income Generating Projects and Marketing',
  'Secretary for Planning and Student Monitoring',
  'Undersecretary for Planning',
  'Undersecretary for Student Monitoring',
  'Assistant Secretary for Planning and Student Monitoring',
  'Website Manager',
  'Assistant Website Manager',
  'Vice President',
] as const

export type Position = (typeof positions)[number]

const code = (index: number) => `p${String(index + 1).padStart(2, '0')}`

const stored = positions.map((label, index) => ({ label, value: code(index) }))
const byLabel = new Map<string, string>(
  stored.map((option) => [option.label, option.value]),
)

/** Dropdown and sort order. Vice President sits second without changing stored codes. */
const displayOrder = [
  'President',
  'Vice President',
  ...positions.filter((label) => label !== 'President' && label !== 'Vice President'),
]
export const positionOptions = displayOrder.map((label) => ({ label, value: byLabel.get(label)! }))

const labels = new Map(positionOptions.map((option) => [option.value, option.label]))

export function resolvePosition(position: unknown, other: unknown): string | null {
  if (position === OTHER_POSITION)
    return typeof other === 'string' && other.trim() ? other.trim() : 'Other'
  if (typeof position !== 'string' || !position.trim()) return null
  return labels.get(position) ?? position
}


const rankByLabel = new Map<string, number>(
  positionOptions.map((option, index) => [option.label, index]),
)

/** Known titles rank in dropdown order; Other, legacy text, and empty rank last. */
export function positionRank(value: unknown): number {
  return typeof value === 'string' ? (rankByLabel.get(value) ?? positionOptions.length) : positionOptions.length
}

/** Position order first: President first, Assistant Website Manager last among known titles. */
export function comparePositions(
  a: { position: string | null; personName: string; startDate: string | null },
  b: { position: string | null; personName: string; startDate: string | null },
): number {
  return (
    positionRank(a.position) - positionRank(b.position) ||
    a.personName.localeCompare(b.personName) ||
    (b.startDate ?? '').localeCompare(a.startDate ?? '')
  )
}
