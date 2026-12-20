'use client'

import { createContext, use, type ReactNode } from 'react'

import { useAction } from 'next-safe-action/hooks'
import { FormProvider, useForm, useFormContext, useFormState } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, FormSubmitButton, InputField } from '@/components/forms'
import { Button } from '@/components/ui/button'
import { updateProfileAction } from '@/features/profile/actions'
import { updateProfileSchema, type UpdateProfileData } from '@/features/profile/schema'

/** Tlačítko Uložit je v hlavičce stránky, mimo formulář, odesílá ho přes atribut `form`. */
const PROFILE_FORM_ID = 'profile-form'

const ProfileFormContext = createContext<{ isPending: boolean; submit: () => void } | null>(null)

const useProfileForm = () => {
    const context = use(ProfileFormContext)

    if (!context) {
        throw new Error('useProfileForm must be used within a ProfileFormProvider')
    }

    return context
}

/** Formulář jména sdílený mezi polem v obsahu a tlačítky v hlavičce stránky. */
export const ProfileFormProvider = ({
    defaultName,
    children,
}: {
    defaultName: string
    children: ReactNode
}) => {
    const form = useForm<UpdateProfileData>({
        resolver: zodResolver(updateProfileSchema),
        defaultValues: { name: defaultName },
    })

    const { execute, isPending } = useAction(updateProfileAction, {
        onSuccess: ({ input }) => {
            // Uložená hodnota je nový výchozí stav, tlačítko Uložit zase zhasne.
            form.reset({ name: input.name.trim() })
            toast.success('Profil uložen')
        },
        onError: ({ error }) => toast.error(error.serverError ?? 'Profil se nepodařilo uložit'),
    })

    const submit = form.handleSubmit(execute)

    return (
        <FormProvider {...form}>
            <ProfileFormContext value={{ isPending, submit }}>{children}</ProfileFormContext>
        </FormProvider>
    )
}

export const ProfileSaveActions = () => {
    const form = useFormContext<UpdateProfileData>()
    const { isPending } = useProfileForm()
    // Odběr přímo, `form.formState` z kontextu by React Compiler zapamatoval a tlačítko by nereagovalo.
    const { isDirty } = useFormState({ control: form.control })

    const handleDiscard = () => form.reset()

    return (
        <div className="flex items-center gap-2">
            {isDirty ? (
                <Button variant="ghost" onClick={handleDiscard} disabled={isPending}>
                    Zahodit
                </Button>
            ) : (
                ''
            )}
            <FormSubmitButton
                form={PROFILE_FORM_ID}
                disabled={!isDirty}
                isBusy={isPending}
                busyLabel="Ukládání…"
            >
                Uložit
            </FormSubmitButton>
        </div>
    )
}

export const ProfileNameField = () => {
    const form = useFormContext<UpdateProfileData>()
    const { submit } = useProfileForm()

    return (
        <Form id={PROFILE_FORM_ID} onSubmit={submit}>
            <InputField name="name" control={form.control} label="Jméno" autoComplete="name" />
        </Form>
    )
}
