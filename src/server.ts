import app from './app.ts';
import { config } from './config.ts';

const server = app.listen(config.port, () => {
  console.log(`Question Bank API listening on http://localhost:${config.port}`);
});

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} is already in use. Use a different PORT environment variable or stop the process currently listening on that port.`);
    process.exit(1);
  }
  throw error;
});