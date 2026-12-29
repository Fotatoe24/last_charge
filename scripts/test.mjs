// VS Code terminals on Windows can start in "c:\..." while Node resolves files to "C:\...".
// Vitest then loads itself twice and every suite fails, so start it from the real path.
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

const cwd = realpathSync.native(process.cwd());
const args = ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)];
process.exit(spawnSync(process.execPath, args, { cwd, stdio: 'inherit' }).status ?? 1);
