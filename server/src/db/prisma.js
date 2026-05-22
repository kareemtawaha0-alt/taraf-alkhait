const { PrismaClient } = require('@prisma/client');
const globalForPrisma = global;
const prisma = globalForPrisma.__almokhberPrisma || new PrismaClient({ log: process.env.NODE_ENV === 'development' ? ['warn','error'] : ['error'] });
if (process.env.NODE_ENV !== 'production') globalForPrisma.__almokhberPrisma = prisma;
module.exports = { prisma };
