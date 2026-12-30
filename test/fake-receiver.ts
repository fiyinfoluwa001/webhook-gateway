// A stand-in customer endpoint for manual testing.
// Run: npx tsx test/fake-receiver.ts
// Switch: curl -X POST localhost:4000/mode/fail   (or /mode/ok)

import express from 'express';

let failing = false;
const app = express();
app.use(express.json());

app.post('/mode/:mode', (req, res) => {
  failing = req.params.mode === 'fail';
  res.json({ failing });
});

app.post('/webhook', (req, res) => {
  console.log(failing ? 'FAILING' : 'OK', req.body);
  res.sendStatus(failing ? 500 : 200);
});

app.listen(4000, () => console.log('Fake receiver on port 4000'));
