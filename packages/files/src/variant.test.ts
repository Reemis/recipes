import { describe, expect, it } from 'vitest'

import { getFileUrl } from './url'
import { buildVariantFilename, filenameStem, parseVariantFilename } from './variant'

describe('parseVariantFilename', () => {
    it('přečte všechny druhy transformací a doplní výchozí hodnoty', () => {
        expect(parseVariantFilename('foto.160x160.crop_10_-5_80_110.cover.q80.avif')).toEqual({
            name: 'foto',
            extension: 'avif',
            transforms: {
                width: 160,
                height: 160,
                crop: { x: 10, y: -5, width: 80, height: 110 },
                fit: 'cover',
                quality: 80,
                format: 'avif',
            },
        })
    })

    it('rozměr jen šířky nebo výšky', () => {
        expect(parseVariantFilename('foto.800x.webp').transforms).toEqual({
            width: 800,
            fit: 'inside',
            quality: 85,
            format: 'webp',
        })
        expect(parseVariantFilename('foto.x600.jpg').transforms?.height).toBe(600)
    })

    it('bez transformací je originál, i s tečkami v názvu', () => {
        expect(parseVariantFilename('banner.v2.final.jpg')).toEqual({
            name: 'banner.v2.final',
            transforms: null,
            extension: 'jpg',
        })
        expect(parseVariantFilename('README')).toEqual({
            name: 'README',
            transforms: null,
            extension: '',
        })
    })

    it('název s tečkami před transformacemi zůstane celý', () => {
        const parsed = parseVariantFilename('B.classic hneda.392x.webp')

        expect(parsed.name).toBe('B.classic hneda')
        expect(parsed.transforms?.width).toBe(392)
    })

    it('druh transformace jen jednou, druhý výskyt patří do názvu', () => {
        const parsed = parseVariantFilename('foto.100x100.200x200.webp')

        expect(parsed.name).toBe('foto.100x100')
        expect(parsed.transforms?.width).toBe(200)
    })

    it('kvalita mimo 1 až 100 není transformace', () => {
        expect(parseVariantFilename('foto.q0.webp').transforms).toBeNull()
        expect(parseVariantFilename('foto.q101.webp').transforms).toBeNull()
    })

    it('neznámý formát přípony nahradí výchozí WebP', () => {
        expect(parseVariantFilename('foto.200x.gif').transforms?.format).toBe('webp')
    })
})

describe('buildVariantFilename', () => {
    it('vynechá výchozí fit a kvalitu', () => {
        expect(buildVariantFilename('foto', { width: 160, fit: 'inside', quality: 85 })).toBe(
            'foto.160x.webp',
        )
    })

    it('u PNG kvalitu vynechá', () => {
        expect(buildVariantFilename('foto', { width: 100, quality: 40, format: 'png' })).toBe(
            'foto.100x.png',
        )
    })

    it('je zpětně čitelný přes parseVariantFilename', () => {
        const transforms = {
            width: 256,
            height: 256,
            fit: 'cover',
            quality: 70,
            format: 'jpg',
            crop: { x: 12, y: 0, width: 76, height: 100 },
        } as const
        const parsed = parseVariantFilename(buildVariantFilename('fotka.z.mobilu', transforms))

        expect(parsed.name).toBe('fotka.z.mobilu')
        expect(parsed.transforms).toEqual(transforms)
    })
})

describe('getFileUrl', () => {
    const file = { hashPath: '01/9a/019a2b3c', filename: 'Moje foto.jpg' }

    it('originál a varianta s kódovaným názvem', () => {
        expect(getFileUrl(file)).toBe('/api/files/01/9a/019a2b3c/Moje%20foto.jpg')
        expect(getFileUrl(file, { width: 160, height: 160, fit: 'cover' })).toBe(
            '/api/files/01/9a/019a2b3c/Moje%20foto.160x160.cover.webp',
        )
    })

    it('jen převod formátu je samotná přípona', () => {
        expect(getFileUrl(file, { format: 'avif' })).toBe(
            '/api/files/01/9a/019a2b3c/Moje%20foto.avif',
        )
    })

    it('filenameStem odebere jen poslední příponu', () => {
        expect(filenameStem('foto.v2.jpg')).toBe('foto.v2')
        expect(filenameStem('.bashrc')).toBe('.bashrc')
    })
})
