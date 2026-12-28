import { Router } from 'express';
import { z } from 'zod';
import { getWeatherCareAdvice } from '../services/weatherService.js';

const router = Router();

const weatherQuerySchema = z.object({
  city: z.string().trim().min(1, 'City is required').max(80),
});

router.get('/care-advice', async (req, res, next) => {
  try {
    const parsed = weatherQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? 'Invalid city.' });
      return;
    }
    const advice = await getWeatherCareAdvice(parsed.data.city);
    res.json({ advice });
  } catch (err) {
    next(err);
  }
});

export default router;
