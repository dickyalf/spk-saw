/**
 * Unit test service-service pure/low-level — tanpa DB, tanpa network.
 */
const jwt = require('jsonwebtoken');
const { parseFallbackRegex } = require('../../services/geminiService');
const { sign } = require('../../utils/jwt');
const {
  normalisasiBobot,
  normalisasiMatriks,
  hitungSAW,
} = require('../../services/sawService');

describe('geminiService — parseFallbackRegex (pure)', () => {
  test('deteksi skill: JavaScript, React, Node.js', () => {
    const r = parseFallbackRegex('Berpengalaman dengan JavaScript, React, dan Node.js.');
    const nama = r.skills.map((s) => s.nama);
    expect(nama).toEqual(expect.arrayContaining(['JavaScript', 'React', 'Node.js']));
  });

  test('deteksi pendidikan tertinggi: S2 dari teks "Magister S2 Informatika"', () => {
    const r = parseFallbackRegex('Magister S2 Informatika, lulus 2020');
    expect(r.pendidikan[0].jenjang).toBe('S2');
  });

  test('SMA ternormalisasi jadi SMA/SMK', () => {
    const r = parseFallbackRegex('Pendidikan terakhir: SMA Negeri 1 Surabaya');
    expect(r.pendidikan[0].jenjang).toBe('SMA/SMK');
  });

  test('teks kosong → skills kosong', () => {
    const r = parseFallbackRegex('');
    expect(r.skills).toEqual([]);
  });

  test('teks tanpa keyword teknis → skills kosong', () => {
    const r = parseFallbackRegex('Saya suka memasak dan bersepeda di akhir pekan.');
    expect(r.skills).toEqual([]);
  });
});

describe('utils/jwt — sign()', () => {
  test('sign() menghasilkan JWT valid dengan payload yang sama', () => {
    const token = sign({ id: 'user123', role: 'pelamar' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.id).toBe('user123');
    expect(decoded.role).toBe('pelamar');
  });

  test('token punya field exp (expiration)', () => {
    const token = sign({ id: 'user123' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.exp).toBeDefined();
    expect(decoded.exp).toBeGreaterThan(decoded.iat);
  });

  test('verify dengan secret salah → throw', () => {
    const token = sign({ id: 'user123' });
    expect(() => jwt.verify(token, 'secret-yang-salah')).toThrow();
  });
});

describe('sawService — edge cases tambahan', () => {
  test('normalisasi bobot: semua 0 → bagi rata', () => {
    const k = [
      { kode: 'C1', bobot: 0, tipe: 'benefit' },
      { kode: 'C2', bobot: 0, tipe: 'benefit' },
      { kode: 'C3', bobot: 0, tipe: 'benefit' },
    ];
    const r = normalisasiBobot(k);
    r.forEach((x) => expect(x.bobot).toBeCloseTo(1 / 3, 5));
  });

  test('normalisasi matriks: kolom semua nol → tidak NaN/Infinity', () => {
    const matriks = [[0], [0]];
    const benefitResult = normalisasiMatriks(matriks, [{ tipe: 'benefit' }]);
    const costResult = normalisasiMatriks(matriks, [{ tipe: 'cost' }]);
    [...benefitResult.flat(), ...costResult.flat()].forEach((v) => {
      expect(Number.isNaN(v)).toBe(false);
      expect(Number.isFinite(v)).toBe(true);
    });
  });

  test('hitungSAW: alternatif tunggal → skor 1.0', () => {
    const alternatif = [{ id: 'A1', nama: 'Solo', nilai: [80, 90] }];
    const kriteria = [
      { kode: 'C1', bobot: 0.5, tipe: 'benefit' },
      { kode: 'C2', bobot: 0.5, tipe: 'benefit' },
    ];
    const hasil = hitungSAW(alternatif, kriteria);
    expect(hasil[0].skor).toBeCloseTo(1, 5);
    expect(hasil[0].ranking).toBe(1);
  });

  test('hitungSAW: alternatif kosong → array kosong', () => {
    expect(hitungSAW([], [{ kode: 'C1', bobot: 1, tipe: 'benefit' }])).toEqual([]);
  });

  test('campuran benefit + cost menghasilkan ranking masuk akal', () => {
    // A: benefit tinggi tapi cost (misal gaji diminta) jauh lebih tinggi juga.
    // B: benefit lebih rendah tapi cost jauh lebih rendah → total lebih unggul.
    const alternatif = [
      { id: 'A', nama: 'A', nilai: [100, 200] },
      { id: 'B', nama: 'B', nilai: [50, 50] },
    ];
    const kriteria = [
      { kode: 'C1', nama: 'Benefit', bobot: 0.5, tipe: 'benefit' },
      { kode: 'C2', nama: 'Cost', bobot: 0.5, tipe: 'cost' },
    ];
    const hasil = hitungSAW(alternatif, kriteria);
    hasil.forEach((h) => {
      expect(h.skor).toBeGreaterThanOrEqual(0);
      expect(h.skor).toBeLessThanOrEqual(1);
    });
    const b = hasil.find((h) => h.id === 'B');
    expect(b.ranking).toBe(1);
    expect(b.skor).toBeCloseTo(0.75, 5);
  });
});
