import * as Notifications from 'expo-notifications';

import { cancelRestNotification, scheduleRestNotification } from '@/lib/timer/restNotifications';

const text = { title: 't', body: 'b', channelName: 'c' };

describe('restNotifications', () => {
  it('schedules a time-based notification when permission is granted', async () => {
    await expect(scheduleRestNotification(90, text)).resolves.toBe('notification-id');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: expect.objectContaining({ seconds: 90 }) })
    );
  });

  it('schedules nothing when permission is denied', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });
    (Notifications.scheduleNotificationAsync as jest.Mock).mockClear();
    await expect(scheduleRestNotification(90, text)).resolves.toBeNull();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancels by id and ignores null', async () => {
    await cancelRestNotification('x');
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('x');
    (Notifications.cancelScheduledNotificationAsync as jest.Mock).mockClear();
    await cancelRestNotification(null);
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });
});
