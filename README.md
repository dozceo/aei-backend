# Sankalp: API

The back end for Sankalp, a learning analytics and parent engagement platform for schools.

It covers sign-in and roles, academic and student records, cohorts, activity tracking, interventions, notifications, and gateways to Gemini and an ML service.

**Built with:** Node.js, Express, TypeScript, Firebase Admin, Firestore, Zod, Jest, Docker.

**Web app:** [aei-frontend](https://github.com/dozceo/aei-frontend)

## Run locally

```bash
npm install
cp .env.example .env   # add your own Firebase and Gemini values
npm run dev
```

`npm test` runs the tests and `npm run type-check` checks types.
