# Úpravy shadcn/ui komponent

Záznam vlastních úprav komponent v `src/components/ui/`. Při aktualizaci komponenty
(`npx shadcn@latest add <komponenta> -o`) se soubor přepíše a úpravy odsud je potřeba
aplikovat znovu.

Ke každé úpravě: název souboru, co se změnilo a proč, a ukázka kódu.

Styl `base-vega`, Base UI.

Anglické texty pro čtečky obrazovky jsou přeložené do češtiny.

## alert.tsx

- **Varianty `success`, `warning`, `info`** a **`destructive` s tónovaným podkladem** místo
  bílé karty s červeným textem. Barvy `--{tón}`, `--{tón}-bg` a `--{tón}-text` jsou
  v `globals.css` (světlý i tmavý režim).

    ```ts
    destructive: 'border-transparent bg-destructive-bg text-destructive-text *:data-[slot=alert-description]:text-current',
    success: 'border-transparent bg-success-bg text-success-text *:data-[slot=alert-description]:text-current',
    warning: 'border-transparent bg-warning-bg text-warning-text *:data-[slot=alert-description]:text-current',
    info: 'border-transparent bg-info-bg text-info-text *:data-[slot=alert-description]:text-current',
    ```

## badge.tsx

- **Hranatější rohy `rounded-sm`** (6 px) místo pilulky `rounded-4xl`, štítky stavů v tabulkách.
- **`transition-colors`** místo `transition-all`.

- **Varianty `success`, `warning`, `info`** s tónovanými barvami z `globals.css`, jako u `Alert`
  (stavy ve výpisu uživatelů).

    ```ts
    success: 'bg-success-bg text-success-text',
    warning: 'bg-warning-bg text-warning-text',
    info: 'bg-info-bg text-info-text',
    ```

## alert-dialog.tsx

- **Vzhled jako `dialog.tsx`:** podklad `bg-overlay` bez rozmazání, obsah `rounded-md p-4 gap-4`
  se `shadow-dialog`, titulek `text-base font-semibold`, AlertDialogFooter s linkou
  (`-mx-4 -mb-4 mt-1 border-t px-4 py-2.5`). Tlačítka v patičce předávat se `size="sm"`.

## dialog.tsx

- **DialogContent a DialogFooter:** texty zavíracího tlačítka „Close“ → „Zavřít“.
- **Vzhled (ostrý a hustý, podle Stripe):** podklad `bg-overlay` bez rozmazání, obsah
  `rounded-md p-4 gap-4` se `shadow-dialog` (tokeny `--overlay` a `--shadow-dialog` v `globals.css`),
  zavírací tlačítko `top-2.5 right-2.5`, hlavička `gap-1.5 pr-8`, titulek `text-base font-semibold`.
- **DialogFooter s linkou:** `-mx-4 -mb-4 mt-1 border-t px-4 py-2.5` (přes celou šířku, odsazení
  musí odpovídat `p-4` obsahu). Tlačítka v patičce se `size="sm"`.

## dropdown-menu.tsx

- **Položky s `cursor-pointer`** místo `cursor-default` (DropdownMenuItem, SubTrigger,
  CheckboxItem, RadioItem). Globální `cursor: pointer` pro tlačítka v `globals.css` by třída
  `cursor-default` přebila.

## input.tsx

- **Zakázané pole s přerušovaným okrajem a šedým podkladem** místo zprůhlednění:
  `disabled:border-dashed disabled:bg-muted/60
  disabled:text-muted-foreground dark:disabled:bg-input/50` místo `disabled:opacity-50`.

## select.tsx

- **SelectItem s `cursor-pointer`** místo `cursor-default`, stejně jako položky nabídky.
- **Zakázaný SelectTrigger s přerušovaným okrajem a šedým podkladem** jako `input.tsx` místo `disabled:opacity-50`.

## sheet.tsx

- **SheetContent:** skrytý popisek zavíracího tlačítka „Close“ → „Zavřít“.

## sidebar.tsx

- **Sidebar (mobilní panel):** skrytý nadpis „Sidebar“ → „Menu“, popis „Displays the mobile
  sidebar.“ → „Hlavní navigace administrace.“
- **SidebarProvider:** místo `useIsMobile` z `hooks/use-mobile.ts` (shadcn, pevně 768 px, stav
  přes `useEffect`) `useMediaQuery(Media.mdDown)` z `@repo/hooks`.
  Soubor `use-mobile.ts` je smazaný, `shadcn add sidebar` ho při aktualizaci založí znovu.

    ```ts
    import { useMediaQuery } from '@repo/hooks'

    import { Media } from '@/constants/media'

    const isMobile = useMediaQuery(Media.mdDown)
    ```

- **SidebarTrigger:** skrytý popisek „Toggle Sidebar“ → „Přepnout menu“.
- **SidebarRail:** `aria-label` a `title` „Toggle Sidebar“ → „Přepnout menu“.
