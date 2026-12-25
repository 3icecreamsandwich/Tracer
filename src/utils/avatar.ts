import { createAvatar } from '@dicebear/core'
import * as initials from '@dicebear/initials'
import * as shapes from '@dicebear/shapes'

export const colors = [
  ['Indigo', '5146ba'], ['Ocean', '0369a1'], ['Teal', '047857'],
  ['Amber', 'b45309'], ['Rose', 'be2955'], ['Plum', '9234a1'],
] as const

export function parseAvatar(path?: string | null) {
  const match = /^dicebear:([0-9]|1[0-2]):([0-5])$/.exec(path ?? '')
  return { design: Number(match?.[1] ?? 0), color: Number(match?.[2] ?? 0) }
}

export function avatarImage(name: string, path?: string | null) {
  const { design, color } = parseAvatar(path)
  const backgroundColor = [colors[color]![1]]
  return design
    ? createAvatar(shapes, {
        seed: 'tracer-' + design, backgroundColor,
        shape1Color: ['ffffff'], shape2Color: ['ffda85'], shape3Color: ['98eff0'],
      }).toDataUri()
    : createAvatar(initials, {
        seed: /\p{L}/u.test(name) ? name : 'U', backgroundColor, fontWeight: 600,
      }).toDataUri()
}
