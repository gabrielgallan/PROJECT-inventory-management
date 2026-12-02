import { INestApplication } from '@nestjs/common'
import supertest from 'supertest'

export abstract class AbstractDSL {
	constructor(
		protected readonly app: INestApplication,
		protected headers: Record<string, string> = {},
	) {}

	protected req() {
		return supertest(this.app.getHttpServer())
	}
}
