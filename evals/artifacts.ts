import { mkdir, open, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Reserve once before dispatch; never overwrite an earlier experiment. */
export async function reserveRunOutput(directory: string, inventory: unknown) {
  await mkdir(directory, { recursive: true });
  const path = join(directory, 'results.json');
  const file = await open(path, 'wx');
  await file.writeFile(JSON.stringify({ state: 'reserved', inventory, results: [] }, null, 2));
  await file.close();
  await writeFile(join(directory, 'inventory.json'), JSON.stringify(inventory, null, 2), { flag: 'wx' });
  let pending = Promise.resolve();
  return (report: unknown) => {
    pending = pending.then(() => writeFile(path, JSON.stringify(report, null, 2)));
    return pending;
  };
}