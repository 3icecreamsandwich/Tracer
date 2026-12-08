import Atom from '@lucide/vue/dist/esm/icons/atom.mjs'
import CodeXml from '@lucide/vue/dist/esm/icons/code-xml.mjs'
import Dna from '@lucide/vue/dist/esm/icons/dna.mjs'
import FlaskConical from '@lucide/vue/dist/esm/icons/flask-conical.mjs'
import Languages from '@lucide/vue/dist/esm/icons/languages.mjs'
import Palette from '@lucide/vue/dist/esm/icons/palette.mjs'
import PlayingCardsFan from '@lucide/vue/dist/esm/icons/playing-cards-fan.mjs'
import Radical from '@lucide/vue/dist/esm/icons/radical.mjs'
import RotateCcwClock from '@lucide/vue/dist/esm/icons/rotate-ccw-clock.mjs'

const iconsByKey = {
  default: PlayingCardsFan,
  arts: Palette,
  biology: Dna,
  coding: CodeXml,
  history: RotateCcwClock,
  language: Languages,
  math: Radical,
  physics: Atom,
  science: FlaskConical,
}

const toneColors = {
  original: { color: '#ea580c', backgroundColor: '#ffedd5' },
  red: { color: '#e11d48', backgroundColor: '#ffe4e6' },
  gold: { color: '#ca8a04', backgroundColor: '#fef3c7' },
  green: { color: '#16a34a', backgroundColor: '#dcfce7' },
  blue: { color: '#2563eb', backgroundColor: '#dbeafe' },
  purple: { color: '#7c3aed', backgroundColor: '#ede9fe' },
}

export type SetIconKey = keyof typeof iconsByKey
export type SetIconTone = keyof typeof toneColors

export function setIconComponent(key: string | null | undefined) {
  return iconsByKey[normalizeSetIconKey(key)]
}

export function normalizeSetIconKey(key: string | null | undefined): SetIconKey {
  return key && Object.hasOwn(iconsByKey, key) ? key as SetIconKey : 'default'
}

export function normalizeSetIconTone(tone: string | null | undefined): SetIconTone {
  return tone && Object.hasOwn(toneColors, tone) ? tone as SetIconTone : 'original'
}

export function setIconToneStyle(tone: string | null | undefined) {
  return toneColors[normalizeSetIconTone(tone)]
}
