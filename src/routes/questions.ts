import express from 'express';
import prisma from '../services/db.ts';
import { generateQuestions } from '../services/aiGenerator.ts';
import type { QuestionGenerationPayload } from '../types.ts';


const router = express.Router();

router.post('/generate', async (req, res) => {
  const payload = req.body as QuestionGenerationPayload;
  if (!payload.count || payload.count <= 0) {
    return res.status(400).json({ error: 'Count must be a positive number' });
  }

  try {
    const generated = await generateQuestions(payload);
    const drafts = await Promise.all(generated.map((item) => prisma.questionDraft.create({ data: {
      subject: item.subject,
      topic: item.topic,
      syllabus: item.syllabus,
      type: item.type,
      marks: item.marks,
      bloom: item.bloom,
      difficulty: item.difficulty,
      answersRequired: item.answersRequired,
      options: item.options ?? undefined,
      answer: item.answer ?? undefined,
      tags: item.tags?.length ? item.tags : undefined,
      questionText: item.questionText
    }})));
    res.status(201).json(drafts);
  } catch (error: unknown) {
    console.error('Question generation failed:', error);
    res.status(500).json({ error: 'Failed to generate questions' });
  }
});

router.get('/staging', async (req, res) => {
  const drafts = await prisma.questionDraft.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(drafts);
});

router.get('/staging/:id', async (req, res) => {
  const draft = await prisma.questionDraft.findUnique({ where: { id: req.params.id } });
  if (!draft) return res.status(404).json({ error: 'Draft not found' });
  res.json(draft);
});

router.put('/:id', async(req,res)=>{

try{

const existing=
await prisma.questionDraft.findUnique({

where:{
id:req.params.id
}

});

if(!existing){

return res.status(404).json({

error:
'Question not found'

});

}

const updated=
await prisma.questionDraft.update({

where:{
id:req.params.id
},

data:req.body

});

res.json(updated);

}
catch(error){

console.error(error);

res.status(500).json({

error:
'Update failed'

});

}

});

router.delete('/staging/:id', async (req, res) => {
  try {
    const result = await prisma.questionDraft.deleteMany({ where: { id: req.params.id } });
    if (result.count === 0) {
      return res.status(404).json({ error: 'Draft not found' });
    }
    res.status(204).end();
  } catch (error: unknown) {
    console.error('Delete draft failed:', error);
    res.status(500).json({ error: 'Failed to delete draft' });
  }
});

router.post('/staging/:id/regen', async (req, res) => {
  const draft = await prisma.questionDraft.findUnique({ where: { id: req.params.id } });
  if (!draft) return res.status(404).json({ error: 'Draft not found' });

  const regenerated = await generateQuestions({
    subject: draft.subject,
    topic: draft.topic,
    syllabus: draft.syllabus ?? undefined,
    type: draft.type,
    marks: draft.marks ?? undefined,
    bloom: draft.bloom,
    difficulty: draft.difficulty,
    answersRequired: draft.answersRequired,
    count: 1,
    tags: Array.isArray(draft.tags) ? (draft.tags as string[]) : []
  });

  const updated = await prisma.questionDraft.update({
    where: { id: req.params.id },
    data: {
      questionText: regenerated[0].questionText,
      options: regenerated[0].options ?? undefined,
      answer: regenerated[0].answer ?? undefined,
      updatedAt: new Date()
    }
  });

  res.json(updated);
});

router.post('/staging/:id/commit', async (req, res) => {
  const draft = await prisma.questionDraft.findUnique({ where: { id: req.params.id } });
  if (!draft) return res.status(404).json({ error: 'Draft not found' });

  const published = await prisma.question.create({ data: {
    subject: draft.subject,
    topic: draft.topic,
    syllabus: draft.syllabus,
    type: draft.type,
    marks: draft.marks,
    bloom: draft.bloom,
    difficulty: draft.difficulty,
    answersRequired: draft.answersRequired,
    options: draft.options ?? undefined,
    answer: draft.answer ?? undefined,
    tags: Array.isArray(draft.tags) ? (draft.tags as string[]) : undefined,
    questionText: draft.questionText
  }});

  const deleteResult = await prisma.questionDraft.deleteMany({ where: { id: req.params.id } });
  if (deleteResult.count === 0) {
    return res.status(404).json({ error: 'Draft not found while committing' });
  }

  res.status(201).json(published);
});

router.get('/', async (req, res) => {
  const questions = await prisma.question.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(questions);
});

router.get('/:id', async (req, res) => {
  const question = await prisma.question.findUnique({ where: { id: req.params.id } });
  if (!question) return res.status(404).json({ error: 'Question not found' });
  res.json(question);
});

export default router;
