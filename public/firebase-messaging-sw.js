importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyAbXLnp2dShsb0Hv7XLGC855a5tDkMG45M",
  authDomain: "gen-lang-client-0153646665.firebaseapp.com",
  projectId: "gen-lang-client-0153646665",
  storageBucket: "gen-lang-client-0153646665.firebasestorage.app",
  messagingSenderId: "9844002654",
  appId: "1:9844002654:web:b7db94df5c1f6ac0a5c9cf"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/firebase-logo.png'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
