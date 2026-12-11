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
