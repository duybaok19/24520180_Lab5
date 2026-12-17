import { useEffect } from 'react';

export const getModelContext = () => document.modelContext ?? navigator.modelContext;

export function useWebMcpTools(tools) {
  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) return undefined;

    const controller = new AbortController();
    for (const tool of tools) {
      try {
        Promise.resolve(modelContext.registerTool(tool, { signal: controller.signal })).catch(
          () => {},
        );
      } catch {
        // One failed registration must not stop the other tools.
      }
    }

    return () => controller.abort();
  }, [tools]);
}
