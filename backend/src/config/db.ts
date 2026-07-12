import mongoose from 'mongoose';
import AllowedTeacher from '../models/AllowedTeacher';

const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/attendance-db';
    const conn = await mongoose.connect(mongoURI);
    console.log(`MongoDB Connected`);

    const emailsToSeed = ['amandehariya632@gmail.com', 'amanofficial2409@gmail.com'];
    const defaultEmail = process.env.EMAIL_USER;
    if (defaultEmail && defaultEmail !== 'mock_user@gmail.com') {
      emailsToSeed.push(defaultEmail);
    }

    for (const email of emailsToSeed) {
      const normalized = email.toLowerCase().trim();
      const exists = await AllowedTeacher.findOne({ email: normalized });
      if (!exists) {
        await AllowedTeacher.create({ email: normalized });
        console.log(`[SEED] Allowed teacher email (${normalized}) seeded into database.`);
      }
    }
  } catch (error: any) {
    console.error(`Database Connection Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
