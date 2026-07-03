export type UserRole =
  | 'student'
  | 'parent'
  | 'teacher'
  | 'class_teacher'
  | 'hod'
  | 'principal'
  | 'school_admin'
  | 'super_admin';

export interface AuthContext {
  uid: string;
  email?: string;
  role?: UserRole | string;
  schoolId?: string;
  schools?: Record<string, string>;
  bookingId?: string;
  linkedId?: string;
  childBookingIds?: string[];
  claimsVersion?: number;
}

export function authContextFromToken(
  uid: string,
  token: Record<string, unknown>,
): AuthContext {
  const role = token.role as string | undefined;
  const linkedId = token.linkedId as string | undefined;

  return {
    uid,
    email: token.email as string | undefined,
    role,
    schoolId: token.schoolId as string | undefined,
    schools: token.schools as Record<string, string> | undefined,
    bookingId: role === 'student' ? linkedId : undefined,
    linkedId,
    childBookingIds: token.childBookingIds as string[] | undefined,
    claimsVersion: token.claimsVersion as number | undefined,
  };
}

export function publicAuthContext(ctx: AuthContext) {
  return {
    uid: ctx.uid,
    email: ctx.email,
    role: ctx.role,
    schoolId: ctx.schoolId,
    schools: ctx.schools,
    bookingId: ctx.bookingId ?? ctx.linkedId,
    childBookingIds: ctx.childBookingIds,
    claimsVersion: ctx.claimsVersion,
  };
}
