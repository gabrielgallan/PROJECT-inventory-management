import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service.js'

export const databaseTestsHelper = {
	cleanupDatabase,
}

async function cleanupDatabase(prisma: PrismaService) {
	await prisma.$executeRaw`
		TRUNCATE TABLE products, stocks, stocks_mevements
		RESTART IDENTITY CASCADE
	`
}
