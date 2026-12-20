import 'react'

declare module 'react' {
    // Rozšíření typu z Reactu jde jen přes `interface`.
    interface CSSProperties {
        '--tag-base'?: string
    }
}
