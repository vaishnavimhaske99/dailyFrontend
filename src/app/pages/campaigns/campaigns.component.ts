
import { Component, OnInit, OnDestroy } from '@angular/core';

import {
  WeeklyRoutineService,
  WeeklyRoutine,
  RoutineCompletion
} from '../../services/weekly-routine.service';

import { ReminderSchedulerService } from '../../services/reminder-scheduler.service';

interface RoutineForm {
  title: string;
  description: string;
  dayOfWeek: string;
  routineTime: string;
  category: string;
  priority: string;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
  durationMinutes: number;
}

interface RoutineView extends WeeklyRoutine {
  completionStatus: 'PENDING' | 'COMPLETED' | 'MISSED' | 'SKIPPED';
  completedAt?: string;
  actionLoading?: boolean;
}

@Component({
  selector: 'app-campaigns',
  templateUrl: './campaigns.component.html',
  styleUrls: ['./campaigns.component.css']
})
export class CampaignsComponent implements OnInit, OnDestroy {

  routines: RoutineView[] = [];

  // Sunday to Saturday
  days: string[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
  ];

  selectedDay: string = this.getTodayName();

  searchText = '';

  loading = false;
  saving = false;
  deletingId: number | null = null;

  errorMessage = '';
  successMessage = '';

  private successTimer: ReturnType<typeof setTimeout> | null = null;
  private statusRefreshTimer: ReturnType<typeof setInterval> | null = null;

  showModal = false;
  editingRoutineId: number | null = null;

  form: RoutineForm = this.getEmptyForm();

  // Weekly History
  weekOffset = 0;

  weeklyHistory: RoutineCompletion[] = [];

  historyLoading = false;
  historyError = '';

  showWeeklyHistory = false;

  selectedHistoryDay = 'All';

  historyDays: string[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
  ];
  // Weekly Summary
weeklySummary = {
  PENDING: 0,
  COMPLETED: 0,
  MISSED: 0,
  SKIPPED: 0
};

dailySummary: {
  routineDate: string;
  PENDING: number;
  COMPLETED: number;
  MISSED: number;
  SKIPPED: number;
}[] = [];

summaryLoading = false;
summaryError = '';
// ==============================
// WEEKLY ANALYTICS
// ==============================

analyticsLoading = false;
analyticsError = '';

previousWeekSummary = {
  PENDING: 0,
  COMPLETED: 0,
  MISSED: 0,
  SKIPPED: 0
};

get previousWeekTotal(): number {
  return (
    this.previousWeekSummary.PENDING +
    this.previousWeekSummary.COMPLETED +
    this.previousWeekSummary.MISSED +
    this.previousWeekSummary.SKIPPED
  );
}

get previousWeekCompletionPercentage(): number {
  if (this.previousWeekTotal === 0) {
    return 0;
  }

  return Math.round(
    (this.previousWeekSummary.COMPLETED / this.previousWeekTotal) * 100
  );
}

get weeklyCompletionDifference(): number {
  return this.weeklySummaryPercentage -
    this.previousWeekCompletionPercentage;
}

get bestPerformingDay(): string {
  if (!this.dailySummary.length) {
    return 'No Data';
  }

  const bestDay = [...this.dailySummary].sort((a, b) => {
    const totalA = a.PENDING + a.COMPLETED + a.MISSED + a.SKIPPED;
    const totalB = b.PENDING + b.COMPLETED + b.MISSED + b.SKIPPED;

    const rateA = totalA ? a.COMPLETED / totalA : 0;
    const rateB = totalB ? b.COMPLETED / totalB : 0;

    return rateB - rateA;
  })[0];

  const total =
    bestDay.PENDING +
    bestDay.COMPLETED +
    bestDay.MISSED +
    bestDay.SKIPPED;

  if (!total || bestDay.COMPLETED === 0) {
    return 'No Completions';
  }

  return new Date(bestDay.routineDate + 'T12:00:00')
    .toLocaleDateString('en-IN', { weekday: 'long' });
}

getDailyBarHeight(date: string): number {
  return this.getDailyCompletionPercentage(date);
}

getDailyTotal(date: string): number {
  const summary = this.getDailySummary(date);

  return (
    summary.PENDING +
    summary.COMPLETED +
    summary.MISSED +
    summary.SKIPPED
  );
}


// Load Previous Week Summary
loadPreviousWeekSummary(): void {

  const currentWeekStart = this.getWeekStartDate();

  const previousStart = new Date(
    currentWeekStart.getFullYear(),
    currentWeekStart.getMonth(),
    currentWeekStart.getDate() - 7
  );

  const previousEnd = new Date(
    previousStart.getFullYear(),
    previousStart.getMonth(),
    previousStart.getDate() + 6
  );

  this.weeklyRoutineService.getWeeklyStatusSummary(
    this.formatDate(previousStart),
    this.formatDate(previousEnd)
  ).subscribe({

    next: (response) => {

      this.previousWeekSummary = {
        PENDING: 0,
        COMPLETED: 0,
        MISSED: 0,
        SKIPPED: 0
      };

      const rows = response as unknown as [string, number][];

      (rows || []).forEach(row => {

        const status = String(row[0]).toUpperCase();
        const count = Number(row[1]) || 0;

        if (status in this.previousWeekSummary) {
          this.previousWeekSummary[
            status as keyof typeof this.previousWeekSummary
          ] = count;
        }

      });

    },

    error: () => {
      this.analyticsError = 'Unable to load previous week comparison.';
    }

  });
}
loadWeeklyAnalytics(): void {

  this.analyticsLoading = true;
  this.analyticsError = '';

  this.loadWeeklyStatusSummary();
  this.loadDailyStatusSummary();
  this.loadPreviousWeekSummary();

  this.analyticsLoading = false;
}
  constructor(
    private weeklyRoutineService: WeeklyRoutineService,
    private reminderScheduler: ReminderSchedulerService
  ) {}

  // Component Initialization
  ngOnInit(): void {
    this.loadRoutines();

    this.statusRefreshTimer = setInterval(() => {
      if (!this.loading && !this.showModal) {
        this.loadDailyStatuses();
      }
    }, 15000);
  }

  // Component Destroy
  ngOnDestroy(): void {
    if (this.successTimer) {
      clearTimeout(this.successTimer);
    }

    if (this.statusRefreshTimer) {
      clearInterval(this.statusRefreshTimer);
    }
  }

  // Default Form
  private getEmptyForm(): RoutineForm {
    return {
      title: '',
      description: '',
      dayOfWeek: this.getTodayName(),
      routineTime: '08:00',
      category: 'Personal',
      priority: 'Medium',
      reminderEnabled: true,
      reminderMinutesBefore: 10,
      durationMinutes: 30
    };
  }

  // Get Current Day
  private getTodayName(): string {
    const dayNames = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday'
    ];

    return dayNames[new Date().getDay()];
  }

  // Get Today's Date
  getTodayDate(): string {
    const today = new Date();

    return this.formatDate(today);
  }

  // Format Date as YYYY-MM-DD
  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  // Get Sunday of Selected Week
  getWeekStartDate(): Date {
    const today = new Date();

    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    date.setDate(
      date.getDate() - date.getDay() + (this.weekOffset * 7)
    );

    return date;
  }

  // Get Selected Week End Date
  getWeekEndDate(): string {
    const start = this.getWeekStartDate();

    const end = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + 6
    );

    return this.formatDate(end);
  }

  // Get Selected Week Label
  get weekLabel(): string {
    const start = this.getWeekStartDate();

    const end = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + 6
    );

    const options: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    };

    return `${start.toLocaleDateString('en-IN', options)} - ${end.toLocaleDateString('en-IN', options)}`;
  }

  // Get Selected Day Date
  getSelectedDate(): string {
    const weekStart = this.getWeekStartDate();

    const selectedDayIndex = this.days.indexOf(this.selectedDay);

    const selectedDate = new Date(
      weekStart.getFullYear(),
      weekStart.getMonth(),
      weekStart.getDate() + selectedDayIndex
    );

    return this.formatDate(selectedDate);
  }

  // Only Today's Routine Can Be Updated
  get canUpdateSelectedDate(): boolean {
    return this.getSelectedDate() === this.getTodayDate();
  }

  // Previous Week
  previousWeek(): void {
    this.weekOffset--;

    this.selectedDay = this.getTodayName();

    this.loadDailyStatuses();

    if (this.showWeeklyHistory) {
      this.loadWeeklyHistory();
    }
  }

  // Current Week
  currentWeek(): void {
    this.weekOffset = 0;

    this.selectedDay = this.getTodayName();

    this.loadDailyStatuses();

    if (this.showWeeklyHistory) {
      this.loadWeeklyHistory();
    }
  }

  // Next Week
  nextWeek(): void {
    if (this.weekOffset >= 0) {
      return;
    }

    this.weekOffset++;

    this.selectedDay = this.getTodayName();

    this.loadDailyStatuses();

    if (this.showWeeklyHistory) {
      this.loadWeeklyHistory();
    }
  }

  // Load Routines From Backend
  loadRoutines(): void {
    this.loading = true;
    this.errorMessage = '';

    this.weeklyRoutineService.getRoutines().subscribe({
      next: (response) => {
        this.routines = (response || []).map(routine => ({
          ...routine,
          completionStatus: 'PENDING' as const
        }));

        this.reminderScheduler.refresh(response || []);

        this.loadDailyStatuses();
      },
      error: (error) => {
        this.loading = false;

        this.errorMessage =
          error.error?.message || 'Unable to load routines.';
      }
    });
  }

  // Load Completion Statuses For Selected Date
  loadDailyStatuses(): void {
    const selectedDate = this.getSelectedDate();

    this.weeklyRoutineService.getDailyStatuses(selectedDate).subscribe({
      next: (completions: RoutineCompletion[]) => {

        this.routines = this.routines.map(routine => {
          const completion = completions.find(item =>
            item.routineDate === selectedDate &&
            item.routineId === routine.id
          );

          return {
            ...routine,
            completionStatus: completion?.status || 'PENDING',
            completedAt: completion?.completedAt,
            actionLoading: routine.actionLoading
          };
        });

        this.loading = false;
      },
      error: () => {
        this.loading = false;

        this.errorMessage =
          'Unable to load routine completion statuses.';
      }
    });
  }

  // Filter Routines
  get filteredRoutines(): RoutineView[] {
    const search = this.searchText.trim().toLowerCase();

    return this.routines
      .filter(routine => routine.dayOfWeek === this.selectedDay)
      .filter(routine =>
        !search ||
        routine.title.toLowerCase().includes(search) ||
        (routine.description || '').toLowerCase().includes(search) ||
        (routine.category || '').toLowerCase().includes(search)
      )
      .sort((a, b) =>
        a.routineTime.localeCompare(b.routineTime)
      );
  }

  // Statistics
  get totalRoutines(): number {
    return this.routines.length;
  }

  get todayRoutines(): number {
    const today = this.getTodayName();

    return this.routines.filter(
      routine => routine.dayOfWeek === today
    ).length;
  }

  get selectedDayCount(): number {
    return this.routines.filter(
      routine => routine.dayOfWeek === this.selectedDay
    ).length;
  }

  get morningRoutines(): number {
    return this.routines.filter(
      routine => routine.routineTime < '12:00'
    ).length;
  }

  get completedCount(): number {
    return this.filteredRoutines.filter(
      routine => routine.completionStatus === 'COMPLETED'
    ).length;
  }

  get missedCount(): number {
    return this.filteredRoutines.filter(
      routine => routine.completionStatus === 'MISSED'
    ).length;
  }

  get pendingCount(): number {
    return this.filteredRoutines.filter(
      routine => routine.completionStatus === 'PENDING'
    ).length;
  }

  get skippedCount(): number {
    return this.filteredRoutines.filter(
      routine => routine.completionStatus === 'SKIPPED'
    ).length;
  }

  // Day-wise Routine Count
  getDayCount(day: string): number {
    return this.routines.filter(
      routine => routine.dayOfWeek === day
    ).length;
  }

  // Select Day
  selectDay(day: string): void {
    this.selectedDay = day;
    this.errorMessage = '';

    this.loadDailyStatuses();
  }

  // Update Routine Status
  updateRoutineStatus(
    routine: RoutineView,
    status: 'PENDING' | 'COMPLETED' | 'SKIPPED'
  ): void {

    if (!routine.id || routine.actionLoading) {
      return;
    }

    if (!this.canUpdateSelectedDate) {
      this.errorMessage =
        'Only today\'s routines can be updated.';
      return;
    }

    routine.actionLoading = true;
    this.errorMessage = '';

    this.weeklyRoutineService.updateStatus(
      routine.id,
      this.getSelectedDate(),
      status
    ).subscribe({
      next: (response) => {

        routine.completionStatus = response.status;
        routine.completedAt = response.completedAt;
        routine.actionLoading = false;

        this.showSuccess(
          status === 'COMPLETED'
            ? 'Routine completed successfully!'
            : status === 'SKIPPED'
              ? 'Routine skipped.'
              : 'Routine status reset.'
        );
      },
      error: (error) => {
        routine.actionLoading = false;

        this.errorMessage =
          error.error?.message ||
          'Unable to update routine status. Routine time may have expired.';

        this.loadDailyStatuses();
      }
    });
  }

  // Complete Routine
  completeRoutine(routine: RoutineView): void {
    this.updateRoutineStatus(routine, 'COMPLETED');
  }

  // Skip Routine
  skipRoutine(routine: RoutineView): void {
    this.updateRoutineStatus(routine, 'SKIPPED');
  }

  // Reset Routine
  resetRoutine(routine: RoutineView): void {
    this.updateRoutineStatus(routine, 'PENDING');
  }

  // Get Status Label
  getStatusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      PENDING: 'Pending',
      COMPLETED: 'Completed',
      MISSED: 'Missed',
      SKIPPED: 'Skipped'
    };

    return labels[status] || 'Pending';
  }

  // Open Add Modal
  openAddRoutine(): void {
    this.editingRoutineId = null;

    this.form = {
      ...this.getEmptyForm(),
      dayOfWeek: this.selectedDay
    };

    this.errorMessage = '';
    this.showModal = true;
  }

  // Open Edit Modal
  editRoutine(routine: WeeklyRoutine): void {
    if (!routine.id) {
      return;
    }

    this.editingRoutineId = routine.id;

    this.form = {
      title: routine.title,
      description: routine.description || '',
      dayOfWeek: routine.dayOfWeek,
      routineTime: routine.routineTime.substring(0, 5),
      category: routine.category || 'Personal',
      priority: routine.priority || 'Medium',
      reminderEnabled: routine.reminderEnabled ?? false,
      reminderMinutesBefore: routine.reminderMinutesBefore ?? 10,
      durationMinutes: routine.durationMinutes ?? 30
    };

    this.errorMessage = '';
    this.showModal = true;
  }

  // Save Routine
  saveRoutine(): void {
    if (this.saving) {
      return;
    }

    if (!this.form.title.trim()) {
      this.errorMessage = 'Routine title is required.';
      return;
    }

    if (!this.form.dayOfWeek || !this.form.routineTime) {
      this.errorMessage = 'Please select day and time.';
      return;
    }

    if (![5, 10, 15, 30].includes(this.form.reminderMinutesBefore)) {
      this.errorMessage = 'Select a valid reminder time.';
      return;
    }

    if (
      !this.form.durationMinutes ||
      this.form.durationMinutes < 1 ||
      this.form.durationMinutes > 1440
    ) {
      this.errorMessage =
        'Duration must be between 1 and 1440 minutes.';
      return;
    }

    const isEditing = this.editingRoutineId !== null;

    const payload: WeeklyRoutine = {
      title: this.form.title.trim(),
      description: this.form.description.trim(),
      dayOfWeek: this.form.dayOfWeek,
      routineTime: this.form.routineTime,
      category: this.form.category,
      priority: this.form.priority,
      reminderEnabled: this.form.reminderEnabled,
      reminderMinutesBefore: this.form.reminderMinutesBefore,
      durationMinutes: this.form.durationMinutes
    };

    this.saving = true;
    this.errorMessage = '';

    const request = isEditing
      ? this.weeklyRoutineService.updateRoutine(
          this.editingRoutineId!,
          payload
        )
      : this.weeklyRoutineService.addRoutine(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.closeModal();

        this.selectedDay = payload.dayOfWeek;

        this.loadRoutines();

        this.showSuccess(
          isEditing
            ? 'Routine updated successfully.'
            : 'Routine created successfully.'
        );
      },
      error: (error) => {
        this.saving = false;

        this.errorMessage =
          error.error?.message || 'Unable to save routine.';
      }
    });
  }

  // Delete Routine
  deleteRoutine(routine: WeeklyRoutine): void {
    if (!routine.id || this.deletingId !== null) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${routine.title}"?`
    );

    if (!confirmed) {
      return;
    }

    this.deletingId = routine.id;
    this.errorMessage = '';

    this.weeklyRoutineService.deleteRoutine(routine.id).subscribe({
      next: () => {
        this.deletingId = null;
        this.loadRoutines();
        this.showSuccess('Routine deleted successfully.');
      },
      error: (error) => {
        this.deletingId = null;

        this.errorMessage =
          error.error?.message || 'Unable to delete routine.';
      }
    });
  }

  // Close Modal
  closeModal(): void {
    this.showModal = false;
    this.editingRoutineId = null;
    this.form = this.getEmptyForm();
    this.errorMessage = '';
  }

  // Success Message
  private showSuccess(message: string): void {
    this.successMessage = message;

    if (this.successTimer) {
      clearTimeout(this.successTimer);
    }

    this.successTimer = setTimeout(() => {
      this.successMessage = '';
    }, 3000);
  }

  // Format Time
  formatTime(time: string): string {
    if (!time) {
      return '';
    }

    const [hours, minutes] = time.split(':');

    const date = new Date();
    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  // Track By
  trackByRoutineId(
    index: number,
    routine: WeeklyRoutine
  ): number {
    return routine.id ?? index;
  }

  // ==============================
  // WEEKLY SUMMARY
  // ==============================

  // Load Weekly Status Summary
  loadWeeklyStatusSummary(): void {

    const startDate = this.formatDate(this.getWeekStartDate());
    const endDate = this.getWeekEndDate();

    this.weeklyRoutineService.getWeeklyStatusSummary(
      startDate,
      endDate
    ).subscribe({

      next: (response) => {

        // Backend List<Object[]> format:
        // ["COMPLETED", 5]

        const rows = response as unknown as [string, number][];

        this.weeklySummary = {
          PENDING: 0,
          COMPLETED: 0,
          MISSED: 0,
          SKIPPED: 0
        };

        (rows || []).forEach(row => {

          const status = String(row[0]).toUpperCase();
          const count = Number(row[1]) || 0;

          if (status in this.weeklySummary) {
            this.weeklySummary[
              status as keyof typeof this.weeklySummary
            ] = count;
          }

        });

      },

      error: (error) => {
        this.summaryError =
          error.error?.message ||
          'Unable to load weekly summary.';
      }

    });
  }

  // Load Daily Status Summary
  loadDailyStatusSummary(): void {

    const startDate = this.formatDate(this.getWeekStartDate());
    const endDate = this.getWeekEndDate();

    this.summaryLoading = true;
    this.summaryError = '';

    this.weeklyRoutineService.getDailyStatusSummary(
      startDate,
      endDate
    ).subscribe({

      next: (response) => {

        // Backend List<Object[]> format:
        // ["2026-12-26", "COMPLETED", 2]

        const rows = response as unknown as [
          string,
          string,
          number
        ][];

        const summaryMap = new Map<string, {
          routineDate: string;
          PENDING: number;
          COMPLETED: number;
          MISSED: number;
          SKIPPED: number;
        }>();

        (rows || []).forEach(row => {

          const date = String(row[0]);
          const status = String(row[1]).toUpperCase();
          const count = Number(row[2]) || 0;

          if (!summaryMap.has(date)) {

            summaryMap.set(date, {
              routineDate: date,
              PENDING: 0,
              COMPLETED: 0,
              MISSED: 0,
              SKIPPED: 0
            });

          }

          const daySummary = summaryMap.get(date)!;

          if (status in daySummary) {
            daySummary[
              status as 'PENDING' | 'COMPLETED' | 'MISSED' | 'SKIPPED'
            ] = count;
          }

        });

        this.dailySummary = Array.from(
          summaryMap.values()
        );

        this.summaryLoading = false;

      },

      error: (error) => {

        this.summaryLoading = false;

        this.summaryError =
          error.error?.message ||
          'Unable to load daily summary.';

      }

    });
  }

  // Load Both Summaries
  loadWeeklySummaries(): void {
    this.loadWeeklyStatusSummary();
    this.loadDailyStatusSummary();
  }

  // Weekly Total
  get weeklySummaryTotal(): number {

    return (
      this.weeklySummary.PENDING +
      this.weeklySummary.COMPLETED +
      this.weeklySummary.MISSED +
      this.weeklySummary.SKIPPED
    );

  }

  // Weekly Completion Percentage
  get weeklySummaryPercentage(): number {

    if (this.weeklySummaryTotal === 0) {
      return 0;
    }

    return Math.round(
      (this.weeklySummary.COMPLETED /
        this.weeklySummaryTotal) * 100
    );

  }

  // Get Daily Summary By Date
  getDailySummary(date: string) {

    return this.dailySummary.find(
      item => item.routineDate === date
    ) || {
      routineDate: date,
      PENDING: 0,
      COMPLETED: 0,
      MISSED: 0,
      SKIPPED: 0
    };

  }

  // Daily Completion Percentage
  getDailyCompletionPercentage(date: string): number {

    const summary = this.getDailySummary(date);

    const total =
      summary.PENDING +
      summary.COMPLETED +
      summary.MISSED +
      summary.SKIPPED;

    if (total === 0) {
      return 0;
    }

    return Math.round(
      (summary.COMPLETED / total) * 100
    );

  }

  // ==============================
  // WEEKLY HISTORY
  // ==============================

  // Load Weekly History
loadWeeklyHistory(): void {

  this.historyLoading = true;
  this.historyError = '';

this.loadWeeklyAnalytics();

  const startDate = this.getWeekStartDate();

  const endDate = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate() + 6
  );

  this.weeklyRoutineService.getWeeklyHistory(
    this.formatDate(startDate),
    this.formatDate(endDate)
  ).subscribe({

    next: (response) => {
      this.weeklyHistory = response || [];
      this.historyLoading = false;
    },

    error: (error) => {
      this.historyLoading = false;

      this.historyError =
        error.error?.message ||
        'Unable to load weekly history.';
    }

  });
}

  // Open Weekly History
  openWeeklyHistory(): void {
    this.showWeeklyHistory = true;
    this.selectedHistoryDay = 'All';

    this.loadWeeklyHistory();
  }

  // Close Weekly History
  closeWeeklyHistory(): void {
    this.showWeeklyHistory = false;
  }

  // Filter History By Day
  get filteredWeeklyHistory(): RoutineCompletion[] {
    if (this.selectedHistoryDay === 'All') {
      return this.weeklyHistory;
    }

    return this.weeklyHistory.filter(item =>
      item.routineDaySnapshot === this.selectedHistoryDay
    );
  }

  // Completed History Count
  get historyCompletedCount(): number {
    return this.weeklyHistory.filter(
      item => item.status === 'COMPLETED'
    ).length;
  }

  // Missed History Count
  get historyMissedCount(): number {
    return this.weeklyHistory.filter(
      item => item.status === 'MISSED'
    ).length;
  }

  // Skipped History Count
  get historySkippedCount(): number {
    return this.weeklyHistory.filter(
      item => item.status === 'SKIPPED'
    ).length;
  }

  // Pending History Count
  get historyPendingCount(): number {
    return this.weeklyHistory.filter(
      item => item.status === 'PENDING'
    ).length;
  }

  // Total History Count
  get historyTotalCount(): number {
    return this.weeklyHistory.length;
  }

  // Weekly Completion Percentage
  get historyCompletionPercentage(): number {
    const total = this.historyTotalCount;

    if (total === 0) {
      return 0;
    }

    return Math.round(
      (this.historyCompletedCount / total) * 100
    );
  }

  // Get History By Day
  getHistoryByDay(day: string): RoutineCompletion[] {
    return this.weeklyHistory
      .filter(item =>
        item.routineDaySnapshot === day
      )
      .sort((a, b) =>
        (a.routineTimeSnapshot || '').localeCompare(
          b.routineTimeSnapshot || ''
        )
      );
  }

}
