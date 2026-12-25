import { createAvatar } from '@dicebear/core'
import * as identicon from '@dicebear/identicon'
import * as rings from '@dicebear/rings'
import * as thumbs from '@dicebear/thumbs'
import * as initials from '@dicebear/initials'
import * as shapes from '@dicebear/shapes'

// Stored color indices are stable. Each palette pairs a pastel with ink and an accent.
export const colors = [
  ['Periwinkle', 'e7eaff', '45388c', '9694ec'],
  ['Sky', 'dcefff', '20547d', '77b7eb'],
  ['Mint', 'e3f2db', '305c36', '87c596'],
  ['Butter', 'fff5c4', '6b5000', 'efbd51'],
  ['Blush', 'fce7e5', '913d51', 'ef919c'],
  ['Peach', 'ffe8d7', '894100', 'f4ac60'],
] as const

const styles = ['Shapes', 'Rings', 'Identicon', 'Thumbs'] as const

export function avatarStyle(design: number) {
  return styles[Math.floor((design - 1) / 3)]
}

export function parseAvatar(path?: string | null) {
  const match = /^dicebear:([0-9]|1[0-2]):([0-5])$/.exec(path ?? '')
  return { design: Number(match?.[1] ?? 0), color: Number(match?.[2] ?? 0) }
}

export function avatarImage(name: string, path?: string | null) {
  const { design, color } = parseAvatar(path)
  const [, background, ink, accent] = colors[color]!
  const options = { seed: 'tracer-' + design, backgroundColor: [background] }
  switch (avatarStyle(design)) {
    case 'Shapes':
      return createAvatar(shapes, {
        ...options, shape1Color: [ink], shape2Color: [accent], shape3Color: ['ffffff'],
      }).toDataUri()
    case 'Rings':
      return createAvatar(rings, { ...options, ringColor: [ink], scale: 80 }).toDataUri()
    case 'Identicon':
      return createAvatar(identicon, { ...options, rowColor: [ink], scale: 66 }).toDataUri()
    case 'Thumbs':
      return createAvatar(thumbs, {
        ...options, shapeColor: [accent], eyesColor: [ink], mouthColor: [ink],
      }).toDataUri()
    default:
      return createAvatar(initials, {
        ...options, seed: /\p{L}/u.test(name) ? name : 'U', textColor: [ink], fontWeight: 600,
      }).toDataUri()
  }
}
