import { useEffect, useEffectEvent } from 'react';
import { createPostSupportMessage, createSendSupportMessageTool } from './sendSupportMessage.js';

const getModelContext = () => document.modelContext ?? navigator.modelContext;

const confirmWithWindow = async ({ roomId, message }) =>
  window.confirm(`Cho phép agent gửi tin nhắn tới phòng "${roomId}"?\n\n${message}`);

export function useWebMcpChatTools({ baseUrl, getIdToken, askUser }) {
  const postMessage = useEffectEvent((roomId, message) =>
    createPostSupportMessage({ baseUrl, getIdToken })(roomId, message),
  );
  const askForConsent = useEffectEvent((details) => (askUser ?? confirmWithWindow)(details));

  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) return undefined;

    const controller = new AbortController();
    const tool = createSendSupportMessageTool({
      postMessage: (roomId, message) => postMessage(roomId, message),
      askUser: (details) => askForConsent(details),
    });

    try {
      Promise.resolve(modelContext.registerTool(tool, { signal: controller.signal })).catch(
        () => {},
      );
    } catch {
      // Registration is best effort: the chat keeps working without WebMCP.
    }

    return () => controller.abort();
  }, []);
}
