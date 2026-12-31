import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface TestReceiver {
  url: string;
  /** Parsed JSON bodies, in the order they arrived. */
  received: unknown[];
  /** The status code to answer with. */
  status: number;
  /** How long to wait before answering, in milliseconds. */
  delayMs: number;
  close(): Promise<void>;
}

/** Starts a receiver on a free local port. */
export async function startReceiver(): Promise<TestReceiver> {
  const receiver: TestReceiver = {
    url: '',
    received: [],
    status: 200,
    delayMs: 0,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };

  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      receiver.received.push(JSON.parse(body));
      setTimeout(() => {
        res.statusCode = receiver.status;
        res.end();
      }, receiver.delayMs);
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  receiver.url = `http://127.0.0.1:${port}/webhook`;
  return receiver;
}
