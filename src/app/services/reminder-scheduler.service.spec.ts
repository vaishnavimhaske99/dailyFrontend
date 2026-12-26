import { TestBed } from '@angular/core/testing';

import { ReminderSchedulerService } from './reminder-scheduler.service';

describe('ReminderSchedulerService', () => {
  let service: ReminderSchedulerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ReminderSchedulerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
