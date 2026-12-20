import { useState } from 'react'

import { useDelayedBusy } from './useDelayedBusy'

/**
 * Stav k zobrazení, když je jeden ze stavů čekací (`busyStatus`): ten se ukáže se zpožděním
 * podle `useDelayedBusy`, do té doby platí poslední stav před čekáním.
 */
export const useDelayedStatus = <Status extends string>(
    status: Status,
    busyStatus?: Status,
): Status => {
    const [settledStatus, setSettledStatus] = useState(status)
    const isBusy = busyStatus !== undefined && status === busyStatus
    const isBusyShown = useDelayedBusy(isBusy)

    // Při vykreslení, ne v efektu: stav před čekáním musí být k dispozici hned.
    if (!isBusy && status !== settledStatus) {
        setSettledStatus(status)
    }

    if (isBusyShown && busyStatus !== undefined) {
        return busyStatus
    }

    return isBusy ? settledStatus : status
}
