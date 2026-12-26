
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { TaskService } from '../../services/task.service';
import {
  HabitService,
  Habit as HabitModel
} from '../../services/habit.service';
import { WeeklyRoutineService } from '../../services/weekly-routine.service';

interface RoutineTask {
  id: number;
  title: string;
  time: string;
  date: string;
  category: string;
  priority: string;
  status: string;
  description: string;
}

interface Habit {
  id: number;
  title: string;
  description: string;
  icon: string;
  completed: number;
  target: number;
  isCompletedToday: boolean;
  streak: number;
}

interface Achievement {
  id: number;
  title: string;
  icon: string;
  description: string;
  unlocked: boolean;
}

interface RoutineAnalyticsDay {
  routineDate: string;
  PENDING: number;
  COMPLETED: number;
  MISSED: number;
  SKIPPED: number;
}

type RoutineStatus = 'PENDING' | 'COMPLETED' | 'MISSED' | 'SKIPPED';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {

  Math = Math;

  userName = 'User';
  currentStreak = 0;

  weeklyCompleted = 0;
  weeklyTotal = 0;

  allTasks: RoutineTask[] = [];
  todayTasks: RoutineTask[] = [];
  upcomingTasks: RoutineTask[] = [];

  habits: Habit[] = [];
  achievements: Achievement[] = [];

  loading = false;
  habitLoading = false;
  habitActionLoadingId: number | null = null;

  showToast = false;
  toastMessage = '';

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  // =====================================
  // WEEKLY TASK + HABIT PROGRESS
  // =====================================

  weeklyTaskTotal = 0;
  weeklyTaskCompleted = 0;

  weeklyHabitTotal = 0;
  weeklyHabitCompleted = 0;

  totalCompletedHabits = 0;

  get overallWeeklyTotal(): number {
    return this.weeklyTaskTotal +
      this.routineWeeklyTotal +
      this.weeklyHabitTotal;
  }

  get overallWeeklyCompleted(): number {
    return this.weeklyTaskCompleted +
      this.routineWeeklyCompleted +
      this.weeklyHabitCompleted;
  }

  get overallWeeklyProgress(): number {

    if (this.overallWeeklyTotal === 0) {
      return 0;
    }

    return Math.round(
      (this.overallWeeklyCompleted / this.overallWeeklyTotal) * 100
    );
  }

  get weeklyProgressMessage(): string {

    const progress = this.overallWeeklyProgress;

    if (progress >= 100) {
      return 'Amazing! 🏆';
    }

    if (progress >= 75) {
      return 'Excellent Work! 🎉';
    }

    if (progress >= 50) {
      return 'Great Progress! 🌟';
    }

    if (progress >= 25) {
      return 'Keep Going! 💪';
    }

    return 'Start Your Journey! 🌱';
  }

  get weeklyProgressDescription(): string {

    if (this.overallWeeklyTotal === 0) {
      return 'Add activities to start tracking your progress.';
    }

    return 'Every small step brings you closer to your goals.';
  }

  // =====================================
  // ACHIEVEMENTS
  // =====================================

  get unlockedAchievements(): number {
    return this.achievements.filter(
      achievement => achievement.unlocked
    ).length;
  }

  get achievementProgress(): number {

    if (this.achievements.length === 0) {
      return 0;
    }

    return Math.round(
      (this.unlockedAchievements / this.achievements.length) * 100
    );
  }

  // =====================================
  // WEEKLY ROUTINE ANALYTICS
  // =====================================

  routineAnalyticsLoading = false;
  routineAnalyticsError = '';

  weeklyRoutineSummary: Record<RoutineStatus, number> = {
    PENDING: 0,
    COMPLETED: 0,
    MISSED: 0,
    SKIPPED: 0
  };

  previousRoutineSummary: Record<RoutineStatus, number> = {
    PENDING: 0,
    COMPLETED: 0,
    MISSED: 0,
    SKIPPED: 0
  };

  dailyRoutineSummary: RoutineAnalyticsDay[] = [];

  routineWeekLabel = '';

  constructor(
    private router: Router,
    private taskService: TaskService,
    private habitService: HabitService,
    private weeklyRoutineService: WeeklyRoutineService
  ) {}

  // =====================================
  // INITIALIZATION
  // =====================================

  ngOnInit(): void {

    const user = JSON.parse(
      localStorage.getItem('user') || '{}'
    );

    if (!user.id) {
      this.router.navigate(['/login']);
      return;
    }

    this.userName = user.fullName || 'User';

    this.initializeAchievements();

    this.showSuccessToast();

    this.loadDashboardData();
    this.loadHabits();
    this.loadWeeklyRoutineAnalytics();
  }

  // =====================================
  // TOAST
  // =====================================

  showSuccessToast(): void {

    const navigation = history.state;

    if (navigation?.toast?.message) {

      this.showMessage(navigation.toast.message);

      window.history.replaceState(
        {},
        document.title
      );
    }
  }

  showMessage(message: string): void {

    this.toastMessage = message;
    this.showToast = true;

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }

    this.toastTimer = setTimeout(() => {
      this.showToast = false;
    }, 3500);
  }

  closeToast(): void {

    this.showToast = false;

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  // =====================================
  // TASK GETTERS
  // =====================================

  get completedTasks(): number {

    return this.todayTasks.filter(
      task => task.status === 'Completed'
    ).length;
  }

  get pendingTasks(): number {

    return this.todayTasks.filter(
      task => task.status === 'Pending'
    ).length;
  }

  // =====================================
  // HABIT GETTERS
  // =====================================

  get completedHabits(): number {

    return this.habits.filter(
      habit => habit.isCompletedToday
    ).length;
  }

  get pendingHabits(): number {

    return this.habits.filter(
      habit => !habit.isCompletedToday
    ).length;
  }

  get todayCompletedHabits(): Habit[] {

    return this.habits.filter(
      habit => habit.isCompletedToday
    );
  }

  get habitProgress(): number {

    if (this.habits.length === 0) {
      return 0;
    }

    return Math.round(
      (this.completedHabits / this.habits.length) * 100
    );
  }

  // =====================================
  // ACHIEVEMENT INITIALIZATION
  // =====================================

  initializeAchievements(): void {

    this.achievements = [

      {
        id: 1,
        title: 'First Step',
        icon: '🌱',
        description: 'Complete your first task',
        unlocked: false
      },

      {
        id: 2,
        title: '3 Day Streak',
        icon: '🔥',
        description: 'Maintain a 3 day activity streak',
        unlocked: false
      },

      {
        id: 3,
        title: '7 Day Streak',
        icon: '⭐',
        description: 'Maintain a 7 day activity streak',
        unlocked: false
      },

      {
        id: 4,
        title: 'Task Master',
        icon: '🎯',
        description: 'Complete 10 tasks',
        unlocked: false
      },

      {
        id: 5,
        title: 'Productivity Pro',
        icon: '🏆',
        description: 'Complete 50 tasks',
        unlocked: false
      }

    ];
  }

  updateAchievements(): void {

    const completedTaskCount = this.allTasks.filter(
      task => task.status === 'Completed'
    ).length;

    this.achievements = [

      {
        id: 1,
        title: 'First Step',
        icon: '🌱',
        description: 'Complete your first task',
        unlocked: completedTaskCount >= 1
      },

      {
        id: 2,
        title: '3 Day Streak',
        icon: '🔥',
        description: 'Maintain a 3 day activity streak',
        unlocked: this.currentStreak >= 3
      },

      {
        id: 3,
        title: '7 Day Streak',
        icon: '⭐',
        description: 'Maintain a 7 day activity streak',
        unlocked: this.currentStreak >= 7
      },

      {
        id: 4,
        title: 'Task Master',
        icon: '🎯',
        description: 'Complete 10 tasks',
        unlocked: completedTaskCount >= 10
      },

      {
        id: 5,
        title: 'Productivity Pro',
        icon: '🏆',
        description: 'Complete 50 tasks',
        unlocked: completedTaskCount >= 50
      }

    ];
  }

  // =====================================
  // DATE HELPERS
  // =====================================

  getTodayDate(): string {

    const today = new Date();

    return this.formatDate(today);
  }

  private formatDate(date: Date): string {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private getWeekStart(date: Date): Date {

    const start = new Date(date);

    start.setHours(0, 0, 0, 0);

    // Sunday to Saturday
    start.setDate(start.getDate() - start.getDay());

    return start;
  }

  private getWeekEnd(start: Date): Date {

    const end = new Date(start);

    end.setDate(end.getDate() + 6);

    return end;
  }

  // =====================================
  // ROUTINE SUMMARY GETTERS
  // =====================================

  get routineWeeklyTotal(): number {

    return Object.values(this.weeklyRoutineSummary)
      .reduce((total, count) => total + count, 0);
  }

  get routineWeeklyCompleted(): number {
    return this.weeklyRoutineSummary.COMPLETED;
  }

  get routineWeeklyPending(): number {
    return this.weeklyRoutineSummary.PENDING;
  }

  get routineWeeklyMissed(): number {
    return this.weeklyRoutineSummary.MISSED;
  }

  get routineWeeklySkipped(): number {
    return this.weeklyRoutineSummary.SKIPPED;
  }

  get routineCompletionPercentage(): number {

    if (this.routineWeeklyTotal === 0) {
      return 0;
    }

    return Math.round(
      (this.routineWeeklyCompleted / this.routineWeeklyTotal) * 100
    );
  }

  get previousRoutineTotal(): number {

    return Object.values(this.previousRoutineSummary)
      .reduce((total, count) => total + count, 0);
  }

  get previousRoutineCompletionPercentage(): number {

    if (this.previousRoutineTotal === 0) {
      return 0;
    }

    return Math.round(
      (this.previousRoutineSummary.COMPLETED /
        this.previousRoutineTotal) * 100
    );
  }

  get routineCompletionDifference(): number {

    return this.routineCompletionPercentage -
      this.previousRoutineCompletionPercentage;
  }

  get bestRoutineDay(): string {

    const daysWithData = this.dailyRoutineSummary.filter(day =>
      this.getRoutineDailyTotal(day) > 0
    );

    if (daysWithData.length === 0) {
      return 'No Data';
    }

    const bestDay = [...daysWithData].sort((a, b) => {

      const rateA = a.COMPLETED / this.getRoutineDailyTotal(a);
      const rateB = b.COMPLETED / this.getRoutineDailyTotal(b);

      return rateB - rateA;

    })[0];

    if (bestDay.COMPLETED === 0) {
      return 'No Completions';
    }

    return new Date(
      bestDay.routineDate + 'T12:00:00'
    ).toLocaleDateString('en-IN', {
      weekday: 'long'
    });
  }

  getRoutineDailyPercentage(day: RoutineAnalyticsDay): number {

    const total = this.getRoutineDailyTotal(day);

    if (total === 0) {
      return 0;
    }

    return Math.round((day.COMPLETED / total) * 100);
  }

  getRoutineDailyTotal(day: RoutineAnalyticsDay): number {

    return day.PENDING + day.COMPLETED +
      day.MISSED + day.SKIPPED;
  }

  // =====================================
  // LOAD WEEKLY ROUTINE ANALYTICS
  // =====================================

  loadWeeklyRoutineAnalytics(): void {

    this.routineAnalyticsLoading = true;
    this.routineAnalyticsError = '';

    const today = new Date();

    const currentWeekStart = this.getWeekStart(today);
    const currentWeekEnd = this.getWeekEnd(currentWeekStart);

    const previousWeekStart = new Date(currentWeekStart);
    previousWeekStart.setDate(
      previousWeekStart.getDate() - 7
    );

    const previousWeekEnd = this.getWeekEnd(previousWeekStart);

    const startDate = this.formatDate(currentWeekStart);
    const endDate = this.formatDate(currentWeekEnd);

    this.routineWeekLabel = `${startDate} - ${endDate}`;

    let completedRequests = 0;

    const finishRequest = () => {

      completedRequests++;

      if (completedRequests === 3) {
        this.routineAnalyticsLoading = false;
        this.updateAchievements();
      }
    };

    // Current Week Summary
    this.weeklyRoutineService
      .getWeeklyStatusSummary(startDate, endDate)
      .subscribe({

        next: (response: any[]) => {

          this.weeklyRoutineSummary = {
            PENDING: 0,
            COMPLETED: 0,
            MISSED: 0,
            SKIPPED: 0
          };

          (response as [string, number][]).forEach(row => {

            const status = row[0] as RoutineStatus;
            const count = Number(row[1]) || 0;

            if (status in this.weeklyRoutineSummary) {
              this.weeklyRoutineSummary[status] = count;
            }
          });

          finishRequest();
        },

        error: error => {

          console.error('Current Routine Summary Error:', error);

          this.routineAnalyticsError =
            'Unable to load current week analytics.';

          finishRequest();
        }

      });

    // Daily Performance
    this.weeklyRoutineService
      .getDailyStatusSummary(startDate, endDate)
      .subscribe({

        next: (response: any[]) => {

          const dailyMap = new Map<string, RoutineAnalyticsDay>();

          (response as [string, string, number][]).forEach(row => {

            const date = row[0];
            const status = row[1] as RoutineStatus;
            const count = Number(row[2]) || 0;

            if (!dailyMap.has(date)) {

              dailyMap.set(date, {
                routineDate: date,
                PENDING: 0,
                COMPLETED: 0,
                MISSED: 0,
                SKIPPED: 0
              });
            }

            const day = dailyMap.get(date)!;

            if (status in day) {
              day[status] = count;
            }
          });

          this.dailyRoutineSummary = [];

          for (let i = 0; i < 7; i++) {

            const date = new Date(currentWeekStart);
            date.setDate(date.getDate() + i);

            const dateString = this.formatDate(date);

            this.dailyRoutineSummary.push(
              dailyMap.get(dateString) || {
                routineDate: dateString,
                PENDING: 0,
                COMPLETED: 0,
                MISSED: 0,
                SKIPPED: 0
              }
            );
          }

          finishRequest();
        },

        error: error => {

          console.error('Daily Routine Summary Error:', error);

          this.routineAnalyticsError =
            'Unable to load daily routine performance.';

          finishRequest();
        }

      });

    // Previous Week Summary
    this.weeklyRoutineService
      .getWeeklyStatusSummary(
        this.formatDate(previousWeekStart),
        this.formatDate(previousWeekEnd)
      )
      .subscribe({

        next: (response: any[]) => {

          this.previousRoutineSummary = {
            PENDING: 0,
            COMPLETED: 0,
            MISSED: 0,
            SKIPPED: 0
          };

          (response as [string, number][]).forEach(row => {

            const status = row[0] as RoutineStatus;
            const count = Number(row[1]) || 0;

            if (status in this.previousRoutineSummary) {
              this.previousRoutineSummary[status] = count;
            }
          });

          finishRequest();
        },

        error: error => {

          console.error('Previous Routine Summary Error:', error);

          finishRequest();
        }

      });
  }

  // =====================================
  // LOAD DASHBOARD TASKS
  // =====================================

  loadDashboardData(): void {

    this.loading = true;

    this.taskService.getAllTasks().subscribe({

      next: (response: any[]) => {

        this.allTasks = response.map(task => ({
          id: task.id,
          title: task.title,
          description: task.description || '',
          date: task.taskDate,
          time: task.taskTime,
          category: task.category || 'General',
          priority: task.priority || 'Medium',
          status: task.status
        }));

        const today = this.getTodayDate();

        this.todayTasks = this.allTasks
          .filter(task => task.date === today)
          .sort((a, b) => a.time.localeCompare(b.time));

        this.upcomingTasks = this.allTasks
          .filter(task => task.date > today)
          .sort((a, b) => {

            const dateCompare = a.date.localeCompare(b.date);

            return dateCompare !== 0
              ? dateCompare
              : a.time.localeCompare(b.time);
          });

        // Weekly Task Progress - Sunday to Saturday
        const startOfWeek = this.getWeekStart(new Date());
        const endOfWeek = new Date(startOfWeek);

        endOfWeek.setDate(endOfWeek.getDate() + 7);

        const weeklyTasks = this.allTasks.filter(task => {

          const taskDate = new Date(task.date + 'T00:00:00');

          return taskDate >= startOfWeek &&
            taskDate < endOfWeek;
        });

        this.weeklyTaskTotal = weeklyTasks.length;

        this.weeklyTaskCompleted = weeklyTasks.filter(
          task => task.status === 'Completed'
        ).length;

        this.weeklyTotal = this.weeklyTaskTotal;
        this.weeklyCompleted = this.weeklyTaskCompleted;

        this.calculateCurrentStreak();
        this.updateAchievements();

        this.loading = false;
      },

      error: error => {

        console.error('Dashboard API Error:', error);

        this.loading = false;
        this.showMessage('Unable to load dashboard tasks.');
      }

    });
  }

  // =====================================
  // LOAD HABITS
  // =====================================

  loadHabits(): void {

    this.habitLoading = true;

    this.weeklyHabitTotal = 0;
    this.weeklyHabitCompleted = 0;
    this.totalCompletedHabits = 0;

    this.habitService.getHabits().subscribe({

      next: (response: HabitModel[]) => {

        this.habits = response.map(habit => ({
          id: habit.id!,
          title: habit.title,
          description: habit.description || '',
          icon: habit.icon || '🌱',
          completed: 0,
          target: habit.target || 1,
          isCompletedToday: false,
          streak: 0
        }));

        if (this.habits.length === 0) {
          this.habitLoading = false;
          this.updateAchievements();
          return;
        }

        const weekStart = this.getWeekStart(new Date());
        const weekEnd = this.getWeekEnd(weekStart);

        const startDate = this.formatDate(weekStart);
        const endDate = this.formatDate(weekEnd);

        this.weeklyHabitTotal = this.habits.length * 7;

        let completedRequests = 0;

        this.habits.forEach(habit => {

          this.habitService.getHabitHistory(habit.id).subscribe({

            next: (history: any[]) => {

              const completedDates = history.map(
                item => item.completionDate
              );

              const uniqueCompletedDates = [
                ...new Set(completedDates)
              ];

              habit.isCompletedToday =
                uniqueCompletedDates.includes(this.getTodayDate());

              habit.completed = habit.isCompletedToday ? 1 : 0;

              habit.streak = this.calculateHabitStreak(
                uniqueCompletedDates
              );

              // All-time completed habit records
              this.totalCompletedHabits +=
                uniqueCompletedDates.length;

              // Current week completed habits
              this.weeklyHabitCompleted +=
                uniqueCompletedDates.filter(date =>
                  date >= startDate && date <= endDate
                ).length;

              completedRequests++;

              if (completedRequests === this.habits.length) {

                this.habitLoading = false;
                this.updateAchievements();
              }
            },

            error: error => {

              console.error('Habit History Error:', error);

              completedRequests++;

              if (completedRequests === this.habits.length) {

                this.habitLoading = false;
                this.updateAchievements();
              }
            }

          });

        });

      },

      error: error => {

        console.error('Habit API Error:', error);

        this.habits = [];
        this.habitLoading = false;
        this.weeklyHabitTotal = 0;
        this.weeklyHabitCompleted = 0;
        this.updateAchievements();
      }

    });
  }

  // =====================================
  // HABIT STREAK
  // =====================================

  calculateHabitStreak(dates: string[]): number {

    const completedDates = new Set(dates);

    const currentDate = new Date();

    if (!completedDates.has(this.getTodayDate())) {
      currentDate.setDate(currentDate.getDate() - 1);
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

  // =====================================
  // DASHBOARD HABIT ACTION
  // =====================================

  toggleDashboardHabit(habit: Habit): void {

    if (this.habitActionLoadingId !== null) {
      return;
    }

    this.habitActionLoadingId = habit.id;

    const request = habit.isCompletedToday
      ? this.habitService.undoHabit(habit.id)
      : this.habitService.completeHabit(habit.id);

    request.subscribe({

      next: () => {

        this.habitActionLoadingId = null;

        this.showMessage(
          habit.isCompletedToday
            ? 'Habit completion undone.'
            : 'Great job! Habit completed.'
        );

        this.loadHabits();
      },

      error: error => {

        console.error('Habit Update Error:', error);

        this.habitActionLoadingId = null;

        this.showMessage(
          'Unable to update habit. Please try again.'
        );
      }

    });
  }

  // =====================================
  // TASK STREAK
  // =====================================

  calculateCurrentStreak(): void {

    const completedDates = new Set(
      this.allTasks
        .filter(task => task.status === 'Completed')
        .map(task => task.date)
    );

    let streak = 0;

    const currentDate = new Date();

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

    this.currentStreak = streak;
  }

  // =====================================
  // NAVIGATION
  // =====================================

  goToAction(type: string): void {

    switch (type) {

      case 'task':
        this.router.navigate(['/ad-generator']);
        break;

      case 'routine':
        this.router.navigate(['/campaigns']);
        break;

      case 'habit':
        this.router.navigate(['/templates']);
        break;

      case 'progress':
        this.router.navigate(['/history']);
        break;

      default:
        this.router.navigate(['/dashboard']);
    }
  }

  // =====================================
  // DESTROY
  // =====================================

  ngOnDestroy(): void {

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
  }

}
