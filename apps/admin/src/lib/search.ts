/** Text pro hledání bez ohledu na diakritiku a velikost písmen. */
export const toSearchText = (value: string) =>
    value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
