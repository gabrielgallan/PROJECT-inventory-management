import { Injectable, OnModuleDestroy } from '@nestjs/common'
import { Redis } from 'ioredis'
import { EnvService } from '../../env/env.service.js'

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
	constructor(env: EnvService) {
		super(env.get('REDIS_URL'), {
			maxRetriesPerRequest: 3,
			connectTimeout: 2000,
			commandTimeout: 1000,
		})

		this.on('error', (err) => {
			console.error(err)
		})
	}

	onModuleDestroy() {
		this.disconnect()
	}
}
