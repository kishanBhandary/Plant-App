import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import plantGuideRoutes from './routes/plantGuideRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';
import authRoutes from './routes/authRoutes.js';

const app = express();
const port = Number(process.env.PORT || 5100);

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'verdant-mobile-companion-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/plant-guide', plantGuideRoutes);
app.use('/api/weather', weatherRoutes);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error.' });
});

app.listen(port, () => {
  console.log(`Verdant companion backend listening on http://localhost:${port}`);
});
