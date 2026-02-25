import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export function usePushNotifications() {
  const { user } = useAuth();
  const [isRegistered, setIsRegistered] = useState(false);

  useEffect(() => {
    if (!user || Capacitor.getPlatform() === 'web') {
      // Skip push notifications on web
      return;
    }

    // Register push notifications
    const registerPush = async () => {
      try {
        // Request permission
        const permissionStatus = await PushNotifications.requestPermissions();
        if (permissionStatus.receive !== 'granted') {
          console.log('Push notification permission denied');
          return;
        }

        // Register for push
        await PushNotifications.register();

        // Handle registration
        PushNotifications.addListener('registration', async (token) => {
          console.log('Push registration success, token: ', token.value);
          setIsRegistered(true);

          // Save token to database
          // Note: push_tokens table will be available after migration
          console.log('Push token ready:', token.value);
          // TODO: Enable after push_tokens table migration is applied
          // const { error } = await supabase
          //   .from('push_tokens')
          //   .upsert({
          //     user_id: user.id,
          //     token: token.value,
          //     platform: Capacitor.getPlatform() as 'ios' | 'android',
          //   }, {
          //     onConflict: 'user_id,token'
          //   });
          // if (error) {
          //   console.error('Error saving push token:', error);
          // }
        });

        // Handle registration errors
        PushNotifications.addListener('registrationError', (error) => {
          console.error('Error on registration: ', error);
        });

        // Handle push notifications received while app is open
        PushNotifications.addListener('pushNotificationReceived', (notification) => {
          console.log('Push notification received: ', notification);
        });

        // Handle push notifications tapped
        PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
          console.log('Push notification action performed: ', notification);
        });

      } catch (error) {
        console.error('Error registering push notifications:', error);
      }
    };

    registerPush();

    // Cleanup
    return () => {
      // Note: We don't remove listeners here as they should persist for the app lifetime
    };
  }, [user]);

  return { isRegistered };
}

