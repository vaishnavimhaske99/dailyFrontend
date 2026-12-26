
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DailyTask {
  id?: number;
  title: string;
  description: string;
  date: string;
  time: string;
  category: string;
  priority: string;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {

  private apiUrl = 'http://localhost:8080/api/tasks';

  constructor(private http: HttpClient) {}

  private getUserId(): number {
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (!user.id) {
      throw new Error('User not logged in.');
    }

    return user.id;
  }

  getAllTasks(): Observable<any[]> {
    const userId = this.getUserId();

    return this.http.get<any[]>(
      `${this.apiUrl}?userId=${userId}`
    );
  }

  getTaskById(id: number): Observable<any> {
    const userId = this.getUserId();

    return this.http.get(
      `${this.apiUrl}/${id}?userId=${userId}`
    );
  }

  addTask(task: DailyTask): Observable<any> {
    const userId = this.getUserId();

    const payload = {
      title: task.title,
      description: task.description,
      taskDate: task.date,
      taskTime: task.time,
      category: task.category,
      priority: task.priority,
      status: task.status
    };

    return this.http.post(
      `${this.apiUrl}?userId=${userId}`,
      payload
    );
  }

  updateTask(id: number, task: DailyTask): Observable<any> {
    const userId = this.getUserId();

    const payload = {
      title: task.title,
      description: task.description,
      taskDate: task.date,
      taskTime: task.time,
      category: task.category,
      priority: task.priority
    };

    return this.http.put(
      `${this.apiUrl}/${id}?userId=${userId}`,
      payload
    );
  }

  updateTaskStatus(id: number, status: string): Observable<any> {
    const userId = this.getUserId();

    return this.http.patch(
      `${this.apiUrl}/${id}/status?status=${encodeURIComponent(status)}&userId=${userId}`,
      {}
    );
  }

  deleteTask(id: number): Observable<any> {
    const userId = this.getUserId();

    return this.http.delete(
      `${this.apiUrl}/${id}?userId=${userId}`
    );
  }
}