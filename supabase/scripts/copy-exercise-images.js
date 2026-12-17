#!/usr/bin/env node
/**
 * One-off copy of the bundled exercise dataset images (free-exercise-db,
 * raw.githubusercontent.com) into the public Supabase bucket `exercise-images`,
 * so the app serves them from its own Storage (stable rights, task 4.1).
 *
 * Usage (secrets only in your own env, never in the repo):
 *   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<key> \
 *     node supabase/scripts/copy-exercise-images.js [--bucket=exercise-images] [--limit=N]
 *
 * Idempotent: objects already present in the bucket are skipped (HEAD on the
 * public object URL), so a partially interrupted run can simply be re-run.
 */

const fs = require('node:fs/promises');
const path = require('node:path');

const BUCKET_DEFAULT = 'exercise-images';
const RAW_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const DATASET_PATH = path.resolve(__dirname, '..', '..', 'assets', 'data', 'exercises.json');

/** Unique, non-empty image paths (dataset `images` may repeat across entries). */
function collectImagePaths(entries) {
  const paths = [];
  for (const entry of entries) {
    for (const image of entry.images ?? []) {
      if (typeof image === 'string' && image.length > 0 && !paths.includes(image)) {
        paths.push(image);
      }
    }
  }
  return paths;
}

/** Encodes one bucket path (`dir/name.jpg`) for URL use (keeps `/` separators). */
function encodeBucketPath(bucketPath) {
  return bucketPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function contentTypeFor(name) {
  if (name.toLowerCase().endsWith('.png')) return 'image/png';
  if (name.toLowerCase().endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/**
 * Copies every path into the bucket. Injectable `fetchImpl` so the unit test
 * runs without network. Returns counts for a short summary line.
 */
async function copyExerciseImages({
  paths,
  projectUrl,
  serviceKey,
  bucket = BUCKET_DEFAULT,
  rawBase = RAW_BASE,
  fetchImpl = fetch,
  log = () => {},
}) {
  let copied = 0;
  let skipped = 0;
  const failed = [];

  for (const bucketPath of paths) {
    const publicUrl = `${projectUrl}/storage/v1/object/public/${bucket}/${encodeBucketPath(bucketPath)}`;
    const existing = await fetchImpl(publicUrl, { method: 'HEAD' });
    if (existing.ok) {
      skipped += 1;
      continue;
    }

    const download = await fetchImpl(rawBase + encodeBucketPath(bucketPath));
    if (!download.ok) {
      failed.push({ path: bucketPath, stage: 'download', status: download.status });
      continue;
    }
    const bytes = await download.arrayBuffer();

    const upload = await fetchImpl(`${projectUrl}/storage/v1/object/${bucket}/${encodeBucketPath(bucketPath)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': contentTypeFor(bucketPath),
        'x-upsert': 'true',
      },
      body: bytes,
    });
    if (!upload.ok) {
      failed.push({ path: bucketPath, stage: 'upload', status: upload.status });
      continue;
    }
    copied += 1;
    log(`copied ${bucketPath}`);
  }

  return { copied, skipped, failed, total: paths.length };
}

async function main() {
  const args = process.argv.slice(2);
  const bucketArg = args.find((a) => a.startsWith('--bucket='));
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const bucket = bucketArg ? bucketArg.slice('--bucket='.length) : BUCKET_DEFAULT;
  const limit = limitArg ? Number(limitArg.slice('--limit='.length)) : undefined;

  const projectUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!projectUrl || !serviceKey) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Put them in your own env and re-run.'
    );
    process.exit(1);
  }

  const entries = JSON.parse(await fs.readFile(DATASET_PATH, 'utf8'));
  let paths = collectImagePaths(entries);
  if (limit) paths = paths.slice(0, limit);

  const result = await copyExerciseImages({ paths, projectUrl, serviceKey, bucket, log: console.log });
  console.log(
    `done: ${result.copied} copied, ${result.skipped} skipped (already present), ` +
      `${result.failed.length} failed of ${result.total}`
  );
  for (const f of result.failed) {
    console.error(`FAILED ${f.stage} ${f.path} (HTTP ${f.status})`);
  }
  if (result.failed.length > 0) process.exit(1);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { BUCKET_DEFAULT, RAW_BASE, collectImagePaths, copyExerciseImages, encodeBucketPath };