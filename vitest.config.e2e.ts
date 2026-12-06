import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import swc from 'unplugin-swc'
import { defineConfig } from 'vitest/config'

if (existsSync('.env.test')) {
	console.log('loading env from .env.test')

	loadEnvFile('.env.test')
}

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		name: 'E2E',
		globals: true,
		// The suites truncate the same test database.
		fileParallelism: false,
		globalSetup: ['test/e2e/setup.e2e.ts'],
		root: './',
		include: ['**/*.e2e-spec.ts'],
		reporters: ['tree'],
	},
	plugins: [
		swc.vite({
			module: { type: 'es6' },
		}),
	],
})
