import { Logger } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { NestExpressApplication } from '@nestjs/platform-express'
import { AppModule } from './app.module.js'
import { EnvService } from './infrastructure/env/env.service.js'
import { configureApiReference } from './infrastructure/http/config/api-reference.config.js'

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule)

	const env = app.get(EnvService)
	const logger = new Logger('InventoryService')
	const port = env.get('PORT')

	app.enableCors({
		origin: (origin, callback) => {
			if (!origin) return callback(null, true)

			const allowedOrigins = env.get('CORS_ORIGINS').split(',')

			if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
				callback(null, true)
			} else {
				callback(new Error('Not allowed by CORS'))
			}
		},
		methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
		credentials: true,
		maxAge: 86400,
	})

	configureApiReference(app)

	app
		.listen(port)
		.then(() => logger.log(`HTTP server running on http://localhost:${port}`))
}
bootstrap()
