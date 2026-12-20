import type { ChangeEvent } from 'react'

import { Search } from 'lucide-react'

import type { FoodGroup } from '@repo/db/schema'

import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { FOOD_GROUP_OPTIONS } from '@/features/foods/constants'

export type GroupFilter = FoodGroup | 'all'

const OPTIONS: { value: GroupFilter; label: string }[] = [
    { value: 'all', label: 'Všechny skupiny' },
    ...FOOD_GROUP_OPTIONS,
]

type FoodFilterProps = {
    search: string
    group: GroupFilter
    onSearchChange: (search: string) => void
    onGroupChange: (group: GroupFilter) => void
}

export const FoodFilter = ({ search, group, onSearchChange, onGroupChange }: FoodFilterProps) => {
    const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) =>
        onSearchChange(event.target.value)
    const handleGroupChange = (value: GroupFilter | null) => onGroupChange(value ?? 'all')

    return (
        <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative sm:w-72">
                <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                />
                <Input
                    type="search"
                    value={search}
                    onChange={handleSearchChange}
                    placeholder="Hledat surovinu"
                    aria-label="Hledat surovinu"
                    className="pl-8"
                />
            </div>
            <Select items={OPTIONS} value={group} onValueChange={handleGroupChange}>
                <SelectTrigger className="w-full sm:w-60" aria-label="Skupina">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {OPTIONS.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    )
}
