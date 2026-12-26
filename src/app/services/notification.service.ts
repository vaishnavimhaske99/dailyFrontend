
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  isSupported(): boolean {
    return 'Notification' in window;
  }

  getPermission(): NotificationPermission | 'unsupported' {
    if (!this.isSupported()) {
      return 'unsupported';
    }

    return Notification.permission;
  }

  async requestPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (!this.isSupported()) {
      return 'unsupported';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    return await Notification.requestPermission();
  }

  showNotification(title: string, message: string): void {
    if (!this.isSupported()) {
      return;
    }

    if (Notification.permission !== 'granted') {
      return;
    }

    const notification = new Notification(title, {
      body: message,
      tag: 'dailyflow-reminder'
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  }
}
