import { Router } from 'express';
import { z } from 'zod';
import { getPlantGuideBySlug, searchPlantGuides } from '../services/plantGuideService.js';

const router = Router();

const searchQuerySchema = z.object({
  q: z.string().max(100).optional().default(''),
  category: z.string().max(60).optional(),
});

router.get('/search', async (req, res, next) => {
  try {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ message: 'Invalid search query.' });
      return;
    }
    const guides = await searchPlantGuides(parsed.data.q, parsed.data.category);
    res.json({ guides });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const guide = await getPlantGuideBySlug(req.params.slug);
    if (!guide) {
      res.status(404).json({ message: 'Plant care guide not found.' });
      return;
    }
    res.json({ guide });
  } catch (err) {
    next(err);
  }
});

export default router;
