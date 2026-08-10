'use client';

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    google?: any;
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

/**
 * Load Google Identity Services sekali, lalu sediakan fungsi untuk memicu
 * popup sign-in Google. onCredential dipanggil dengan id_token mentah yang
 * nantinya dikirim ke POST /api/auth/google/ di backend.
 */
export function useGoogleAuth(onCredential: (idToken: string) => void) {
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current || !GOOGLE_CLIENT_ID) return;

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      window.google?.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response: { credential: string }) => onCredential(response.credential),
      });
      initialized.current = true;
    };
    document.body.appendChild(script);
  }, [onCredential]);

  const triggerGoogleLogin = () => {
    if (!GOOGLE_CLIENT_ID) {
      alert('GOOGLE_CLIENT_ID is not set in the frontend .env.local file.');
      return;
    }
    window.google?.accounts.id.prompt();
  };

  return { triggerGoogleLogin };
}
