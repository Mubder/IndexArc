import net from "net";

export interface PipeServer {
  path: string;
  close: () => Promise<void>;
}

/** Newline-framed JSON commands on a user-local pipe. The handler returns one JSON object. */
export function listenCommandPipe(
  pipePath: string,
  handle: (command: unknown) => unknown,
): Promise<PipeServer> {
  const server = net.createServer((socket) => {
    let buffer = "";
    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      let split = buffer.indexOf("\n");
      while (split >= 0) {
        const line = buffer.slice(0, split);
        buffer = buffer.slice(split + 1);
        let response: unknown;
        try {
          Promise.resolve(handle(JSON.parse(line))).then(
            (value) => socket.write(`${JSON.stringify(value)}\n`),
            () => socket.write(`${JSON.stringify({ ok: false, error: "bad-frame" })}\n`),
          );
        } catch {
          socket.write(`${JSON.stringify({ ok: false, error: "bad-frame" })}\n`);
        }
        split = buffer.indexOf("\n");
      }
    });
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(pipePath, () => {
      resolve({
        path: pipePath,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

export function sendCommand(pipePath: string, command: unknown): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const socket = net.connect(pipePath);
    let buffer = "";
    socket.on("error", reject);
    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const split = buffer.indexOf("\n");
      if (split >= 0) {
        socket.end();
        try {
          resolve(JSON.parse(buffer.slice(0, split)));
        } catch (error) {
          reject(error);
        }
      }
    });
    socket.write(`${JSON.stringify(command)}\n`);
  });
}
