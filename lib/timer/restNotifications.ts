import * as Notifications from 'expo-notifications';

const CHANNEL_ID = 'rest-timer';

// Foreground: still show the banner and play the sound.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Schedules an alarm-like local notification; returns its id, or null when permission is denied. */
export async function scheduleRestNotification(
  seconds: number,
  text: { title: string; body: string; channelName: string }
): Promise<string | null> {
  if (!(await ensurePermission())) return null;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: text.channelName,
    // eslint-disable-next-line import/namespace -- exported at runtime, the lint resolver misses the enum
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 500, 250, 500, 250, 500],
    sound: 'default',
  });
  return Notifications.scheduleNotificationAsync({
    content: { title: text.title, body: text.body, sound: 'default' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.round(seconds)),
      channelId: CHANNEL_ID,
    },
  });
}

export async function cancelRestNotification(id: string | null): Promise<void> {
  if (id) await Notifications.cancelScheduledNotificationAsync(id);
}
