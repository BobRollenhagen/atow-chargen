import { execFileSync } from 'node:child_process';
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { setTimeout } from 'node:timers/promises';
import { crc32 } from 'node:zlib';
import { fromBufferPromise } from 'yauzl';

const SOURCE = 'aerollen/atow-chargen';
const DESTINATION = 'rdgbeatty/atow-chargen-previews';
const PAGES_URL = 'https://atow-chargen-previews.ryanbeatty.net';
const LIVE_URL = 'https://aerollen.github.io/atow-chargen/';
const BUILD_WORKFLOW = '.github/workflows/pr-preview-build.yml';
const PUBLISH_BRANCH = 'gh-pages';
const COMMENT_MARKER = '<!-- atow-pages-preview -->';
const REVISION_FILE = 'preview-revision.txt';
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 500;
const ZIP_FILE_TYPE = 0o170000;
const ZIP_DIRECTORY = 0o040000;
const ZIP_REGULAR_FILE = 0o100000;
const STATIC_EXTENSIONS = new Set((
  '.avif .css .gif .html .ico .jpeg .jpg .js .json .map .mjs .otf ' +
  '.png .svg .ttf .txt .wasm .webmanifest .webp .woff .woff2'
).split(' '));

interface PullRequest {
  number: number;
  state: string;
  base: { ref: string };
  head: { ref: string; sha: string; repo: { id: number } | null };
}

interface WorkflowRun {
  id: number;
  event: string;
  conclusion: string;
  path: string;
  head_branch: string;
  head_sha: string;
  head_repository: { id: number; owner: { login: string } } | null;
}

interface Artifact {
  id: number;
  expired: boolean;
  size_in_bytes: number;
}

interface PullComment {
  id: number;
  user: { login: string };
  body: string;
}

function api<T>(endpoint: string, ...options: string[]): T {
  return JSON.parse(execFileSync('gh', ['api', endpoint, ...options], { encoding: 'utf8' })) as T;
}

function pages<T>(endpoint: string, ...options: string[]): T[] {
  return api<T[][]>(endpoint, '--paginate', '--slurp', ...options).flat();
}

function currentPull(number: number): PullRequest {
  return api<PullRequest>(`repos/${SOURCE}/pulls/${number}`);
}

function matchesRun(pull: PullRequest, run: WorkflowRun): boolean {
  return pull.state === 'open' && pull.base.ref === 'master' && pull.head.repo !== null &&
    pull.head.repo.id === run.head_repository?.id && pull.head.ref === run.head_branch &&
    pull.head.sha === run.head_sha;
}

function downloadBuild(runId: number): Buffer {
  const { artifacts } = api<{ artifacts: Artifact[] }>(
    `repos/${SOURCE}/actions/runs/${runId}/artifacts`, '--method', 'GET', '-f', 'name=pr-preview',
  );
  const matches = artifacts.filter(artifact => !artifact.expired);
  if (matches.length !== 1 || matches[0].size_in_bytes > MAX_BYTES) {
    throw new Error('Expected one current preview artifact within the size limit');
  }
  return execFileSync('gh', ['api', `repos/${SOURCE}/actions/artifacts/${matches[0].id}/zip`], {
    maxBuffer: MAX_BYTES,
    timeout: 60_000,
  });
}

async function extractSite(archive: Buffer, destination: string): Promise<void> {
  mkdirSync(destination);
  const bundle = await fromBufferPromise(archive, { strictFileNames: true, validateEntrySizes: true });
  if (bundle.entryCount > MAX_FILES) {
    throw new Error('Preview exceeds the file limit');
  }
  let size = 0;
  for await (const entry of bundle.eachEntry()) {
    size += entry.uncompressedSize;
    if (size > MAX_BYTES) {
      throw new Error('Preview exceeds the uncompressed size limit');
    }
    const filename = entry.fileName;
    const isDirectory = filename.endsWith('/');
    const parts = (isDirectory ? filename.slice(0, -1) : filename).split('/');
    const mode = (entry.externalFileAttributes >>> 16) & ZIP_FILE_TYPE;
    if (
      parts.some(part => !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(part)) ||
      (mode !== 0 && mode !== (isDirectory ? ZIP_DIRECTORY : ZIP_REGULAR_FILE))
    ) {
      throw new Error('Preview contains an unsafe path or file type');
    }
    if (isDirectory) continue;
    if (!STATIC_EXTENSIONS.has(extname(filename)) || basename(filename) === REVISION_FILE) {
      throw new Error('Preview contains an unsupported or reserved filename');
    }
    const content = await buffer(await bundle.openReadStreamPromise(entry));
    if (crc32(content) !== entry.crc32) {
      throw new Error('Preview contains a corrupt file');
    }
    const output = join(destination, ...parts);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, content, { flag: 'wx' });
  }
  if (!lstatSync(join(destination, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('Preview is missing index.html');
  }
}

function updateBranch(work: string, number: number, site: string | null, stillCurrent: () => boolean): boolean {
  const token = process.env.PREVIEW_PUBLISH_TOKEN;
  if (!token) throw new Error('Configure the PREVIEW_PUBLISH_TOKEN environment secret');
  const repository = join(work, 'pages');
  const env = { ...process.env, GH_TOKEN: token, GIT_TERMINAL_PROMPT: '0' };
  const git = (args: string[], cwd?: string): string => execFileSync('git', [
    '-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential', ...args,
  ], { cwd, env, encoding: 'utf8' });

  git(['clone', '--depth=1', '--branch', PUBLISH_BRANCH, `https://github.com/${DESTINATION}.git`, repository]);
  const directory = `pr-${number}`;
  const target = join(repository, directory);
  if (lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error('Preview path is a symbolic link');
  }
  rmSync(target, { recursive: true, force: true });
  if (site !== null) cpSync(site, target, { recursive: true });
  if (git(['status', '--porcelain', '--', directory], repository)) {
    git(['add', '--all', '--', directory], repository);
    git([
      '-c', 'user.name=rdgbeatty', '-c', 'user.email=73397851+rdgbeatty@users.noreply.github.com',
      'commit', '-m', `Update preview for PR #${number}`,
    ], repository);
    if (!stillCurrent()) return false;
    git(['push', 'origin', `HEAD:refs/heads/${PUBLISH_BRANCH}`], repository);
  }
  return true;
}

async function waitForPages(number: number, sha: string): Promise<void> {
  for (let attempt = 0; attempt < 24; attempt++) {
    const url = `${PAGES_URL}/pr-${number}/${REVISION_FILE}?revision=${sha}&attempt=${attempt}`;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
      if (response.ok && (await response.text()).trim() === sha) return;
      if (!response.ok) await response.body?.cancel();
    } catch (error) {
      if (!(error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError'))) {
        throw error;
      }
    }
    await setTimeout(8_000);
  }
  throw new Error('Pages did not serve the expected preview revision in time');
}

function updateComment(number: number, body: string, create = true): void {
  const endpoint = `repos/${SOURCE}/issues/${number}/comments`;
  const comment = pages<PullComment>(endpoint).find(item =>
    item.user.login === 'github-actions[bot]' && item.body.startsWith(COMMENT_MARKER),
  );
  if (comment && comment.body !== body) {
    api(`repos/${SOURCE}/issues/comments/${comment.id}`, '--method', 'PATCH', '-f', `body=${body}`);
  } else if (!comment && create) {
    api(endpoint, '--method', 'POST', '-f', `body=${body}`);
  }
}

async function publishPreview(work: string, run: WorkflowRun): Promise<void> {
  if (
    run.event !== 'pull_request' || run.conclusion !== 'success' || !run.head_repository ||
    run.path.split('@', 1)[0] !== BUILD_WORKFLOW
  ) return;

  // GitHub can leave workflow_run.pull_requests empty for forks.
  const head = `${run.head_repository.owner.login}:${run.head_branch}`;
  const pulls = pages<PullRequest>(
    `repos/${SOURCE}/pulls`, '--method', 'GET', '-f', 'state=open', '-f', 'base=master', '-f', `head=${head}`,
  ).filter(pull => matchesRun(pull, run));
  if (pulls.length !== 1) {
    console.log('No matching open pull request at this revision.');
    return;
  }

  const { number } = pulls[0];
  const site = join(work, 'site');
  const sha = run.head_sha;
  const isCurrent = () => matchesRun(currentPull(number), run);
  await extractSite(downloadBuild(run.id), site);
  writeFileSync(join(site, REVISION_FILE), `${sha}\n`, { flag: 'wx' });
  if (isCurrent() && updateBranch(work, number, site, isCurrent)) {
    await waitForPages(number, sha);
    if (isCurrent()) {
      updateComment(number, `${COMMENT_MARKER}\n[Preview](${PAGES_URL}/pr-${number}/) for \`${sha.slice(0, 12)}\`` +
        ` · [Live site](${LIVE_URL})`);
    }
  }
}

function removePreview(work: string, number: number): void {
  const isClosed = () => currentPull(number).state === 'closed';
  if (isClosed() && updateBranch(work, number, null, isClosed)) {
    updateComment(number, `${COMMENT_MARKER}\nThe preview was removed when this PR closed.`, false);
  }
}

const eventPath = process.env.GITHUB_EVENT_PATH;
if (!eventPath) throw new Error('GITHUB_EVENT_PATH is required');
const event = JSON.parse(readFileSync(eventPath, 'utf8')) as {
  pull_request?: { number: number };
  workflow_run?: WorkflowRun;
};
const work = mkdtempSync(join(tmpdir(), 'atow-preview-'));
try {
  if (process.env.GITHUB_EVENT_NAME === 'pull_request_target') {
    if (!event.pull_request) throw new Error('Missing pull request in the GitHub event');
    removePreview(work, event.pull_request.number);
  } else if (process.env.GITHUB_EVENT_NAME === 'workflow_run') {
    if (!event.workflow_run) throw new Error('Missing workflow run in the GitHub event');
    await publishPreview(work, event.workflow_run);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
