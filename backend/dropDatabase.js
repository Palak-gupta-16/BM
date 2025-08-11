require('dotenv').config();
const mongoose = require('mongoose');

const dropDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');

    await mongoose.connection.db.dropDatabase();
    console.log('🗑️ Database "mydb" dropped successfully');

    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  } catch (err) {
    console.error('Error dropping database:', err.message);
    process.exit(1);
  }
};

dropDatabase();
