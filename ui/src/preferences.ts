/** Las preferencias en marcha: se leen al abrir y cada cambio se recuerda. */
import { create } from 'zustand'
import { DEFAULTS, parsePreferences, type Preferences } from './model/preferences'

const KEY = 'preferences'

export const usePrefs = create<Preferences>()(() => parsePreferences(localStorage.getItem(KEY)))

export function setPref<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
  usePrefs.setState({ [key]: value, ...(key === 'aiControl' ? { aiChosen: true } : {}) } as Pick<Preferences, K>)
  localStorage.setItem(KEY, JSON.stringify(usePrefs.getState()))
}

export function resetPrefs(): void {
  localStorage.removeItem(KEY)
  usePrefs.setState(DEFAULTS)
}
