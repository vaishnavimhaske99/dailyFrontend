import { TestBed } from '@angular/core/testing';

import { AdGeneratorService } from './ad-generator.service';

describe('AdGeneratorService', () => {
  let service: AdGeneratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AdGeneratorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
