"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const firestore_1 = require("firebase-admin/firestore");
const zod_1 = require("zod");
const firebase_1 = require("../../lib/firebase");
const auth_1 = require("../middleware/auth");
const error_handler_1 = require("../middleware/error-handler");
const router = (0, express_1.Router)();
const createSchema = zod_1.z.object({
    schoolId: zod_1.z.string().min(1),
    bookingId: zod_1.z.string().min(1),
    subjectId: zod_1.z.string().optional(),
    sessionId: zod_1.z.string().optional(),
    type: zod_1.z.string().default('rescue'),
    note: zod_1.z.string().optional(),
    status: zod_1.z.enum(['open', 'in_progress', 'closed']).default('open'),
});
router.get('/', auth_1.requireAuth, (0, error_handler_1.asyncHandler)(async (req, res) => {
    const schoolId = req.query.schoolId || req.auth.schoolId;
    const bookingId = req.query.bookingId;
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    if (!schoolId) {
        throw new error_handler_1.AppError('invalid-argument', 'schoolId is required.', 400);
    }
    let query = (0, firebase_1.getFirestoreDb)()
        .collection('interventions')
        .where('schoolId', '==', schoolId)
        .orderBy('updatedAt', 'desc')
        .limit(limit);
    if (bookingId) {
        query = (0, firebase_1.getFirestoreDb)()
            .collection('interventions')
            .where('schoolId', '==', schoolId)
            .where('bookingId', '==', bookingId)
            .limit(limit);
    }
    const snap = await query.get();
    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ ok: true, data });
}));
router.post('/', auth_1.requireAuth, (0, error_handler_1.asyncHandler)(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
        throw new error_handler_1.AppError('invalid-argument', 'Invalid intervention payload.', 400);
    }
    const payload = parsed.data;
    const ref = (0, firebase_1.getFirestoreDb)().collection('interventions').doc();
    await ref.set({
        ...payload,
        sessionId: payload.sessionId || payload.subjectId || null,
        createdBy: req.auth.uid,
        createdAt: firestore_1.FieldValue.serverTimestamp(),
        updatedAt: new Date().toISOString(),
    });
    res.status(201).json({ ok: true, id: ref.id });
}));
exports.default = router;
//# sourceMappingURL=interventions.js.map