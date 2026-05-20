import prisma from './db.ts';
import type { PaperVariant } from '@prisma/client';
import type { PaperTemplatePayload } from '../types.ts';

export async function createTemplate(payload: PaperTemplatePayload) {
  const template = await prisma.paperTemplate.create({
    data: {
      title: payload.title,
      description: payload.description,
      sections: {
        create: payload.sections.map((section) => ({
          header: section.header,
          answerAny: section.answerAny,
          totalQuestions: section.totalQuestions,
          marksPerQuestion: section.marksPerQuestion,
          criteria: section.criteria ?? {}
        }))
      }
    },
    include: { sections: true }
  });

  return template;
}

export async function listTemplates() {
  return prisma.paperTemplate.findMany({ include: { sections: true, variants: true } });
}

export async function getTemplateCandidates(templateId: string) {
  const template = await prisma.paperTemplate.findUnique({
    where: { id: templateId },
    include: { sections: true }
  });

  if (!template) {
    throw new Error('Paper template not found');
  }

  const sectionsWithCandidates = await Promise.all(
    template.sections.map(async (section) => {
      const criteria = (section.criteria ?? {}) as Record<string, unknown>;
      const questions = await buildPublishedQuestionPool(criteria);

      return {
        sectionId: section.id,
        header: section.header,
        answerAny: section.answerAny,
        totalQuestions: section.totalQuestions,
        marksPerQuestion: section.marksPerQuestion,
        criteria: section.criteria,
        questions: questions.slice(0, 50)
      };
    })
  );

  return {
    id: template.id,
    title: template.title,
    description: template.description,
    sections: sectionsWithCandidates
  };
}

export async function exportPaper(
  templateId: string,
  selections: Array<{ sectionId: string; questionIds: string[] }>
) {
  const template = await prisma.paperTemplate.findUnique({
    where: { id: templateId },
    include: { sections: true }
  });

  if (!template) {
    throw new Error('Paper template not found');
  }

  const sectionMap = new Map(template.sections.map((section) => [section.id, section]));
  const selectedIds: string[] = [];

  for (const selection of selections) {
    const section = sectionMap.get(selection.sectionId);
    if (!section) {
      throw new Error(`Unknown section id: ${selection.sectionId}`);
    }

    if (selection.questionIds.length !== section.totalQuestions) {
      throw new Error(`Section ${section.header} requires exactly ${section.totalQuestions} questions`);
    }

    selectedIds.push(...selection.questionIds);
  }

  const uniqueIds = new Set(selectedIds);
  if (uniqueIds.size !== selectedIds.length) {
    throw new Error('Each selected question must be unique across sections');
  }

  const questions = await prisma.question.findMany({ where: { id: { in: Array.from(uniqueIds) } } });
  if (questions.length !== uniqueIds.size) {
    throw new Error('One or more selected questions were not found in the published bank');
  }

  const questionMap = new Map(questions.map((question) => [question.id, question]));
  return {
    title: template.title,
    description: template.description,
    sections: selections.map((selection) => {
      const section = sectionMap.get(selection.sectionId)!;
      return {
        header: section.header,
        answerAny: section.answerAny,
        totalQuestions: section.totalQuestions,
        marksPerQuestion: section.marksPerQuestion,
        questions: selection.questionIds.map((id) => questionMap.get(id)!)
      };
    })
  };
}

export async function generatePaperVariants(
  templateId: string,
  variants = 3
): Promise<PaperVariant[]> {
  const template = await prisma.paperTemplate.findUnique({
    where: { id: templateId },
    include: { sections: true }
  });

  if (!template) {
    throw new Error('Paper template not found');
  }

  const result: PaperVariant[] = [];

  for (let index = 1; index <= variants; index += 1) {
    const questionIds: string[] = [];

    for (const section of template.sections) {
      const criteria = (section.criteria ?? {}) as Record<string, unknown>;
      const pool = await buildQuestionPool(criteria);
      const shuffled = shuffle(pool);
      const selected = shuffled.slice(0, section.totalQuestions).map((question) => question.id);

      if (selected.length < section.totalQuestions) {
        throw new Error(`Not enough questions available for section ${section.header}`);
      }

      questionIds.push(...selected);
    }

    const variant = await prisma.paperVariant.create({
      data: {
        templateId: template.id,
        variantNumber: index,
        questionIds
      }
    });

    result.push(variant);
  }

  return result;
}

function shuffle<T>(items: T[]) {
  const array = [...items];

  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

async function buildQuestionPool(criteria: Record<string, unknown>) {
  const filters: Record<string, string> = {};

  if (criteria.subject) filters.subject = String(criteria.subject);
  if (criteria.topic) filters.topic = String(criteria.topic);
  if (criteria.type) filters.type = String(criteria.type);
  if (criteria.difficulty) filters.difficulty = String(criteria.difficulty);
  if (criteria.bloom) filters.bloom = String(criteria.bloom);

  const publishedQuestions = await prisma.question.findMany({ where: filters });
  const draftQuestions = await prisma.questionDraft.findMany({ where: filters });
  const exactPool = [...publishedQuestions, ...draftQuestions];

  if (exactPool.length > 0) {
    return exactPool;
  }

  const relaxedFilters: Record<string, string> = {};
  if (criteria.subject) relaxedFilters.subject = String(criteria.subject);
  if (criteria.topic) relaxedFilters.topic = String(criteria.topic);

  if (Object.keys(relaxedFilters).length > 0) {
    const relaxedPublished = await prisma.question.findMany({ where: relaxedFilters });
    const relaxedDrafts = await prisma.questionDraft.findMany({ where: relaxedFilters });
    const relaxedPool = [...relaxedPublished, ...relaxedDrafts];

    if (relaxedPool.length > 0) {
      return relaxedPool;
    }
  }

  const allPublished = await prisma.question.findMany();
  const allDrafts = await prisma.questionDraft.findMany();

  return [...allPublished, ...allDrafts];
}

async function buildPublishedQuestionPool(criteria: Record<string, unknown>) {
  const filters: Record<string, string> = {};

  if (criteria.subject) filters.subject = String(criteria.subject);
  if (criteria.topic) filters.topic = String(criteria.topic);
  if (criteria.type) filters.type = String(criteria.type);
  if (criteria.difficulty) filters.difficulty = String(criteria.difficulty);
  if (criteria.bloom) filters.bloom = String(criteria.bloom);

  const exactPool = await prisma.question.findMany({
    where: filters,
    orderBy: { updatedAt: 'desc' },
    take: 50
  });

  if (exactPool.length > 0) {
    return exactPool;
  }

  const relaxedFilters: Record<string, string> = {};
  if (criteria.subject) relaxedFilters.subject = String(criteria.subject);
  if (criteria.topic) relaxedFilters.topic = String(criteria.topic);

  if (Object.keys(relaxedFilters).length > 0) {
    const relaxedPool = await prisma.question.findMany({
      where: relaxedFilters,
      orderBy: { updatedAt: 'desc' },
      take: 50
    });

    if (relaxedPool.length > 0) {
      return relaxedPool;
    }
  }

  return prisma.question.findMany({ orderBy: { updatedAt: 'desc' }, take: 50 });
}
