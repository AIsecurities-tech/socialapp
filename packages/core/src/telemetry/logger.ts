export const logger = {
  info: (event: string, context?: Record<string, any>) => {
    console.log(JSON.stringify({ level: "info", event, timestamp: new Date().toISOString(), ...context }));
  },
  warn: (event: string, context?: Record<string, any>) => {
    console.warn(JSON.stringify({ level: "warn", event, timestamp: new Date().toISOString(), ...context }));
  },
  error: (event: string, err: any, context?: Record<string, any>) => {
    console.error(JSON.stringify({
      level: "error",
      event,
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
      timestamp: new Date().toISOString(),
      ...context
    }));
  }
};
