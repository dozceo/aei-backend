import { buildStaffClaims, buildStudentClaims, buildParentClaims, DEFAULT_SCHOOL } from '../claims';

describe('buildStaffClaims', () => {
  it('returns null for inactive or missing membership', () => {
    expect(buildStaffClaims(null)).toBeNull();
    expect(buildStaffClaims({ active: false, role: 'teacher' })).toBeNull();
  });

  it('falls back to teacher for an unrecognized role', () => {
    const claims = buildStaffClaims({ role: 'nonsense', schoolId: 'sch-1' });
    expect(claims?.role).toBe('teacher');
    expect(claims?.schoolId).toBe('sch-1');
  });

  it('preserves a recognized staff role', () => {
    const claims = buildStaffClaims({ role: 'principal', schoolId: 'sch-1' });
    expect(claims?.role).toBe('principal');
  });
});

describe('buildStudentClaims', () => {
  it('defaults to the shared school when none is given', () => {
    const claims = buildStudentClaims('student-1');
    expect(claims.schoolId).toBe(DEFAULT_SCHOOL);
    expect(claims.role).toBe('student');
    expect(claims.linkedId).toBe('student-1');
  });
});

describe('buildParentClaims', () => {
  it('collects child booking ids and school from the first child', () => {
    const claims = buildParentClaims([
      { id: 'child-1', schoolId: 'sch-2' },
      { id: 'child-2' },
    ]);
    expect(claims.schoolId).toBe('sch-2');
    expect(claims.childBookingIds).toEqual(['child-1', 'child-2']);
    expect(claims.role).toBe('parent');
  });
});
