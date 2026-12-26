
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Habit {
  id?: number;
  title: string;
  description?: string;
  icon: string;
  target: number;
  completed?: number;
  isCompletedToday?: boolean;
  active?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class HabitService {

  private apiUrl = 'http://localhost:8080/api/habits';

  constructor(private http: HttpClient) {}

  private getUserId(): number {
    const user = JSON.parse(
      localStorage.getItem('user') || '{}'
    );

    if (!user.id) {
      throw new Error('User not logged in.');
    }

    return user.id;
  }

  // Get All Habits
  getHabits(): Observable<Habit[]> {
    const userId = this.getUserId();

    return this.http.get<Habit[]>(
      `${this.apiUrl}?userId=${userId}`
    );
  }

  // Add Habit
  addHabit(habit: Habit): Observable<Habit> {
    const userId = this.getUserId();

    return this.http.post<Habit>(
      `${this.apiUrl}?userId=${userId}`,
      habit
    );
  }

  // Update Habit
  updateHabit(id: number, habit: Habit): Observable<Habit> {
    const userId = this.getUserId();

    return this.http.put<Habit>(
      `${this.apiUrl}/${id}?userId=${userId}`,
      habit
    );
  }

  // Delete Habit
  deleteHabit(id: number): Observable<any> {
    const userId = this.getUserId();

    return this.http.delete(
      `${this.apiUrl}/${id}?userId=${userId}`
    );
  }

  // Complete Habit
  completeHabit(id: number): Observable<any> {
    const userId = this.getUserId();

    return this.http.post(
      `${this.apiUrl}/${id}/complete?userId=${userId}`,
      {}
    );
  }

  // Undo Habit
  undoHabit(id: number): Observable<any> {
    const userId = this.getUserId();

    return this.http.delete(
      `${this.apiUrl}/${id}/complete?userId=${userId}`
    );
  }

  // Get Habit History
  getHabitHistory(id: number): Observable<any[]> {
    const userId = this.getUserId();

    return this.http.get<any[]>(
      `${this.apiUrl}/${id}/history?userId=${userId}`
    );
  }
}
