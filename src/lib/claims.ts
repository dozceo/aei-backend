export const DEFAULT_SCHOOL = 'zero2dev';

export const STAFF_ROLES = [
  'super_admin',
  'school_admin',
  'principal',
  'hod',
  'class_teacher',
  'teacher',
] as const;

export function buildStaffClaims(membership: Record<string, unknown> | null | undefined, now = Date.now()) {
  if (!membership || membership.active === false) return null;
  const role = STAFF_ROLES.includes(membership.role as typeof STAFF_ROLES[number])
    ? (membership.role as string)
    : 'teacher';
  const schools =
    membership.schools && typeof membership.schools === 'object'
      ? (membership.schools as Record<string, string>)
      : membership.schoolId
        ? { [membership.schoolId as string]: role }
        : {};
  return {
    schoolId: (membership.schoolId as string) || Object.keys(schools)[0] || null,
    schools,
    role,
    linkedId: (membership.linkedId as string) || null,
    claimsVersion: now,
  };
}

export function buildStudentClaims(
  participantId: string,
  participantData: Record<string, unknown> = {},
  now = Date.now(),
) {
  const schoolId = (participantData.schoolId as string) || DEFAULT_SCHOOL;
  return {
    schoolId,
    schools: { [schoolId]: 'student' },
    role: 'student',
    linkedId: participantId,
    claimsVersion: now,
  };
}

export function buildParentClaims(
  children: Array<{ id: string; schoolId?: string }> = [],
  now = Date.now(),
) {
  const schoolId = (children[0] && children[0].schoolId) || DEFAULT_SCHOOL;
  return {
    schoolId,
    schools: { [schoolId]: 'parent' },
    role: 'parent',
    childBookingIds: children.map((c) => c.id),
    claimsVersion: now,
  };
}
