import { useCallback, useSyncExternalStore } from 'react'

/**
 * Sleduje CSS media query a vrací, jestli aktuálně platí.
 *
 * Staví na `useSyncExternalStore`, takže je bezpečný v concurrent renderu (žádný tearing)
 * a nezpůsobí nesoulad při hydrataci: během SSR i hydratace vrací `initialValue`, na skutečný
 * stav přepne až po připojení v prohlížeči.
 *
 * @param query CSS media query, např. `Media.mediumDown`
 * @param initialValue hodnota pro SSR a hydrataci
 */
export const useMediaQuery = (query: string, initialValue = false) => {
    // `useCallback`, ne spoléhání na React Compiler: balíček se kompiluje v aplikaci, která ho
    // používá, a nová funkce `subscribe` při každém renderu by znovu přihlašovala posluchač.
    const subscribe = useCallback(
        (onStoreChange: () => void) => {
            if (typeof window === 'undefined' || !('matchMedia' in window)) {
                return () => {}
            }

            const mediaQuery = window.matchMedia(query)

            mediaQuery.addEventListener('change', onStoreChange)

            return () => mediaQuery.removeEventListener('change', onStoreChange)
        },
        [query],
    )

    const getSnapshot = () => {
        if (typeof window === 'undefined' || !('matchMedia' in window)) {
            return initialValue
        }

        return window.matchMedia(query).matches
    }

    return useSyncExternalStore(subscribe, getSnapshot, () => initialValue)
}
