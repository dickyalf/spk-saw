/**
 * Integration test: profil perusahaan (/api/perusahaan/profil) & pelamar (/api/pelamar/profil).
 */
const request = require('supertest');
const { buildApp, ensureMongoConnected } = require('../setup/testApp');
const { registerPerusahaan, registerPelamar, auth } = require('../setup/helpers');

let app;
beforeAll(async () => {
  await ensureMongoConnected();
  app = buildApp();
});

describe('Profile Perusahaan — GET /perusahaan/profil', () => {
  test('✅ ambil profil sendiri', async () => {
    const { token } = await registerPerusahaan(app, { namaPerusahaan: 'PT Alpha' });
    const res = await request(app).get('/api/perusahaan/profil').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.namaPerusahaan).toBe('PT Alpha');
  });

  test('❌ tanpa token → 401', async () => {
    const res = await request(app).get('/api/perusahaan/profil');
    expect(res.status).toBe(401);
  });

  test('❌ role pelamar → 403', async () => {
    const { token } = await registerPelamar(app);
    const res = await request(app).get('/api/perusahaan/profil').set(auth(token));
    expect(res.status).toBe(403);
  });
});

describe('Profile Perusahaan — PUT /perusahaan/profil', () => {
  test('✅ update profil tersimpan', async () => {
    const { token } = await registerPerusahaan(app);
    const res = await request(app)
      .put('/api/perusahaan/profil')
      .set(auth(token))
      .send({ kota: 'Jakarta', deskripsi: 'Perusahaan teknologi' });
    expect(res.status).toBe(200);
    expect(res.body.kota).toBe('Jakarta');
    expect(res.body.deskripsi).toBe('Perusahaan teknologi');
  });

  test('✅ field tidak diizinkan diabaikan (whitelist allowed)', async () => {
    const { token } = await registerPerusahaan(app);
    const res = await request(app)
      .put('/api/perusahaan/profil')
      .set(auth(token))
      .send({ statusVerifikasi: 'verified', kota: 'Surabaya' });
    expect(res.status).toBe(200);
    expect(res.body.statusVerifikasi).not.toBe('verified');
    expect(res.body.kota).toBe('Surabaya');
  });

  test('✅ update parsial: field lain tidak hilang', async () => {
    const { token } = await registerPerusahaan(app, { industri: 'IT' });
    await request(app).put('/api/perusahaan/profil').set(auth(token)).send({ kota: 'Bandung' });
    const res = await request(app)
      .put('/api/perusahaan/profil')
      .set(auth(token))
      .send({ deskripsi: 'Update' });
    expect(res.body.kota).toBe('Bandung');
    expect(res.body.industri).toBe('IT');
    expect(res.body.deskripsi).toBe('Update');
  });
});

describe('Profile Pelamar — GET & PUT /pelamar/profil', () => {
  test('✅ ambil profil sendiri', async () => {
    const { token } = await registerPelamar(app, { namaLengkap: 'Andi' });
    const res = await request(app).get('/api/pelamar/profil').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.namaLengkap).toBe('Andi');
  });

  test('✅ update profil pelamar', async () => {
    const { token } = await registerPelamar(app);
    const res = await request(app)
      .put('/api/pelamar/profil')
      .set(auth(token))
      .send({ kota: 'Surabaya', nomorTelepon: '08123456789' });
    expect(res.status).toBe(200);
    expect(res.body.kota).toBe('Surabaya');
    expect(res.body.nomorTelepon).toBe('08123456789');
  });

  test('❌ pelamar A tidak bisa baca profil pelamar B', async () => {
    const { token: tA } = await registerPelamar(app, { namaLengkap: 'Pelamar A' });
    await registerPelamar(app, { namaLengkap: 'Pelamar B' });
    const res = await request(app).get('/api/pelamar/profil').set(auth(tA));
    expect(res.status).toBe(200);
    expect(res.body.namaLengkap).toBe('Pelamar A');
  });

  test('❌ role perusahaan akses /pelamar/profil → 403', async () => {
    const { token } = await registerPerusahaan(app);
    const res = await request(app).get('/api/pelamar/profil').set(auth(token));
    expect(res.status).toBe(403);
  });
});
