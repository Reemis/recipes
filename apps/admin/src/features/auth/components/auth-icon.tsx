import type { LucideIcon } from 'lucide-react'

export const AuthIcon = ({ icon: Icon }: { icon: LucideIcon }) => (
    <div className="from-brand to-brand-dark shadow-brand/20 mb-6 flex size-16 items-center justify-center rounded-2xl bg-linear-to-br shadow-lg">
        <Icon className="size-8 text-white" />
    </div>
)
