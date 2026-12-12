'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, InputField } from '@/components/forms'
import { Button } from '@/components/ui/button'
import { updateProfileAction } from '@/features/profile/actions'
import { updateProfileSchema, type UpdateProfileData } from '@/features/profile/schema'

export const ProfileForm = ({ defaultName }: { defaultName: string }) => {
    const form = useForm<UpdateProfileData>({
        resolver: zodResolver(updateProfileSchema),
        defaultValues: { name: defaultName },
    })

    const { execute, isPending } = useAction(updateProfileAction, {
        onSuccess: () => toast.success('Profil uložen'),
        onError: ({ error }) => toast.error(error.serverError ?? 'Profil se nepodařilo uložit'),
    })

    return (
        <Form onSubmit={form.handleSubmit(execute)} className="flex flex-col items-start gap-4">
            <div className="w-full max-w-sm">
                <InputField name="name" control={form.control} label="Jméno" autoComplete="name" />
            </div>
            <Button type="submit" disabled={isPending}>
                {isPending ? 'Ukládání…' : 'Uložit'}
            </Button>
        </Form>
    )
}
