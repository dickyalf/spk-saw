/**
 * Integration test: GET /api/laporan/lowongan/:id/pdf
 * Endpoint ini sebelumnya belum punya test sama sekali.
 */
const request = require('supertest');
const { buildApp, ensureMongoConnected } = require('../setup/testApp');
const {
  registerPerusahaan,
  registerPelamar,
  auth,
  buatLowonganLengkap,
  isiCVPelamar,
} = require('../setup/helpers');

let app;
beforeAll(async () => {
  await ensureMongoConnected();
  app = buildApp();
});

async function setupLowonganDenganPelamar() {
  const { token: tP } = await registerPerusahaan(app);
  const lowongan = await buatLowonganLengkap(app, tP);
  const { token: tA } = await registerPelamar(app);
  await isiCVPelamar(app, tA);
  await request(app).post(`/api/lamaran/${lowongan._id}`).set(auth(tA)).send({});
  return { tP, lowongan };
}

describe('Laporan PDF — GET /laporan/lowongan/:id/pdf', () => {
  test('✅ unduh PDF berhasil (200 + content-type pdf)', async () => {
    const { tP, lowongan } = await setupLowonganDenganPelamar();
    const res = await request(app)
      .get(`/api/laporan/lowongan/${lowongan._id}/pdf`)
      .set(auth(tP));
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('❌ tanpa kriteria lowongan lain → 404', async () => {
    const { tP } = await setupLowonganDenganPelamar();
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app)
      .get(`/api/laporan/lowongan/${fakeId}/pdf`)
      .set(auth(tP));
    expect(res.status).toBe(404);
  });

  test('❌ unduh laporan perusahaan lain → 404', async () => {
    const { lowongan } = await setupLowonganDenganPelamar();
    const { token: tLain } = await registerPerusahaan(app);
    const res = await request(app)
      .get(`/api/laporan/lowongan/${lowongan._id}/pdf`)
      .set(auth(tLain));
    expect(res.status).toBe(404);
  });

  test('❌ tanpa token → 401', async () => {
    const { lowongan } = await setupLowonganDenganPelamar();
    const res = await request(app).get(`/api/laporan/lowongan/${lowongan._id}/pdf`);
    expect(res.status).toBe(401);
  });

  test('❌ role pelamar → 403', async () => {
    const { lowongan } = await setupLowonganDenganPelamar();
    const { token: tA } = await registerPelamar(app);
    const res = await request(app)
      .get(`/api/laporan/lowongan/${lowongan._id}/pdf`)
      .set(auth(tA));
    expect(res.status).toBe(403);
  });
});
