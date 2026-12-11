import { vocative } from 'czech-vocative'

import { siteDate } from '@/lib/date'

const getGreeting = () => {
    const hour = siteDate.now().hours

    if (hour < 9) {
        return 'Dobré ráno'
    }

    if (hour < 12) {
        return 'Dobré dopoledne'
    }

    if (hour < 18) {
        return 'Dobré odpoledne'
    }

    return 'Dobrý večer'
}

/** Pozdrav podle denní doby s křestním jménem v 5. pádě („Dobré ráno, Romane“). */
export const Greeting = ({ name }: { name: string }) => {
    const firstName = vocative(name.split(' ')[0] ?? '')

    return `${getGreeting()}, ${firstName.charAt(0).toUpperCase()}${firstName.slice(1)}`
}
