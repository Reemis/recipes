'use client'

import { useOptimisticAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'

import type { foods } from '@repo/data-access'

import { Switch } from '@/components/ui/switch'
import { setFoodInPantryAction } from '@/features/foods/actions'

/** Přepnutí se ukáže hned, při chybě se vrátí zpět. */
export const PantrySwitch = ({ food }: { food: foods.FoodItem }) => {
    const { execute, optimisticState } = useOptimisticAction(setFoodInPantryAction, {
        currentState: food.inPantry,
        updateFn: (_state, input) => input.inPantry,
        onError: ({ error }) => toast.error(error.serverError ?? 'Spíž se nepodařilo upravit'),
    })

    const handleChange = (inPantry: boolean) => execute({ id: food.id, inPantry })

    return (
        <Switch
            checked={optimisticState}
            onCheckedChange={handleChange}
            aria-label={`${food.name} ve spíži`}
        />
    )
}
