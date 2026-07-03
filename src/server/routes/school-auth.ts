import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { buildParentClaims, buildStudentClaims } from '../../lib/claims';
import { getFirebaseAuth, getFirestoreDb } from '../../lib/firebase';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/error-handler';

const router = Router();

const DEFAULT_TEACHER_LIMIT = 25;
const DEFAULT_STUDENT_LIMIT = 600;

const lc = (s: unknown) => String(s || '').trim().toLowerCase();
const clamp = (s: unknown, n = 300) => String(s || '').trim().slice(0, n);
const slugify = (s: unknown) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export function normalizeCode(raw: unknown): string {
  const digits = String(raw || '')
    .replace(/\D/g, '')
    .slice(0, 5);
  return digits.length === 5 ? digits : '';
}

const limitOf = (v: unknown, fallback: number) =>
  Number.isFinite(Number(v)) ? Number(v) : fallback;

async function countTeachers(schoolId: string) {
  const agg = await getFirestoreDb()
    .collection('teachers')
    .where('schoolId', '==', schoolId)
    .where('active', '==', true)
    .count()
    .get();
  return agg.data().count;
}

async function countStudents(schoolId: string) {
  const agg = await getFirestoreDb()
    .collection('participants')
    .where('schoolId', '==', schoolId)
    .count()
    .get();
  return agg.data().count;
}

async function getSchoolByCode(code: unknown) {
  const c = normalizeCode(code);
  if (!c) throw new AppError('invalid-argument', 'School ID is required.', 400);
  const snap = await getFirestoreDb().collection('schools').where('code', '==', c).limit(1).get();
  if (snap.empty || snap.docs[0].data().archived) {
    throw new AppError('not-found', 'No school found for that ID.', 404);
  }
  return snap.docs[0];
}

async function setIfChanged(
  uid: string,
  token: Record<string, unknown>,
  claims: Record<string, unknown>,
) {
  const same =
    token.role === claims.role &&
    token.schoolId === claims.schoolId &&
    token.linkedId === (claims.linkedId ?? token.linkedId) &&
    JSON.stringify(token.childBookingIds || null) === JSON.stringify(claims.childBookingIds || null);
  if (same) return;
  await getFirebaseAuth().setCustomUserClaims(uid, claims);
}

router.post(
  '/resolve-code',
  asyncHandler(async (req, res) => {
    const code = normalizeCode(req.body?.code);
    if (!code) throw new AppError('invalid-argument', 'Enter your 5-digit School ID.', 400);

    const snap = await getFirestoreDb().collection('schools').where('code', '==', code).limit(1).get();
    if (snap.empty || snap.docs[0].data().archived) {
      res.json({ found: false });
      return;
    }

    const docSnap = snap.docs[0];
    const s = docSnap.data();
    const [teachers, students] = await Promise.all([
      countTeachers(docSnap.id).catch(() => 0),
      countStudents(docSnap.id).catch(() => 0),
    ]);

    res.json({
      found: true,
      schoolId: docSnap.id,
      name: s.name || docSnap.id,
      orgType: s.orgType || 'school',
      teacherSignupsOpen: teachers < limitOf(s.teacherLimit, DEFAULT_TEACHER_LIMIT),
      studentSignupsOpen: students < limitOf(s.studentLimit, DEFAULT_STUDENT_LIMIT),
    });
  }),
);

router.post(
  '/register-student',
  asyncHandler(async (req, res) => {
    const email = lc(req.body?.email);
    const password = String(req.body?.password || '');
    const name = clamp(req.body?.name, 120);
    if (!email) throw new AppError('invalid-argument', 'Email is required.', 400);
    if (!name) throw new AppError('invalid-argument', 'Name is required.', 400);
    if (password.length < 6) {
      throw new AppError('invalid-argument', 'Password must be at least 6 characters.', 400);
    }

    const schoolDoc = await getSchoolByCode(req.body?.code);
    const schoolId = schoolDoc.id;
    const s = schoolDoc.data();

    const students = await countStudents(schoolId);
    if (students >= limitOf(s.studentLimit, DEFAULT_STUDENT_LIMIT)) {
      throw new AppError(
        'resource-exhausted',
        'This school has reached its student limit. Please contact your school / admin.',
        429,
      );
    }

    const existing = await getFirestoreDb()
      .collection('participants')
      .where('email', '==', email)
      .limit(1)
      .get();
    if (!existing.empty) {
      throw new AppError('already-exists', "You're already registered — please sign in.", 409);
    }

    try {
      await getFirebaseAuth().getUserByEmail(email);
      throw new AppError(
        'already-exists',
        'An account with this email already exists — please sign in instead.',
        409,
      );
    } catch (e) {
      if (e instanceof AppError) throw e;
      if ((e as { code?: string }).code !== 'auth/user-not-found') throw e;
    }

    const created = await getFirebaseAuth().createUser({
      email,
      password,
      displayName: name,
      emailVerified: false,
    });
    const uid = created.uid;
    const bookingId = uid;
    const now = new Date().toISOString();

    await getFirestoreDb()
      .doc(`participants/${bookingId}`)
      .set(
        {
          bookingId,
          name,
          email,
          schoolId,
          status: 'active',
          selfSignup: true,
          authUid: uid,
          createdAt: now,
          updatedAt: now,
        },
        { merge: true },
      );

    await getFirebaseAuth().setCustomUserClaims(uid, buildStudentClaims(bookingId, { schoolId }));

    res.status(201).json({ ok: true, bookingId, schoolId });
  }),
);

router.post(
  '/register-teacher',
  asyncHandler(async (req, res) => {
    const email = lc(req.body?.email);
    const password = String(req.body?.password || '');
    const name = clamp(req.body?.name, 120);
    const phone = clamp(req.body?.phone, 40);
    if (!email) throw new AppError('invalid-argument', 'Email is required.', 400);
    if (!name) throw new AppError('invalid-argument', 'Name is required.', 400);
    if (password.length < 6) {
      throw new AppError('invalid-argument', 'Password must be at least 6 characters.', 400);
    }

    const schoolDoc = await getSchoolByCode(req.body?.code);
    const schoolId = schoolDoc.id;
    const s = schoolDoc.data();

    const teachers = await countTeachers(schoolId);
    if (teachers >= limitOf(s.teacherLimit, DEFAULT_TEACHER_LIMIT)) {
      throw new AppError(
        'resource-exhausted',
        'This school has reached its teacher limit. Ask your admin to raise the limit or upgrade the subscription.',
        429,
      );
    }

    try {
      await getFirebaseAuth().getUserByEmail(email);
      throw new AppError(
        'already-exists',
        'An account with this email already exists — please sign in instead.',
        409,
      );
    } catch (e) {
      if (e instanceof AppError) throw e;
      if ((e as { code?: string }).code !== 'auth/user-not-found') throw e;
    }

    const created = await getFirebaseAuth().createUser({
      email,
      password,
      displayName: name,
      emailVerified: false,
    });
    const uid = created.uid;

    const base =
      (slugify(name).replace(/-/g, '') || email.split('@')[0].replace(/[^a-z0-9]/gi, '')).slice(
        0,
        16,
      ) || 'teacher';
    const teacherId = `${base}-${uid.slice(0, 5)}`.toLowerCase();
    const now = new Date().toISOString();

    const db = getFirestoreDb();
    await db.doc(`staff/${schoolId}__${teacherId}`).set(
      {
        schoolId,
        staffId: teacherId,
        name,
        email,
        phone: phone || null,
        roles: ['teacher'],
        subjectIds: [],
        authUid: uid,
        active: true,
        selfSignup: true,
        updatedAt: now,
      },
      { merge: true },
    );
    await db.doc(`teachers/${teacherId}`).set(
      {
        teacherId,
        email,
        name,
        phone: phone || null,
        schoolId,
        authUid: uid,
        active: true,
        selfSignup: true,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true },
    );
    await db.doc(`teacher_roles/${uid}`).set({ teacherId, schoolId }, { merge: true });
    await db.doc(`memberships/${uid}`).set(
      {
        uid,
        schoolId,
        schools: { [schoolId]: 'teacher' },
        role: 'teacher',
        linkedId: teacherId,
        active: true,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    res.status(201).json({ ok: true, schoolId, teacherId, email });
  }),
);

router.post(
  '/provision-membership',
  requireAuth,
  asyncHandler(async (req, res) => {
    const uid = req.auth!.uid;
    const email = lc(req.auth!.email);
    if (!uid || !email) throw new AppError('unauthenticated', 'Sign in first.', 401);

    const db = getFirestoreDb();
    const token = {
      role: req.auth!.role,
      schoolId: req.auth!.schoolId,
      linkedId: req.auth!.linkedId,
      childBookingIds: req.auth!.childBookingIds,
    };

    const asStudent = await db.collection('participants').where('email', '==', email).limit(1).get();
    if (!asStudent.empty) {
      const p = asStudent.docs[0];
      const claims = buildStudentClaims(p.id, p.data());
      await setIfChanged(uid, token, claims);
      res.json({
        provisioned: true,
        role: 'student',
        schoolId: claims.schoolId,
        bookingId: p.id,
        name: p.data().name || '',
      });
      return;
    }

    const asParent = await db
      .collection('participants')
      .where('parentEmails', 'array-contains', email)
      .limit(20)
      .get();
    if (!asParent.empty) {
      const claims = buildParentClaims(
        asParent.docs.map((d) => ({ id: d.id, schoolId: d.data().schoolId })),
      );
      await setIfChanged(uid, token, claims);
      res.json({
        provisioned: true,
        role: 'parent',
        schoolId: claims.schoolId,
        childCount: claims.childBookingIds.length,
      });
      return;
    }

    res.json({ provisioned: false });
  }),
);

export default router;
