/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/11.0.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.0.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyB2baJiYDHKxw66kFjyTpL_hT-fOFYVxzA',
  authDomain: 'bubbly-discipline-87jcg.firebaseapp.com',
  projectId: 'bubbly-discipline-87jcg',
  storageBucket: 'bubbly-discipline-87jcg.firebasestorage.app',
  messagingSenderId: '734948179819',
  appId: '1:734948179819:web:32a2edf6802610553dd62e',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || 'Cyber Suraksha Alert';
  const body =
    payload?.notification?.body || 'Your latest security check has completed. Open Cyber Suraksha to view details.';
  self.registration.showNotification(title, {
    body,
    tag: 'cyber-suraksha-scan',
  });
});
