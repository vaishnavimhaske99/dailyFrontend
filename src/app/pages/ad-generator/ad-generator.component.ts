
import { Component, OnInit } from '@angular/core';
import { TaskService } from '../../services/task.service';

interface DailyTask {
  id: number;
  title: string;
  description: string;
  date: string;
  time: string;
  category: string;
  priority: string;
  status: string;
}

@Component({
  selector: 'app-ad-generator',
  templateUrl: './ad-generator.component.html',
  styleUrls: ['./ad-generator.component.css']
})
export class AdGeneratorComponent implements OnInit {

  currentDate: Date = new Date();
  tasks: DailyTask[] = [];

  taskTitle = '';
  taskDescription = '';
  taskDate = '';
  taskTime = '';
  taskCategory = 'Personal';
  taskPriority = 'Medium';

  editingTaskId: number | null = null;
  selectedFilter = 'All';
  searchText = '';

  constructor(private taskService: TaskService) {}

  ngOnInit(): void {
    this.taskDate = this.getTodayDate();
    this.loadTasks();
  }

  getTodayDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  loadTasks(): void {
    this.taskService.getAllTasks().subscribe({
      next: (response: any[]) => {
        this.tasks = response.map(task => ({
          id: task.id,
          title: task.title,
          description: task.description || '',
          date: task.taskDate,
          time: task.taskTime,
          category: task.category,
          priority: task.priority,
          status: task.status
        }));
      },
      error: (error) => {
        console.error('Error loading tasks:', error);
        alert('Unable to load tasks. Please check Backend.');
      }
    });
  }

  saveTask(): void {

    if (!this.taskTitle.trim()) {
      alert('Please enter task title.');
      return;
    }

    if (!this.taskDate || !this.taskTime) {
      alert('Please select task date and time.');
      return;
    }

    const taskData = {
      title: this.taskTitle.trim(),
      description: this.taskDescription.trim(),
      date: this.taskDate,
      time: this.taskTime,
      category: this.taskCategory,
      priority: this.taskPriority,
      status: this.editingTaskId !== null
  ? this.tasks.find(task => task.id === this.editingTaskId)?.status || 'Pending'
  : 'Pending'
    };

    if (this.editingTaskId !== null) {

      const existingTask = this.tasks.find(
        task => task.id === this.editingTaskId
      );

      if (!existingTask) {
        alert('Task not found.');
        return;
      }

      this.taskService.updateTask(this.editingTaskId, {
        ...existingTask,
        ...taskData
      }).subscribe({
        next: () => {
          alert('Task updated successfully!');
          this.resetForm();
          this.loadTasks();
        },
        error: (error) => {
          console.error('Update error:', error);
          alert('Unable to update task.');
        }
      });

    } else {

      this.taskService.addTask(taskData).subscribe({
        next: () => {
          alert('Task added successfully!');
          this.resetForm();
          this.loadTasks();
        },
        error: (error) => {
          console.error('Save error:', error);
          alert('Unable to save task.');
        }
      });
    }
  }

  editTask(task: DailyTask): void {
    this.editingTaskId = task.id;

    this.taskTitle = task.title;
    this.taskDescription = task.description;
    this.taskDate = task.date;
    this.taskTime = task.time;
    this.taskCategory = task.category;
    this.taskPriority = task.priority;

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  deleteTask(id: number): void {
    const confirmed = confirm('Are you sure you want to delete this task?');

    if (confirmed) {
      this.taskService.deleteTask(id).subscribe({
        next: () => {
          alert('Task deleted successfully!');

          if (this.editingTaskId === id) {
            this.resetForm();
          }

          this.loadTasks();
        },
        error: (error) => {
          console.error('Delete error:', error);
          alert('Unable to delete task.');
        }
      });
    }
  }

  toggleTask(id: number): void {
    const task = this.tasks.find(item => item.id === id);

    if (!task) return;

    const newStatus =
      task.status === 'Completed' ? 'Pending' : 'Completed';

    this.taskService.updateTaskStatus(id, newStatus).subscribe({
      next: () => this.loadTasks(),
      error: (error) => {
        console.error('Status update error:', error);
        alert('Unable to update task status.');
      }
    });
  }

  resetForm(): void {
    this.taskTitle = '';
    this.taskDescription = '';
    this.taskDate = this.getTodayDate();
    this.taskTime = '';
    this.taskCategory = 'Personal';
    this.taskPriority = 'Medium';
    this.editingTaskId = null;
  }

  getFilteredTasks(): DailyTask[] {
    return this.tasks.filter(task => {

      const matchesFilter =
        this.selectedFilter === 'All' ||
        task.status === this.selectedFilter;

      const search = this.searchText.toLowerCase();

      const matchesSearch =
        task.title.toLowerCase().includes(search) ||
        task.category.toLowerCase().includes(search);

      return matchesFilter && matchesSearch;

    }).sort((a, b) => a.time.localeCompare(b.time));
  }

  getCompletedCount(): number {
    return this.tasks.filter(
      task => task.status === 'Completed'
    ).length;
  }

  getPendingCount(): number {
    return this.tasks.filter(
      task => task.status === 'Pending'
    ).length;
  }
}
