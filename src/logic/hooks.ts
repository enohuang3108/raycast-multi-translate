import { useEffect, useState } from 'react'
import { getPreferenceValues, getSelectedText } from '@raycast/api'
import type { LanguageCode } from '../data/languages'
import { readSelection } from './selection'

// preferences won't change at runtime.
export const preferences = getPreferenceValues<Preferences.Translate>()

export const targetLanguages = (() => {
  const pref = getPreferenceValues<Preferences.Translate>()
  const langs = Object.entries(pref)
    .filter(([key]) => key.startsWith('lang'))
    .sort(([key1], [key2]) => key1.localeCompare(key2))
    .map(([_, value]) => value)
    .filter(i => i && i !== 'none')
  return Array.from(new Set(langs)) as LanguageCode[]
})()

/**
 * @param launchText 由 translate-selection 帶進來的文字；有給（含空字串）就不再自己讀
 */
export function useSystemSelection(launchText: string | undefined, onSelection: (text: string) => void) {
  const shouldRead = launchText === undefined && preferences.getSystemSelection
  const [status, setStatus] = useState<'loading' | 'found' | 'missing' | 'disabled'>(() => {
    if (shouldRead)
      return 'loading'
    if (launchText === undefined)
      return 'disabled'
    return launchText ? 'found' : 'missing'
  })

  useEffect(() => {
    if (!shouldRead)
      return

    let isCancelled = false
    readSelection(getSelectedText, () => isCancelled).then((text) => {
      if (isCancelled)
        return
      if (text)
        onSelection(text)
      setStatus(text ? 'found' : 'missing')
    })

    return () => {
      isCancelled = true
    }
  }, [])

  return status
}

export function useDebouncedValue<T>(value: T, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}
