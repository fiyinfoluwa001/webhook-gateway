import { createApp } from './app.js';
import { loadConfig } from './config.js';

const { PORT } = loadConfig();

createApp().listen(PORT, (error) => {
  // Express 5 reports listen failures (e.g. port in use) through this callback.
  if (error) throw error;
  console.log(`Listening on port ${PORT}`);
});
