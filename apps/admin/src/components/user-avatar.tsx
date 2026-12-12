import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

type UserAvatarProps = {
    name: string
    email: string
    size?: 'sm' | 'md'
}

/** Iniciály ze jména (u pozvánky bez jména z e-mailu). */
const getInitials = (name: string, email: string) =>
    (name.trim() || email)
        .split(/[\s@.]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('')

export const UserAvatar = ({ name, email, size = 'md' }: UserAvatarProps) => (
    <Avatar className={cn('rounded-lg', size === 'sm' ? 'size-7' : 'size-8')}>
        <AvatarFallback className="rounded-lg text-xs">{getInitials(name, email)}</AvatarFallback>
    </Avatar>
)
