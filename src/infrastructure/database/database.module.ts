import { Module } from '@nestjs/common'
import { UnitOfWork } from '../../common/application/unit-of-work.js'
import { EnvModule } from '../env/env.module.js'
import { PrismaService } from './prisma/prisma.service.js'
import { PrismaUnitOfWork } from './prisma/prisma.unit-of-work.js'
import { TransactionContext } from './prisma/transaction-context.js'

@Module({
	imports: [EnvModule],
	providers: [
		PrismaService,
		TransactionContext,
		{
			provide: UnitOfWork,
			useClass: PrismaUnitOfWork,
		},
	],
	exports: [PrismaService, TransactionContext, UnitOfWork],
})
export class DatabaseModule {}
