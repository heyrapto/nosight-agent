import { Mastra } from "@mastra/core/mastra";
import { nosightAgent } from "./agents";
import { ConsoleLogger, LogLevel } from "@mastra/core/logger";
import { server } from "./mcp";

const LOG_LEVEL = (process.env.LOG_LEVEL as LogLevel) || "info";

export const mastra = new Mastra({
  agents: {
    nosightAgent,
  },
  mcpServers: {
    server,
  },
  logger: new ConsoleLogger({
    level: LOG_LEVEL,
  }),
});
