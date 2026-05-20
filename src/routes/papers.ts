import express from 'express';
import { createTemplate, exportPaper, generatePaperVariants, getTemplateCandidates, listTemplates } from '../services/paperService.ts';

const router = express.Router();

router.post('/', async (req, res) => {
  const template = await createTemplate(req.body);
  res.status(201).json(template);
});

router.get('/', async (req, res) => {
  const templates = await listTemplates();
  res.json(templates);
});

router.get('/:id/candidates', async (req, res) => {
  try {
    const candidates = await getTemplateCandidates(req.params.id);
    res.json(candidates);
  } catch (error) {
    res.status(404).json({ error: (error as Error).message });
  }
});

router.post('/:id/export', async (req, res) => {
  try {
    const payload = req.body as { selections: Array<{ sectionId: string; questionIds: string[] }> };
    const paper = await exportPaper(req.params.id, payload.selections || []);
    res.status(201).json(paper);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

router.post('/:id/variants', async (req, res) => {
  try {
    const { variants } = req.body;
    const count = typeof variants === 'number' && variants > 0 ? variants : 3;
    const generated = await generatePaperVariants(req.params.id, count);
    res.status(201).json(generated);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

export default router;
