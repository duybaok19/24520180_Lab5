import { useEffect, useEffectEvent } from 'react';
import Pusher from 'pusher-js';

const CHAT_EVENT = 'chat-message';

export function useRealtimeRoom(roomId, onMessage) {
  const handleMessage = useEffectEvent(onMessage);

  useEffect(() => {
    const key = import.meta.env.VITE_PUSHER_KEY;
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER;

    if (!roomId || !key) {
      return undefined;
    }

    const channelName = `room-${roomId}`;
    const pusher = new Pusher(key, { cluster });
    const channel = pusher.subscribe(channelName);
    channel.bind(CHAT_EVENT, (payload) => handleMessage(payload));

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(channelName);
      pusher.disconnect();
    };
  }, [roomId]);
}