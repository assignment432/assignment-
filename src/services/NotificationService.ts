import { messaging, db } from '../firebase';
import { getToken, onMessage } from 'firebase/messaging';
import { doc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';

export const requestNotificationPermission = async (userId: string) => {
  try {
    const m = await messaging();
    if (!m) {
      console.warn('Messaging not supported in this browser.');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getToken(m, {
        vapidKey: 'BOn1v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9v9' // Placeholder VAPID key
      });

      if (token) {
        await setDoc(doc(db, 'notificationTokens', userId), {
          token,
          userId,
          updatedAt: new Date().toISOString()
        });
        console.log('Notification token saved.');
      }
    }
  } catch (error) {
    console.error('Error requesting notification permission:', error);
  }
};

export const setupOnMessageListener = async () => {
  const m = await messaging();
  if (m) {
    onMessage(m, (payload) => {
      console.log('Message received: ', payload);
      if (payload.notification) {
        toast(payload.notification.body || 'New notification', {
          icon: '🔔',
          duration: 5000
        });
      }
    });
  }
};
