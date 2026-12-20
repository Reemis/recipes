import { useEffect, useRef, useState } from 'react'

const SHOW_DELAY_MS = 500
const MIN_VISIBLE_MS = 200

/**
 * Zpoždění ukazatele čekání („Ukládání…“, načítací kolečko), aby u rychlé akce neproblikl:
 * ukáže se, až akce trvá déle než 500 ms, a pak vydrží aspoň 200 ms.
 *
 * Jen pro zobrazení. Tlačítko zamykat podle skutečného stavu, ať nejde odeslat dvakrát.
 */
export const useDelayedBusy = (isBusy: boolean) => {
    const [isShown, setIsShown] = useState(false)
    const shownAtRef = useRef(0)

    useEffect(() => {
        if (isBusy === isShown) {
            return
        }

        const remainingVisible = shownAtRef.current + MIN_VISIBLE_MS - performance.now()

        const timeout = setTimeout(
            () => {
                shownAtRef.current = performance.now()
                setIsShown(isBusy)
            },
            isBusy ? SHOW_DELAY_MS : Math.max(0, remainingVisible),
        )

        return () => clearTimeout(timeout)
    }, [isBusy, isShown])

    return isShown
}
