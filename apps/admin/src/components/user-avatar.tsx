import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

type UserAvatarProps = {
    name: string
    email: string
    /** Adresa varianty avataru (`users.image`), bez ní iniciály. */
    image?: string | null
    size?: 'sm' | 'md' | 'lg'
}

/** Iniciály ze jména (u pozvánky bez jména z e-mailu). */
const getInitials = (name: string, email: string) =>
    (name.trim() || email)
        .split(/[\s@.]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('')

const SIZE_CLASSES = {
    sm: 'size-7 text-xs',
    md: 'size-8 text-xs',
    lg: 'size-13 text-base',
}

const RADIUS_CLASSES = {
    sm: 'rounded-lg',
    md: 'rounded-lg',
    lg: 'rounded-xl',
}

export const UserAvatar = ({ name, email, image, size = 'md' }: UserAvatarProps) => (
    // Rámeček avataru je pseudo-element s vlastním zaoblením, musí převzít zaoblení avataru.
    <Avatar className={cn('after:rounded-[inherit]', SIZE_CLASSES[size], RADIUS_CLASSES[size])}>
        {image ? <AvatarImage src={image} alt="" className="rounded-[inherit]" /> : ''}
        <AvatarFallback className="rounded-[inherit] text-[length:inherit] font-medium">
            {getInitials(name, email)}
        </AvatarFallback>
    </Avatar>
)
