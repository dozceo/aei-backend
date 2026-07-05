"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authContextFromToken = authContextFromToken;
exports.publicAuthContext = publicAuthContext;
function authContextFromToken(uid, token) {
    const role = token.role;
    const linkedId = token.linkedId;
    return {
        uid,
        email: token.email,
        role,
        schoolId: token.schoolId,
        schools: token.schools,
        bookingId: role === 'student' ? linkedId : undefined,
        linkedId,
        childBookingIds: token.childBookingIds,
        claimsVersion: token.claimsVersion,
    };
}
function publicAuthContext(ctx) {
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
//# sourceMappingURL=auth-context.js.map