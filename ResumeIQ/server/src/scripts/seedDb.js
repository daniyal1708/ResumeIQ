const { seedInitialData } = require('../db/seedInitialData');
const db = require('../db/db');

seedInitialData()
  .then(async () => {
    console.log('[Seed] Initial data verified and seeded successfully.');
    await db.close();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed] Failed:', err);
    await db.close();
    process.exit(1);
  });
