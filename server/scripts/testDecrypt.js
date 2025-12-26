const { sequelize } = require('../config/db');
const { decrypt } = require('../utils/encrypt');

async function test() {
  try {
    const [results] = await sequelize.query(
      "SELECT id, user_label, encrypted_password FROM credential_users"
    );
    
    console.log('\nTesting password decryption for all users:\n');
    
    for (const row of results) {
      console.log(`User: ${row.user_label} (${row.id})`);
      console.log(`  Encrypted: ${row.encrypted_password}`);
      const decrypted = decrypt(row.encrypted_password);
      console.log(`  Decrypted: ${decrypted || 'FAILED'}`);
      console.log('');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

test();








