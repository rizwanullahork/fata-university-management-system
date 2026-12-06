import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seedData.js';

dotenv.config();

async function run() {
  const force = process.argv.includes('--force');
  await connectDB();
  const result = await seedDatabase({ force });
  console.log(result.seeded ? 'Database seeded successfully.' : 'Database already seeded (use --force to reset).');
  await disconnectDB();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
