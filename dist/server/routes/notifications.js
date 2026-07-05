"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const firestore_1 = require("firebase-admin/firestore");
const zod_1 = require("zod");
const firebase_1 = require("../../lib/firebase");
const auth_1 = require("../middleware/auth");
const error_handler_1 = require("../middleware/error-handler");
const router = (0, express_1.Router)();
const readSchema = zod_1.z.object({
    ids: zod_1.z.array(zod_1.z.string().min(1)).optional(),
    all: zod_1.z.boolean().optional(),
});
router.get('/', auth_1.requireAuth, (0, error_handler_1.asyncHandler)(async (req, res) => {
    const uid = req.auth.uid;
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const snap = await (0, firebase_1.getFirestoreDb)()
        .collection('notifications')
        .where('uid', '==', uid)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get()
        .catch(async () => {
        // fallback when composite index missing
        const fallback = await (0, firebase_1.getFirestoreDb)()
            .collection('notifications')
            .where('uid', '==', uid)
            .limit(limit)
            .get();
        return fallback;
    });
    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ ok: true, data });
}));
router.post('/read', auth_1.requireAuth, (0, error_handler_1.asyncHandler)(async (req, res) => {
    const parsed = readSchema.safeParse(req.body);
    if (!parsed.success) {
        throw new error_handler_1.AppError('invalid-argument', 'Invalid read payload.', 400);
    }
    const uid = req.auth.uid;
    const db = (0, firebase_1.getFirestoreDb)();
    const now = firestore_1.FieldValue.serverTimestamp();
    if (parsed.data.all) {
        const snap = await db.collection('notifications').where('uid', '==', uid).where('read', '==', false).get();
        const batch = db.batch();
        snap.docs.forEach((doc) => batch.update(doc.ref, { read: true, readAt: now }));
        if (snap.size)
            await batch.commit();
        res.json({ ok: true, updated: snap.size });
        return;
    }
    const ids = parsed.data.ids || [];
    if (!ids.length) {
        throw new error_handler_1.AppError('invalid-argument', 'Provide ids or all=true.', 400);
    }
    const batch = db.batch();
    ids.forEach((id) => {
        batch.set(db.doc(`notifications/${id}`), { read: true, readAt: now }, { merge: true });
    });
    await batch.commit();
    res.json({ ok: true, updated: ids.length });
}));
exports.default = router;
//# sourceMappingURL=notifications.js.map