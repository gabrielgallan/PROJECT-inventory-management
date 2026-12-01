import z from 'zod'

export const envSchema = z.object({
	NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
	PORT: z.coerce.number().default(3000),
	CORS_ORIGINS: z.string().default('*'),
	DATABASE_URL: z.url(),
})

export type Env = z.infer<typeof envSchema>
