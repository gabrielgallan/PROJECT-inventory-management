import { defineConfig } from 'vitest/config'

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		name: 'UNIT',
		globals: true,
		root: './',
		include: ['**/*.spec.ts'],
		reporters: ['tree'],
	},
})
