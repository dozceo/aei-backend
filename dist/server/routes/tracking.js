"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const firestore_1 = require("firebase-admin/firestore");
const zod_1 = require("zod");
const firebase_1 = require("../../lib/firebase");
const auth_1 = require("../middleware/auth");
const error_handler_1 = require("../middleware/error-handler");
const router = (0, express_1.Router)();
const eventsSchema = zod_1.z.object({
    events: zod_1.z
        .array(zod_1.z.object({
        type: zod_1.z.string().min(1),
        ts: zod_1.z.string().optional(),
        bookingId: zod_1.z.string().optional(),
        schoolId: zod_1.z.string().optional(),
        payload: zod_1.z.record(zod_1.z.unknown()).optional(),
    }))
        .min(1)
        .max(100),
});
router.post('/events', auth_1.optionalAuth, (0, error_handler_1.asyncHandler)(async (req, res) => {
    const parsed = eventsSchema.safeParse(req.body);
    if (!parsed.success) {
        throw new error_handler_1.AppError('invalid-argument', 'events array is required.', 400);
    }
    const db = (0, firebase_1.getFirestoreDb)();
    const batch = db.batch();
    const ids = [];
    for (const event of parsed.data.events) {
        const ref = db.collection('student_events').doc();
        ids.push(ref.id);
        batch.set(ref, {
            ...event,
            ts: event.ts || new Date().toISOString(),
            uid: req.auth?.uid || null,
            bookingId: event.bookingId || req.auth?.bookingId || req.auth?.linkedId || null,
            schoolId: event.schoolId || req.auth?.schoolId || null,
            receivedAt: firestore_1.FieldValue.serverTimestamp(),
        });
    }
    await batch.commit();
    res.status(202).json({ ok: true, accepted: ids.length, ids });
}));
exports.default = router;
//# sourceMappingURL=tracking.js.map