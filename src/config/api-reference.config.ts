import type { INestApplication } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { apiReference } from '@scalar/nestjs-api-reference'
import { cleanupOpenApiDoc } from 'nestjs-zod'

export const configureApiReference = (app: INestApplication): void => {
	const config = new DocumentBuilder()
		.setTitle('Inventory Management API')
		.setVersion('1.0')
		// .addBearerAuth({
		// 	type: 'http',
		// 	scheme: 'bearer',
		// 	bearerFormat: 'JWT',
		// 	description: 'TeamDrop access token (15 minutes)',
		// })
		.setLicense('MIT', 'https://opensource.org/licenses/MIT')
		.addTag('Products', 'Endpoints for products management')
		.build()

	const document = cleanupOpenApiDoc(SwaggerModule.createDocument(app, config))

	app.use(
		'/reference',
		apiReference({
			content: document,
			layout: 'classic',
			theme: 'elysiajs',
			metaData: {
				title: 'IMS API Reference',
			},
			defaultOpenAllTags: true,
		}),
	)
}
