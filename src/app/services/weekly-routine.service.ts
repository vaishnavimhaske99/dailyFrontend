
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// Weekly Routine Interface
export interface WeeklyRoutine {
  id?: number;
  title: string;
  description?: string;
  dayOfWeek: string;
  routineTime: string;
  category: string;
  priority: string;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
  durationMinutes: number;
  active?: boolean;
}

// Routine Completion Interface
export interface RoutineCompletion {
  id?: number;
  routineId?: number;
  routineDate: string;
  status: 'PENDING' | 'COMPLETED' | 'MISSED' | 'SKIPPED';
  completedAt?: string;
  updatedAt?: string;

  routineTitleSnapshot?: string;
  routineDaySnapshot?: string;
  routineTimeSnapshot?: string;
  durationMinutesSnapshot?: number;
}

// Weekly status summary
export interface WeeklyStatusSummary {
  status: 'PENDING' | 'COMPLETED' | 'MISSED' | 'SKIPPED';
  count: number;
}

// Daily status summary
export interface DailyStatusSummary {
  routineDate: string;
  status: 'PENDING' | 'COMPLETED' | 'MISSED' | 'SKIPPED';
  count: number;
}

@Injectable({
  providedIn: 'root'
})
export class WeeklyRoutineService {

  private apiUrl = 'http://localhost:8080/api/weekly-routines';

  constructor(private http: HttpClient) {}

  // Get Logged-in User ID
  private getUserId(): number {
    const user = JSON.parse(
      localStorage.getItem('user') || '{}'
    );

    if (!user.id) {
      throw new Error('User not logged in.');
    }

    return user.id;
  }

  // Get all weekly routines
  getRoutines(): Observable<WeeklyRoutine[]> {
    const userId = this.getUserId();

    return this.http.get<WeeklyRoutine[]>(
      `${this.apiUrl}?userId=${userId}`
    );
  }

  // Get routines by day
  getRoutinesByDay(day: string): Observable<WeeklyRoutine[]> {
    const userId = this.getUserId();

    return this.http.get<WeeklyRoutine[]>(
      `${this.apiUrl}/day/${day}?userId=${userId}`
    );
  }

  // Add routine
  addRoutine(routine: WeeklyRoutine): Observable<WeeklyRoutine> {
    const userId = this.getUserId();

    return this.http.post<WeeklyRoutine>(
      `${this.apiUrl}?userId=${userId}`,
      routine
    );
  }

  // Update routine
  updateRoutine(
    id: number,
    routine: WeeklyRoutine
  ): Observable<WeeklyRoutine> {
    const userId = this.getUserId();

    return this.http.put<WeeklyRoutine>(
      `${this.apiUrl}/${id}?userId=${userId}`,
      routine
    );
  }

  // Delete routine
  deleteRoutine(id: number): Observable<any> {
    const userId = this.getUserId();

    return this.http.delete(
      `${this.apiUrl}/${id}?userId=${userId}`
    );
  }

  // Complete / Skip / Reset Routine Status
  updateStatus(
    routineId: number,
    date: string,
    status: 'PENDING' | 'COMPLETED' | 'SKIPPED'
  ): Observable<RoutineCompletion> {

    const userId = this.getUserId();

    return this.http.put<RoutineCompletion>(
      `${this.apiUrl}/${routineId}/status`,
      {},
      {
        params: {
          userId: userId.toString(),
          date,
          status
        }
      }
    );
  }

  // Get Routine Completion History
  getRoutineHistory(
    routineId: number
  ): Observable<RoutineCompletion[]> {

    const userId = this.getUserId();

    return this.http.get<RoutineCompletion[]>(
      `${this.apiUrl}/${routineId}/history`,
      {
        params: {
          userId: userId.toString()
        }
      }
    );
  }

  // Get All Routines Status For Selected Date
  getDailyStatuses(
    date: string
  ): Observable<RoutineCompletion[]> {

    const userId = this.getUserId();

    return this.http.get<RoutineCompletion[]>(
      `${this.apiUrl}/daily-status`,
      {
        params: {
          userId: userId.toString(),
          date
        }
      }
    );
  }

  // Get Weekly Routine History
  getWeeklyHistory(
    startDate: string,
    endDate: string
  ): Observable<RoutineCompletion[]> {

    const userId = this.getUserId();

    return this.http.get<RoutineCompletion[]>(
      `${this.apiUrl}/history`,
      {
        params: {
          userId: userId.toString(),
          startDate,
          endDate
        }
      }
    );
  }

  // Get Weekly Status Summary
  getWeeklyStatusSummary(
    startDate: string,
    endDate: string
  ): Observable<WeeklyStatusSummary[]> {

    const userId = this.getUserId();

    return this.http.get<WeeklyStatusSummary[]>(
      `${this.apiUrl}/history/summary`,
      {
        params: {
          userId: userId.toString(),
          startDate,
          endDate
        }
      }
    );
  }

  // Get Daily Status Summary
  getDailyStatusSummary(
    startDate: string,
    endDate: string
  ): Observable<DailyStatusSummary[]> {

    const userId = this.getUserId();

    return this.http.get<DailyStatusSummary[]>(
      `${this.apiUrl}/history/daily-summary`,
      {
        params: {
          userId: userId.toString(),
          startDate,
          endDate
        }
      }
    );
  }
}
