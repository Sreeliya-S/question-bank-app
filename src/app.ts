import express from 'express';
import cors from 'cors';
import questionsRouter from './routes/questions.ts';
import papersRouter from './routes/papers.ts';
import healthRouter from './routes/health.ts';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.use('/api/health', healthRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/papers', papersRouter);

app.get('/', (req, res) => {
  res.sendFile('index.html', { root: 'public' });
});

app.use((err, req, res, next) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

export default app;
