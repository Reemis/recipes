'use client'

import { Fragment, useRef, useState, type MouseEvent } from 'react'

import { Lock, X } from 'lucide-react'

import {
    convertValueForOperator,
    createToken,
    filterByLabel,
    getAvailableTokenTypes,
    getOperatorDisplay,
    getValueDisplay,
    isMultiSelectOperator,
    isValuelessOperator,
    PRESENCE_VALUE,
    type Token,
    type TokenConfig,
} from '@/lib/filters'
import { cn } from '@/lib/utils'

import { useFilteredSearch, type TokenSegment } from './context'
import { FilterCombobox } from './filter-combobox'
import { RangeEditor } from './range-editor'

const SEGMENT = 'rounded-sm px-1.5 py-0.5 text-sm'

// Klik nevezme fokus, pole by jinak probliklo.
const keepFocus = (event: MouseEvent) => event.preventDefault()

/** Jeden filtr v poli: typ, operátor a hodnota, každá část jde upravit zvlášť. */
export const FilterToken = ({ token, config }: { token: Token; config: TokenConfig }) => {
    const { configs, tokens, editing, setTokens, setEditing, finishEditing } = useFilteredSearch()
    const [query, setQuery] = useState('')
    const valueRef = useRef<HTMLSpanElement>(null)

    const segment = editing?.tokenId === token.id ? editing.segment : null
    const isTerm = token.type === 'term'
    const isMultiple = isMultiSelectOperator(token.operator)
    const isValueless = isValuelessOperator(config, token.operator)
    const isRangeEditor = config.valueInputType === 'number' || config.valueInputType === 'date'
    const values = [token.value].flat()
    const valueDisplay = getValueDisplay(token, config)

    const edit = (next: TokenSegment) => {
        setQuery('')
        setEditing({ tokenId: token.id, segment: next })
    }
    const update = (changes: Partial<Token>) =>
        setTokens(tokens.map(item => (item.id === token.id ? { ...item, ...changes } : item)))

    const handleRemove = () => {
        setTokens(tokens.filter(item => item.id !== token.id))
        finishEditing()
    }
    const handleEditType = () => edit('type')
    const handleEditOperator = () => edit('operator')
    const handleEditValue = () => edit('value')

    const handleTypeSelect = (type: string) => {
        const nextConfig = configs.find(item => item.type === type)

        if (!nextConfig) {
            return
        }

        update({ ...createToken(nextConfig), id: token.id })
        edit(nextConfig.operators ? 'operator' : 'value')
    }

    const handleOperatorSelect = (operator: string) => {
        if (isValuelessOperator(config, operator)) {
            update({ operator, value: PRESENCE_VALUE })
            finishEditing()

            return
        }

        const value = token.value === PRESENCE_VALUE ? '' : token.value
        // Dvě hodnoty u „mezi“ jsou meze, u ostatních operátorů výběr.
        const isRangeChange = (operator === '><') !== (token.operator === '><')

        update({
            operator,
            value: convertValueForOperator(operator, isRangeChange ? '' : value),
        })
        edit('value')
    }

    const handleValueSelect = (selected: string) => {
        if (!isMultiple) {
            update({ value: selected })
            finishEditing()

            return
        }

        update({
            value: values.includes(selected)
                ? values.filter(value => value !== selected)
                : [...values, selected],
        })
        setQuery('')
    }

    const handleRangeSubmit = (value: string | string[]) => {
        update({ value })
        finishEditing()
    }

    const handleTermChange = (value: string) => update({ value })
    const handleTermTab = () => {
        finishEditing()

        return true
    }
    const handleTypeTab = () => {
        edit(config.operators ? 'operator' : 'value')

        return true
    }
    const handleOperatorTab = () => {
        edit('value')

        return true
    }
    const handleValueTab = () => {
        const text = query.trim()

        if (config.valueInputType === 'text' && text && !values.includes(text)) {
            handleValueSelect(text)
        }

        finishEditing()

        return true
    }
    const handleValueBackspace = () => edit(config.operators ? 'operator' : 'type')

    const getValueItems = () => {
        const items = (config.options ?? []).map(option => ({ ...option, label: option.title }))
        const matching = filterByLabel(items, query, item => item.label)
        const text = query.trim()

        // Volný text: napsaná hodnota je první, ostatní jen napovídají.
        return config.valueInputType === 'text' &&
            text &&
            !matching.some(item => item.value === text)
            ? [{ value: text, label: `„${text}“` }, ...matching]
            : matching
    }

    const renderValue = () => {
        const { renderValue: render, options = [] } = config

        if (!render) {
            return valueDisplay
        }

        return (
            <span className="flex flex-wrap items-center gap-1">
                {values.map(value => {
                    const option = options.find(item => item.value === value)

                    return <Fragment key={value}>{option ? render(option) : value}</Fragment>
                })}
            </span>
        )
    }

    const renderValueSegment = () => {
        if (isValueless) {
            return ''
        }

        if (segment !== 'value' || isRangeEditor) {
            return (
                <span ref={valueRef} className="min-w-0">
                    <button
                        type="button"
                        disabled={token.locked}
                        onClick={handleEditValue}
                        className={cn(
                            SEGMENT,
                            'max-w-full min-w-0 text-left font-medium enabled:cursor-pointer enabled:hover:bg-accent',
                        )}
                    >
                        {renderValue() || '…'}
                    </button>
                    {segment === 'value' ? (
                        <RangeEditor
                            key={token.operator}
                            anchor={valueRef}
                            type={config.valueInputType === 'number' ? 'number' : 'date'}
                            isRange={token.operator === '><'}
                            value={token.value}
                            options={config.options}
                            onSubmit={handleRangeSubmit}
                            onCancel={finishEditing}
                        />
                    ) : (
                        ''
                    )}
                </span>
            )
        }

        return isTerm ? (
            <FilterCombobox
                label={config.title}
                query={values.join(' ')}
                items={[]}
                autoFocus
                className="w-32 px-1.5"
                onQueryChange={handleTermChange}
                onSelect={finishEditing}
                onEscape={finishEditing}
                onTab={handleTermTab}
                onEmptyBackspace={handleRemove}
            />
        ) : (
            <FilterCombobox
                label={`Hodnota filtru ${config.title}`}
                placeholder={valueDisplay || 'Vyberte'}
                query={query}
                items={getValueItems()}
                selectedValues={values}
                isMultiple={isMultiple}
                emptyText={
                    config.valueInputType === 'text'
                        ? 'Napište hodnotu a potvrďte Enterem.'
                        : 'Nic nenalezeno'
                }
                autoFocus
                className="w-36 px-1.5"
                onQueryChange={setQuery}
                onSelect={handleValueSelect}
                onEscape={finishEditing}
                onTab={handleValueTab}
                onEmptyBackspace={handleValueBackspace}
            />
        )
    }

    return (
        <div className="inline-flex max-w-full items-center rounded-sm bg-muted">
            {isTerm ? (
                ''
            ) : segment === 'type' ? (
                <FilterCombobox
                    label="Typ filtru"
                    placeholder={config.title}
                    query={query}
                    items={filterByLabel(
                        getAvailableTokenTypes(
                            configs,
                            tokens.filter(item => item.id !== token.id),
                        ).map(({ type, title, icon }) => ({ value: type, label: title, icon })),
                        query,
                        item => item.label,
                    )}
                    selectedValues={[token.type]}
                    autoFocus
                    className="w-28 px-1.5"
                    onQueryChange={setQuery}
                    onSelect={handleTypeSelect}
                    onEscape={finishEditing}
                    onTab={handleTypeTab}
                    onEmptyBackspace={handleRemove}
                />
            ) : (
                <button
                    type="button"
                    disabled={token.locked}
                    onClick={handleEditType}
                    className={cn(
                        SEGMENT,
                        'shrink-0 text-muted-foreground enabled:cursor-pointer enabled:hover:bg-accent',
                    )}
                >
                    {config.title}
                </button>
            )}

            {config.operators ? (
                segment === 'operator' ? (
                    <FilterCombobox
                        label={`Podmínka filtru ${config.title}`}
                        placeholder={getOperatorDisplay(token.operator, config)}
                        query={query}
                        items={filterByLabel(
                            config.operators.map(({ value, description }) => ({
                                value,
                                label: description,
                            })),
                            query,
                            item => item.label,
                        )}
                        selectedValues={token.operator ? [token.operator] : []}
                        autoFocus
                        className="w-24 px-1.5"
                        onQueryChange={setQuery}
                        onSelect={handleOperatorSelect}
                        onEscape={finishEditing}
                        onTab={handleOperatorTab}
                        onEmptyBackspace={handleEditType}
                    />
                ) : (
                    <button
                        type="button"
                        disabled={token.locked}
                        onClick={handleEditOperator}
                        className={cn(
                            SEGMENT,
                            'shrink-0 text-muted-foreground enabled:cursor-pointer enabled:hover:bg-accent',
                        )}
                    >
                        {getOperatorDisplay(token.operator, config)}
                    </button>
                )
            ) : (
                ''
            )}

            {renderValueSegment()}

            {token.locked ? (
                <Lock
                    className="mx-1.5 size-3 shrink-0 text-muted-foreground"
                    aria-label="Zamčeno"
                />
            ) : (
                <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={handleRemove}
                    aria-label={`Odebrat filtr ${config.title}`}
                    className="shrink-0 cursor-pointer rounded-sm p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                    <X className="size-3" aria-hidden />
                </button>
            )}
        </div>
    )
}
