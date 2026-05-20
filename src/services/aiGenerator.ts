import axios from 'axios';
import { config } from '../config.ts';
import type {
  QuestionGenerationPayload,
  QuestionDraftInput
} from '../types.ts';

export async function generateQuestions(
  payload: QuestionGenerationPayload
): Promise<QuestionDraftInput[]> {

  if (config.ollamaApiUrl) {

    try {

      const prompt = buildPrompt(payload);

      const response = await axios.post(
        `${config.ollamaApiUrl.replace(/\/$/, '')}/api/generate`,
        {
          model: config.ollamaModel,
          prompt,
          stream: false
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      const rawText =
        response.data?.response ??
        response.data?.text ??
        JSON.stringify(response.data);

      return parseGeneratedQuestions(
        rawText,
        payload.count,
        payload
      );

    } catch (error) {

      console.warn(
        'Ollama generation failed, falling back to local generator.',
        error
      );

    }

  }

  return buildPlaceholderQuestions(payload);

}

function buildPrompt(
  payload: QuestionGenerationPayload
) {

  return `
Generate ${payload.count}
${payload.type === 'MCQ'
? 'multiple-choice'
: 'descriptive'}
questions.

Subject: ${payload.subject}

Topic: ${payload.topic}

${payload.syllabus
? `Syllabus: ${payload.syllabus}`
: ''}

Difficulty: ${payload.difficulty}

Bloom Level: ${payload.bloom}

${payload.answersRequired
? 'Include answers.'
: 'Do not include answers.'}

Return ONLY JSON.

Format:

[
{
"questionText":"Question",
"options":["A","B","C","D"],
"answer":"Correct Answer",
"marks":5,
"tags":["topic"]
}
]
`;

}

function parseGeneratedQuestions(
  rawText: string,
  count: number,
  payload: QuestionGenerationPayload
): QuestionDraftInput[] {

  try {

    const cleaned =
      rawText
      .replace(/```json/g,'')
      .replace(/```/g,'')
      .trim();

    const candidate =
      JSON.parse(cleaned);

    if (Array.isArray(candidate)) {

      return candidate
      .slice(0,count)
      .map((item)=>({

        subject:
        payload.subject,

        topic:
        payload.topic,

        syllabus:
        payload.syllabus,

        type:
        payload.type,

        marks:
        payload.marks,

        bloom:
        payload.bloom,

        difficulty:
        payload.difficulty,

        answersRequired:
        payload.answersRequired,

        questionText:
        item.questionText ??
        'Generated Question',

        options:
        payload.type==='MCQ'
        ? item.options ??
          ['A','B','C','D']
        : undefined,

        answer:
        payload.answersRequired
        ? item.answer ??
          'No answer generated'
        : undefined,

        tags:
        item.tags ??
        payload.tags ??
        []

      }));

    }

  }
  catch(error){

    console.warn(
      'Parsing failed',
      error
    );

  }

  return buildPlaceholderQuestions(
    payload
  );

}

function buildPlaceholderQuestions(
  payload: QuestionGenerationPayload
): QuestionDraftInput[] {

  const questions:
  QuestionDraftInput[]=[];

  for(
    let i=1;
    i<=payload.count;
    i++
  ){

    questions.push({

      subject:
      payload.subject,

      topic:
      payload.topic,

      syllabus:
      payload.syllabus,

      type:
      payload.type,

      marks:
      payload.marks,

      bloom:
      payload.bloom,

      difficulty:
      payload.difficulty,

      answersRequired:
      payload.answersRequired,

      questionText:
      `Question ${i}`,

      options:
      payload.type==='MCQ'
      ? [
        'Option A',
        'Option B',
        'Option C',
        'Option D'
      ]
      : undefined,

      answer:
      payload.answersRequired
      ? 'Sample Answer'
      : undefined,

      tags:
      payload.tags ?? []

    });

  }

  return questions;

}