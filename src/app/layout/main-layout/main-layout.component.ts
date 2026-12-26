
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { WeeklyRoutineService } from '../../services/weekly-routine.service';
import { ReminderSchedulerService } from '../../services/reminder-scheduler.service';

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.css']
})
export class MainLayoutComponent implements OnInit {

  userName = 'User';
  currentDate: Date = new Date();
  showLogoutModal = false;

  constructor(
    private router: Router,
    private weeklyRoutineService: WeeklyRoutineService,
    private reminderScheduler: ReminderSchedulerService
  ) {}

  ngOnInit(): void {
    this.currentDate = new Date();

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    this.userName = user.fullName || 'User';

    // Start weekly routine reminder scheduler
    this.loadReminderRoutines();
  }

  loadReminderRoutines(): void {
    this.weeklyRoutineService.getRoutines().subscribe({
      next: (routines) => {
        this.reminderScheduler.start(routines);
        console.log('Reminder scheduler started successfully.');
      },
      error: (error) => {
        console.error('Unable to load reminder routines:', error);
      }
    });
  }

  logout(): void {
    this.showLogoutModal = true;
  }

  cancelLogout(): void {
    this.showLogoutModal = false;
  }

  confirmLogout(): void {
    this.reminderScheduler.stop();

    localStorage.removeItem('user');
    this.showLogoutModal = false;
    this.router.navigate(['/login']);
  }
}
