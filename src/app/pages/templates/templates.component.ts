
import { Component, OnDestroy, OnInit } from '@angular/core';
import { HabitService, Habit } from '../../services/habit.service';

interface HabitWeekDay {
  date: string;
  day: string;
  completed: boolean;
  isToday: boolean;
  isFuture: boolean;
}

interface HabitView extends Habit {
  completed: number;
  isCompletedToday: boolean;
  streak: number;
  weeklyDays: HabitWeekDay[];
}

@Component({
  selector: 'app-templates',
  templateUrl: './templates.component.html',
  styleUrls: ['./templates.component.css']
})
export class TemplatesComponent implements OnInit, OnDestroy  {

  habits: HabitView[] = [];

  loading = false;
  saving = false;

  showHabitModal = false;
  isEditing = false;

  selectedHabitId: number | null = null;

  errorMessage = '';
  successMessage = '';

  habitForm: Habit = {
    title: '',
    description: '',
    icon: '🎯',
    target: 1
  };

  habitIcons = [
    '💧', '📚', '🏃', '🧘',
    '💪', '🥗', '😴', '✍️',
    '🎯', '🎨', '🚶', '🌱'
  ];

  private successTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private habitService: HabitService
  ) {}

ngOnInit(): void {
  this.loadHabits();
  this.scheduleDateRefresh();
}// Automatically refresh dates at midnight
private scheduleDateRefresh(): void {

  const now = new Date();
  const nextMidnight = new Date(now);

  nextMidnight.setHours(24, 0, 1, 0);

  const delay = nextMidnight.getTime() - now.getTime();

  this.dateRefreshTimer = setTimeout(() => {

    this.loadHabits();

    // Schedule the next automatic date refresh
    this.scheduleDateRefresh();

  }, delay);

}

// Clear timers when component is destroyed
ngOnDestroy(): void {

  if (this.dateRefreshTimer) {
    clearTimeout(this.dateRefreshTimer);
  }

  if (this.successTimer) {
    clearTimeout(this.successTimer);
  }

}

  // Load Habits
  loadHabits(): void {

    this.loading = true;
    this.errorMessage = '';

    this.habitService.getHabits().subscribe({

      next: (response) => {

        this.habits = response.map(habit => ({
          ...habit,
          completed: 0,
          isCompletedToday: false,
          streak: 0,
          weeklyDays: this.getCurrentWeekDays()
        }));

        if (this.habits.length === 0) {
          this.loading = false;
          return;
        }

        this.loadHabitDetails();
      },

      error: (error) => {

        console.error('Habit Loading Error:', error);

        this.loading = false;

        this.errorMessage =
          error.error?.message || 'Unable to load habits.';

      }

    });

  }

  // Load Weekly Habit History
  loadHabitDetails(): void {

    let completedRequests = 0;

    this.habits.forEach(habit => {

      if (!habit.id) {
        completedRequests++;
        return;
      }

      this.habitService.getHabitHistory(habit.id).subscribe({

        next: (history) => {

          this.updateWeeklyProgress(habit, history);

          completedRequests++;

          if (completedRequests === this.habits.length) {
            this.loading = false;
          }

        },

        error: (error) => {

          console.error('Habit History Error:', error);

          completedRequests++;

          if (completedRequests === this.habits.length) {
            this.loading = false;
          }

        }

      });

    });

  }

  // Get Monday to Sunday
  getCurrentWeekDays(): HabitWeekDay[] {

    const today = new Date();

    const currentDay = today.getDay();

    const mondayOffset =
      currentDay === 0 ? -6 : 1 - currentDay;

    const monday = new Date(today);

    monday.setDate(
      today.getDate() + mondayOffset
    );

    const days: HabitWeekDay[] = [];

    for (let i = 0; i < 7; i++) {

      const date = new Date(monday);

      date.setDate(monday.getDate() + i);

      const dateString = this.formatDate(date);

      days.push({

        date: dateString,

        day: date.toLocaleDateString('en-US', {
          weekday: 'short'
        }),

        completed: false,

        isToday: dateString === this.getTodayDate(),

        isFuture: dateString > this.getTodayDate()

      });

    }

    return days;

  }

  // Calculate Weekly Progress
  updateWeeklyProgress(
    habit: HabitView,
    history: any[]
  ): void {

    const completedDates = new Set(
      history
        .filter(item => item.completed)
        .map(item => item.completionDate)
    );

    habit.weeklyDays = this.getCurrentWeekDays().map(day => ({
      ...day,
      completed: completedDates.has(day.date)
    }));

    // Completed days in current week
    habit.completed = habit.weeklyDays.filter(
      day => day.completed
    ).length;

    // Today's status
    habit.isCompletedToday = completedDates.has(
      this.getTodayDate()
    );

    // Overall streak
    habit.streak = this.calculateStreak(
      Array.from(completedDates)
    );

  }

  // Weekly Completion Count
  getWeeklyCompleted(habit: HabitView): number {

    return habit.weeklyDays.filter(
      day => day.completed
    ).length;

  }

  // Weekly Progress Percentage
  getWeeklyProgress(habit: HabitView): number {

    return Math.round(
      (this.getWeeklyCompleted(habit) / 7) * 100
    );

  }

  // Calculate Current Streak
  calculateStreak(dates: string[]): number {

    const completedDates = new Set(dates);

    const currentDate = new Date();

    // If today is not completed, check from yesterday
    if (!completedDates.has(this.getTodayDate())) {
      currentDate.setDate(
        currentDate.getDate() - 1
      );
    }

    let streak = 0;

    while (true) {

      const dateString = this.formatDate(currentDate);

      if (completedDates.has(dateString)) {

        streak++;

        currentDate.setDate(
          currentDate.getDate() - 1
        );

      } else {
        break;
      }

    }

    return streak;

  }

  // Date Format
  formatDate(date: Date): string {

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
      date.getDate()
    ).padStart(2, '0');

    return `${year}-${month}-${day}`;

  }

  getTodayDate(): string {
    return this.formatDate(new Date());
  }

  // Open Add Modal
  openAddHabit(): void {

    this.isEditing = false;
    this.selectedHabitId = null;

    this.habitForm = {
      title: '',
      description: '',
      icon: '🎯',
      target: 1
    };

    this.errorMessage = '';
    this.showHabitModal = true;

  }

  // Open Edit Modal
  editHabit(habit: HabitView): void {

    this.isEditing = true;
    this.selectedHabitId = habit.id || null;

    this.habitForm = {
      title: habit.title,
      description: habit.description || '',
      icon: habit.icon,
      target: habit.target
    };

    this.errorMessage = '';
    this.showHabitModal = true;

  }

  // Save Habit
  saveHabit(): void {

    if (!this.habitForm.title.trim()) {
      this.errorMessage = 'Please enter habit name.';
      return;
    }

    if (this.habitForm.target < 1) {
      this.errorMessage = 'Target must be at least 1.';
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    const request = this.isEditing && this.selectedHabitId
      ? this.habitService.updateHabit(
          this.selectedHabitId,
          this.habitForm
        )
      : this.habitService.addHabit(this.habitForm);

    request.subscribe({

      next: () => {

        this.saving = false;
        this.showHabitModal = false;

        this.showSuccess(
          this.isEditing
            ? 'Habit updated successfully!'
            : 'Weekly habit created successfully!'
        );

        this.loadHabits();

      },

      error: (error) => {

        this.saving = false;

        this.errorMessage =
          error.error?.message || 'Unable to save habit.';

      }

    });

  }

  // Complete / Undo Today's Habit
  toggleHabit(habit: HabitView): void {

    if (!habit.id) return;

    const request = habit.isCompletedToday
      ? this.habitService.undoHabit(habit.id)
      : this.habitService.completeHabit(habit.id);

    request.subscribe({

      next: () => {

        this.showSuccess(
          habit.isCompletedToday
            ? 'Today’s completion has been undone.'
            : 'Amazing! Today’s habit completed.'
        );

        this.loadHabits();

      },

      error: (error) => {

        console.error('Habit Update Error:', error);

        this.showSuccess(
          error.error?.message || 'Unable to update habit.'
        );

      }

    });

  }

  // Delete Habit
  deleteHabit(habit: HabitView): void {

    if (!habit.id) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${habit.title}"?`
    );

    if (!confirmed) return;

    this.habitService.deleteHabit(habit.id).subscribe({

      next: () => {

        this.showSuccess('Habit deleted successfully!');

        this.loadHabits();

      },

      error: (error) => {

        console.error('Delete Habit Error:', error);

        this.showSuccess('Unable to delete habit.');

      }

    });

  }

  // Statistics
  get totalHabits(): number {
    return this.habits.length;
  }

  get completedToday(): number {

    return this.habits.filter(
      habit => habit.isCompletedToday
    ).length;

  }

  get pendingToday(): number {
    return this.totalHabits - this.completedToday;
  }

  get completionRate(): number {

    if (!this.totalHabits) return 0;

    return Math.round(
      (this.completedToday / this.totalHabits) * 100
    );

  }

  // Modal
  closeModal(): void {

    this.showHabitModal = false;
    this.errorMessage = '';

  }

  // Success Message
  showSuccess(message: string): void {

    this.successMessage = message;

    if (this.successTimer) {
      clearTimeout(this.successTimer);
    }

    this.successTimer = setTimeout(() => {
      this.successMessage = '';
      this.successTimer = null;
    }, 3000);

  }
  private dateRefreshTimer: ReturnType<typeof setTimeout> | null = null;

}
