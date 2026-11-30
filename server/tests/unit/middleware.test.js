/**
 * Unit test middleware — murni (tanpa Express app sungguhan, tanpa DB).
 */
const { authorize } = require('../../middleware/auth');
const upload = require('../../middleware/upload');

describe('Middleware — authorize(...roles)', () => {
  function mockRes() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  }

  test('user dengan role yang diizinkan → next() dipanggil', () => {
    const req = { user: { role: 'perusahaan' } };
    const res = mockRes();
    const next = jest.fn();
    authorize('perusahaan')(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test('user dengan role tidak diizinkan → 403', () => {
    const req = { user: { role: 'pelamar' } };
    const res = mockRes();
    const next = jest.fn();
    authorize('perusahaan')(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('tidak ada req.user → 401', () => {
    const req = {};
    const res = mockRes();
    const next = jest.fn();
    authorize('perusahaan')(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('multi-role: salah satu cocok → lolos', () => {
    const req = { user: { role: 'admin' } };
    const res = mockRes();
    const next = jest.fn();
    authorize('perusahaan', 'admin')(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('role kosong/null → 403', () => {
    const req = { user: { role: null } };
    const res = mockRes();
    const next = jest.fn();
    authorize('perusahaan', 'admin')(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('Middleware — upload file filter', () => {
  const file = (name) => ({ originalname: name });
  const run = (name) =>
    new Promise((resolve) => {
      upload.fileFilter({}, file(name), (err, ok) => resolve({ err, ok }));
    });

  test('PDF, DOC, DOCX, JPG, PNG diterima', async () => {
    for (const name of ['cv.pdf', 'cv.doc', 'cv.docx', 'foto.jpg', 'foto.png']) {
      const { err, ok } = await run(name);
      expect(err).toBeFalsy();
      expect(ok).toBe(true);
    }
  });

  test('EXE, SH, ZIP ditolak', async () => {
    for (const name of ['virus.exe', 'script.sh', 'arsip.zip']) {
      const { err } = await run(name);
      expect(err).toBeInstanceOf(Error);
    }
  });

  test('file tanpa ekstensi ditolak', async () => {
    const { err } = await run('README');
    expect(err).toBeInstanceOf(Error);
  });
});
