import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript'
import importPlugin from 'eslint-plugin-import-x'
import prettierPlugin from 'eslint-plugin-prettier'
import tseslint from 'typescript-eslint'

import nextPlugin from '@next/eslint-plugin-next'

export default tseslint.config(
    {
        ignores: ['**/node_modules/**', '**/.next/**', '**/dist/**', '**/next-env.d.ts'],
    },
    {
        files: ['**/*.{ts,tsx}'],
        extends: [tseslint.configs.recommended, importPlugin.flatConfigs.recommended],
        plugins: {
            prettier: prettierPlugin,
        },
        languageOptions: {
            parserOptions: {
                projectService: true,
            },
        },
        settings: {
            'import-x/resolver-next': [
                createTypeScriptImportResolver({
                    project: ['apps/*/tsconfig.json', 'packages/*/tsconfig.json'],
                }),
            ],
        },
        rules: {
            'prettier/prettier': 'warn',
            'import-x/no-unresolved': 'off',
            'import-x/no-default-export': 'warn',
            '@typescript-eslint/no-unused-vars': [
                'warn',
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                    destructuredArrayIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_',
                },
            ],
            '@typescript-eslint/no-deprecated': 'warn',
            '@typescript-eslint/consistent-type-imports': [
                'warn',
                { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
            ],
        },
    },
    {
        files: ['apps/*/**/*.{ts,tsx}'],
        plugins: {
            '@next/next': nextPlugin,
        },
        rules: {
            ...nextPlugin.configs.recommended.rules,
            ...nextPlugin.configs['core-web-vitals'].rules,
            '@next/next/no-html-link-for-pages': 'off',
        },
    },
    {
        // Next.js vyžaduje default export u speciálních souborů App Routeru a configu.
        files: [
            'apps/*/src/app/**/{page,layout,default,error,global-error,loading,not-found,template}.tsx',
            'apps/*/src/app/{robots,sitemap}.ts',
            'apps/*/src/proxy.ts',
            'apps/*/src/instrumentation.ts',
            'apps/*/next.config.ts',
            // Náhled react-email (`pnpm email:dev`) čte šablony z default exportu.
            'packages/email/src/templates/**/*.tsx',
        ],
        rules: {
            'import-x/no-default-export': 'off',
        },
    },
)
