import React, { useEffect, useState } from 'react';
import ModalAlert from './ModalAlert';
import { registerAlertHandler, unregisterAlertHandler } from '../services/alertService';

export default function AlertProvider({ children }: any) {
  const [visible, setVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    registerAlertHandler((t?: string, m?: string) => {
      setTitle(t || '');
      setMessage(m || '');
      setVisible(true);
    });

    return () => {
      unregisterAlertHandler();
    };
  }, []);

  return (
    <>
      {children}
      <ModalAlert visible={visible} title={title} message={message} onClose={() => setVisible(false)} />
    </>
  );
}
