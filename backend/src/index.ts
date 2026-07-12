import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import passport from 'passport';
import swaggerUi from 'swagger-ui-express';
import path from 'path';

dotenv.config();

import connectDB from './config/db';
import configurePassport from './config/passport';

import initWorkers from './workers/reminder.worker';

import authRoutes from './routes/auth.routes';
import meetingRoutes from './routes/meeting.routes';
import attendanceRoutes from './routes/attendance.routes';
import dashboardRoutes from './routes/dashboard.routes';
import userRoutes from './routes/user.routes';

import swaggerDocument from './docs/swagger.json';

const app: Express = express();
const PORT = process.env.PORT || 5000;

connectDB();

configurePassport();

initWorkers();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

app.use('/api/auth', authRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/dashboards', dashboardRoutes);
app.use('/api/users', userRoutes);

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'AMS API Server is running healthily.',
    timestamp: new Date(),
  });
});

app.use((req: Request, res: Response, next: NextFunction) => {
  res.status(404).json({
    success: false,
    message: 'Requested API endpoint does not exist.',
  });
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error.',
  });
});

app.listen(PORT, () => {
  
  
});

export default app;
