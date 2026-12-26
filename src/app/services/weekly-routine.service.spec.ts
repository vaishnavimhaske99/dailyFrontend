import { TestBed } from '@angular/core/testing';

import { WeeklyRoutineService } from './weekly-routine.service';

describe('WeeklyRoutineService', () => {
  let service: WeeklyRoutineService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(WeeklyRoutineService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
