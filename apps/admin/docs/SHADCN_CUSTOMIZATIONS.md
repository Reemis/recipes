# Úpravy shadcn/ui komponent

Záznam vlastních úprav komponent v `src/components/ui/`. Při aktualizaci komponenty
(`npx shadcn@latest add <komponenta> -o`) se soubor přepíše a úpravy odsud je potřeba
aplikovat znovu.

Ke každé úpravě: název souboru, co se změnilo a proč, a ukázka kódu.

Styl `base-vega`, Base UI. Záznam je ověřený porovnáním s čistými verzemi z registru shadcn
(12. 12. 2026). Beze změny: `avatar`, `card`, `checkbox`, `field`, `label`, `separator`,
`skeleton`, `sonner`, `table`, `tooltip`.

Anglické texty pro čtečky obrazovky jsou přeložené do češtiny.

## button.tsx

- **`transition-[color,background-color,border-color,box-shadow,translate]`** místo
  `transition-all` (pravidlo projektu: přechod jen na konkrétní vlastnosti).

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

- **Vzhled a struktura jako `dialog.tsx`:** podklad `bg-overlay` bez `backdrop-blur-xs`, obsah
  `overflow-hidden rounded-md` bez vlastního odsazení (místo `gap-6 rounded-xl p-6`) se
  `shadow-dialog`.
- **AlertDialogHeader jako lišta s linkou:** `flex flex-col gap-1 border-b px-4 py-3` místo
  mřížky se zarovnáním na střed. Varianta s `AlertDialogMedia` (ikona v hlavičce) tím není
  podporovaná, aplikace ji nepoužívá.
- **Nová část `AlertDialogBody`** (`flex flex-col gap-4 p-4`): popis a obsah patří sem,
  hlavička nese jen titulek.
- **AlertDialogFooter s linkou:** `border-t px-4 py-2.5` navíc. Tlačítka předávat se `size="sm"`.
- **AlertDialogTitle:** `text-base font-semibold` místo `text-lg font-medium`.

    ```tsx
    <AlertDialogContent>
        <AlertDialogHeader>
            <AlertDialogTitle>…</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogBody>
            <AlertDialogDescription>…</AlertDialogDescription>
        </AlertDialogBody>
        <AlertDialogFooter>…</AlertDialogFooter>
    </AlertDialogContent>
    ```

## dialog.tsx

- **Texty:** skrytý popisek zavíracího tlačítka „Close“ → „Zavřít“ (DialogContent i DialogFooter).
- **Vzhled (ostrý a hustý, podle Stripe):** podklad `bg-overlay` bez `backdrop-blur-xs`, obsah
  `overflow-hidden rounded-md` bez vlastního odsazení (místo `gap-6 rounded-xl p-6`) se
  `shadow-dialog`. Tokeny `--overlay` a `--shadow-dialog` jsou v `globals.css`. Zavírací
  tlačítko `top-1.75 right-1.75` (místo `top-4 right-4`): 32 px tlačítko je tak svisle na
  středu 46 px hlavičky (`py-3` + řádek titulku 22 px) a mezera nahoře i vpravo je stejná.
- **Tři části místo odsazení celého obsahu**, každá s vlastním odsazením:
    - **DialogHeader** jako lišta s linkou: `flex flex-col gap-1 border-b px-4 py-3 pr-12`
      (místo `flex flex-col gap-2`). Nese jen titulek, popis patří do těla.
    - **Nová část `DialogBody`**: `flex flex-col gap-4 p-4`.
    - **DialogFooter** s linkou: `border-t px-4 py-2.5` navíc. Tlačítka se `size="sm"`.
- **DialogTitle:** `text-base leading-snug font-semibold` místo `leading-none font-medium`.

    ```tsx
    <DialogContent>
        <DialogHeader>
            <DialogTitle>…</DialogTitle>
        </DialogHeader>
        <DialogBody>
            <DialogDescription>…</DialogDescription>
            …
        </DialogBody>
        <DialogFooter>…</DialogFooter>
    </DialogContent>
    ```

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
- **Zakázaný SelectTrigger s přerušovaným okrajem a šedým podkladem** jako `input.tsx` místo
  `disabled:opacity-50`.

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
- **SidebarRail:** `transition-[left,right,translate]` místo `transition-all`.
- **SidebarMenuButton:** `transition-[width,height,padding,color,background-color]` (navíc barvy),
  ať se podbarvení při najetí a u aktivní stránky mění plynule.

## switch.tsx

- **`transition-colors`** místo `transition-all`.

## tabs.tsx

- **TabsTrigger:** `transition-[color,background-color,border-color,box-shadow]` místo
  `transition-all`.
