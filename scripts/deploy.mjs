import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const { WORKERS_CI, WORKERS_CI_BRANCH, WORKERS_CI_COMMIT_SHA: sha } = process.env;
if (WORKERS_CI !== '1' || WORKERS_CI_BRANCH !== 'main' || !/^[0-9a-f]{40}$/.test(sha)) {
  throw new Error('仅允许 Cloudflare Workers Builds 发布 main 分支的提交。');
}

// 上传会先运行 wrangler.json 里的测试和构建。每次构建单独标记，重试也不复用旧版本。
const tag = sha.slice(0, 8) + '-' + randomBytes(7).toString('hex');
const message = 'main ' + sha.slice(0, 12);
function versions(...args) {
  execFileSync('wrangler', ['versions', ...args, '--message', message], { stdio: 'inherit' });
}

versions('upload', '--tag', tag, '--keep-vars');
// 只切换版本，域名和触发器继续由 Cloudflare 控制台管理。
versions('deploy', '--version-tag', tag + '@100%', '--yes');
