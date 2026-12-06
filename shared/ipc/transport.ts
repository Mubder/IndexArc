import { commands, type CommandName } from "./contracts.js";

type Handlers = {
  [K in CommandName]: (input: unknown) => Promise<unknown> | unknown;
};

export function createTransport(handlers: Handlers) {
  return {
    async call<K extends CommandName>(name: K, input: unknown): Promise<unknown> {
      const spec = commands[name];
      const parsed = spec.input.parse(input);
      const output = await handlers[name](parsed);
      return spec.output.parse(output);
    },
  };
}
