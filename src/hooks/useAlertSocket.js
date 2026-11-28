import { useEffect, useRef, useState } from 'react';
import { WS_URL } from '../api/client';

/**
 * Connects to /ws/alerts with exponential-backoff reconnect.
 * Calls onAlert(message) for each alert; returns connection status.
 */
export function useAlertSocket(onAlert, onDataChange) {
  const [status, setStatus] = useState('connecting');
  const handlerRef = useRef(onAlert);
  handlerRef.current = onAlert;
  const changeRef = useRef(onDataChange);
  changeRef.current = onDataChange;

  useEffect(() => {
    let socket;
    let retry = 0;
    let timer;
    let closedByUs = false;

    const connect = () => {
      setStatus(retry ? 'reconnecting' : 'connecting');
      socket = new WebSocket(WS_URL);
      socket.onopen = () => { retry = 0; setStatus('connected'); };
      socket.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.event_id) handlerRef.current?.(msg);
          else if (msg.type === 'data_changed') changeRef.current?.(msg);
        } catch { /* ignore malformed frames */ }
      };
      socket.onclose = () => {
        if (closedByUs) return;
        setStatus('disconnected');
        const delay = Math.min(1000 * 2 ** retry++, 15000);
        timer = setTimeout(connect, delay);
      };
      socket.onerror = () => socket.close();
    };

    connect();
    return () => { closedByUs = true; clearTimeout(timer); socket?.close(); };
  }, []);

  return status;
}
