const {
  BUCKET_DEFAULT,
  RAW_BASE,
  collectImagePaths,
  copyExerciseImages,
  encodeBucketPath,
} = require('../copy-exercise-images');

const RAW_ENTRY = (images) => ({ name: 'x', primaryMuscles: ['chest'], instructions: [], images });

// The exact file the app bundles — proves the real dataset maps to bucket paths.
const DATASET = require('../../../assets/data/exercises.json');

/** Fake fetch: public URL HEAD 200 for paths in `existing`, raw download 200 for the rest. */
function makeFakeFetch({ existing = [], uploads = [] } = {}) {
  const uploaded = [...uploads];
  const calls = [];
  const fetchImpl = jest.fn(async (url, init) => {
    calls.push({ url, method: init?.method ?? 'GET' });
    if (init?.method === 'HEAD') {
      const p = url.split(`/${BUCKET_DEFAULT}/`)[1];
      return { ok: existing.includes(decodeURIComponent(p)), status: existing.includes(decodeURIComponent(p)) ? 200 : 404 };
    }
    if (init?.method === 'POST') {
      uploaded.push(url);
      return { ok: true, status: 200 };
    }
    return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(10) };
  });
  return { fetchImpl, uploaded, calls };
}

describe('copy-exercise-images script', () => {
  it('maps the bundled dataset to unique image paths', () => {
    const paths = collectImagePaths(DATASET);
    expect(paths.length).toBeGreaterThan(500);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.every((p) => p.length > 0)).toBe(true);
  });

  it('dedupes repeated paths and ignores non-string entries', () => {
    expect(
      collectImagePaths([
        RAW_ENTRY(['a/a-1.jpg', 'a/a-1.jpg']),
        RAW_ENTRY(['b/b-1.jpg']),
        RAW_ENTRY([]),
        { name: 'y', primaryMuscles: [], instructions: [], images: [7, null, 'a/a-1.jpg'] },
      ])
    ).toEqual(['a/a-1.jpg', 'b/b-1.jpg']);
  });

  it('encodes bucket paths segment-wise for URLs', () => {
    expect(encodeBucketPath('dir/sub/name with spaces.jpg')).toBe('dir/sub/name%20with%20spaces.jpg');
  });

  it('downloads from raw github and uploads to the bucket, skipping existing objects', async () => {
    const { fetchImpl, uploaded, calls } = makeFakeFetch({ existing: ['a/a-1.jpg'] });

    const result = await copyExerciseImages({
      paths: ['a/a-1.jpg', 'b/b-1.jpg'],
      projectUrl: 'https://example.supabase.co',
      serviceKey: 'service-key',
      fetchImpl,
    });

    // existing object skipped (idempotent), missing one downloaded and uploaded
    expect(result.copied).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.failed).toEqual([]);
    expect(uploaded).toEqual(['https://example.supabase.co/storage/v1/object/exercise-images/b/b-1.jpg']);

    const download = calls.find((c) => c.url.startsWith(RAW_BASE));
    expect(download.url).toBe(`${RAW_BASE}b/b-1.jpg`);
    expect(calls.find((c) => c.url.endsWith('b/b-1.jpg') && c.method === 'POST').method).toBe('POST');

    // the upload carries the service key and upsert flag
    const uploadCall = fetchImpl.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(uploadCall[1].headers.Authorization).toBe('Bearer service-key');
    expect(uploadCall[1].headers['x-upsert']).toBe('true');
  });

  it('reports download and upload failures without stopping the run', async () => {
    const fetchImpl = jest.fn(async (url, init) => {
      if (init?.method === 'HEAD') return { ok: false, status: 404 };
      if (init?.method === 'POST') {
        return { ok: !url.includes('bad'), status: url.includes('bad') ? 500 : 200 };
      }
      return { ok: !url.includes('broken'), status: url.includes('broken') ? 404 : 200, arrayBuffer: async () => new ArrayBuffer(4) };
    });

    const result = await copyExerciseImages({
      paths: ['broken/b-1.jpg', 'bad/b-1.jpg', 'ok/o-1.jpg'],
      projectUrl: 'https://example.supabase.co',
      serviceKey: 'k',
      fetchImpl,
    });

    expect(result.copied).toBe(1);
    expect(result.failed).toEqual([
      { path: 'broken/b-1.jpg', stage: 'download', status: 404 },
      { path: 'bad/b-1.jpg', stage: 'upload', status: 500 },
    ]);
  });
});