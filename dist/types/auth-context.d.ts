export type UserRole = 'student' | 'parent' | 'teacher' | 'class_teacher' | 'hod' | 'principal' | 'school_admin' | 'super_admin';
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
export declare function authContextFromToken(uid: string, token: Record<string, unknown>): AuthContext;
export declare function publicAuthContext(ctx: AuthContext): {
    uid: string;
    email: string;
    role: string;
    schoolId: string;
    schools: Record<string, string>;
    bookingId: string;
    childBookingIds: string[];
    claimsVersion: number;
};
//# sourceMappingURL=auth-context.d.ts.map