
import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {

  email = '';
  password = '';
  loading = false;
  errorMessage = '';

  private apiUrl = 'http://localhost:8080/api/auth/login';

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  login(): void {

    this.errorMessage = '';

    if (!this.email.trim() || !this.password.trim()) {
      this.errorMessage = 'Please enter email and password.';
      return;
    }

    this.loading = true;

    const loginData = {
      email: this.email.trim(),
      password: this.password
    };

    this.http.post<any>(this.apiUrl, loginData).subscribe({

      next: (response) => {

        this.loading = false;

        localStorage.setItem('user', JSON.stringify(response));

        this.router.navigate(['/dashboard'], {
          state: {
            toast: {
              type: 'success',
              message: 'Welcome back! Login successful.'
            }
          }
        });

      },

      error: (error) => {

        this.loading = false;

        this.errorMessage =
          error.error?.message || 'Invalid email or password.';

      }

    });
  }
}
