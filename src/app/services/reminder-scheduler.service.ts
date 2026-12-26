
import { Injectable, OnDestroy } from '@angular/core';
import { WeeklyRoutine } from './weekly-routine.service';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root'
})
export class ReminderSchedulerService implements OnDestroy {

  private timer: ReturnType<typeof setInterval> | null = null;

  private routines: WeeklyRoutine[] = [];

  private notifiedReminders = new Set<string>();

  private readonly days: { [key: string]: number } = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6
  };

  constructor(
    private notificationService: NotificationService
  ) {}

  // Start scheduler
  start(routines: WeeklyRoutine[]): void {
    this.routines = routines;

    if (this.timer) {
      clearInterval(this.timer);
    }

    this.checkReminders();

    this.timer = setInterval(() => {
      this.checkReminders();
    }, 15000);
  }

  // Refresh routines
  refresh(routines: WeeklyRoutine[]): void {
    this.routines = routines;
    this.checkReminders();
  }

  // Check reminders
  private checkReminders(): void {
    const now = new Date();

    this.routines.forEach(routine => {

      if (
        !routine.reminderEnabled ||
        routine.active === false ||
        !routine.id
      ) {
        return;
      }

      const dayNumber = this.days[routine.dayOfWeek];

      if (dayNumber === undefined || !routine.routineTime) {
        return;
      }

      const [hours, minutes] = routine.routineTime
        .split(':')
        .map(Number);

      if (
        !Number.isFinite(hours) ||
        !Number.isFinite(minutes)
      ) {
        return;
      }

      const routineDate = new Date(now);

      const daysUntilRoutine =
        (dayNumber - now.getDay() + 7) % 7;

      routineDate.setDate(now.getDate() + daysUntilRoutine);
      routineDate.setHours(hours, minutes, 0, 0);

      if (routineDate.getTime() <= now.getTime()) {
        routineDate.setDate(routineDate.getDate() + 7);
      }

      const reminderMinutes =
        routine.reminderMinutesBefore || 10;

      const reminderTime =
        routineDate.getTime() - reminderMinutes * 60000;

      const difference = now.getTime() - reminderTime;

      if (difference < 0 || difference > 120000) {
        return;
      }

      const dateKey = [
        routineDate.getFullYear(),
        String(routineDate.getMonth() + 1).padStart(2, '0'),
        String(routineDate.getDate()).padStart(2, '0')
      ].join('-');

      const reminderKey = `${routine.id}-${dateKey}`;

      if (this.notifiedReminders.has(reminderKey)) {
        return;
      }

      this.notifiedReminders.add(reminderKey);

      this.notificationService.showNotification(
        'DailyFlow Reminder 🔔',
        `${routine.title} starts in ${reminderMinutes} minutes.`
      );
    });
  }

  // Stop scheduler
  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
