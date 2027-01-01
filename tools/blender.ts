import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));

function findBlender(): string {
  if (process.env.BLENDER) return process.env.BLENDER;
  const folder = 'C:/Program Files/Blender Foundation';
  if (existsSync(folder)) {
    const newest = readdirSync(folder)
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
      .map((version) => `${folder}/${version}/blender.exe`)
      .find((path) => existsSync(path));
    if (newest) return newest;
  }
  const mac = '/Applications/Blender.app/Contents/MacOS/Blender';
  return existsSync(mac) ? mac : 'blender';
}

/** Runs one of the scripts in models/ without opening Blender's window. */
export function runBlender(script: string, args: string[]): void {
  const result = spawnSync(
    findBlender(),
    [
      '--background',
      '--factory-startup',
      '--python-exit-code', '1', // otherwise Blender reports success when a script fails
      '--python', `${root}models/${script}`,
      '--',
      ...args,
    ],
    { encoding: 'utf8' },
  );
  if (result.error) {
    throw new Error('Blender was not found. Install it, or set BLENDER to the full path of the program.');
  }
  if (result.status !== 0) {
    throw new Error(`${result.stdout}\n${result.stderr}\nBlender could not run models/${script}.`);
  }
}
