// The ledger directory argument of backlog-write: repo-relative, or absolute
// under --root (then made repo-relative). → { dir } | { error }. No IO.
import { isAbsolute, relative, resolve, sep } from 'node:path'

export function ledgerDir(root, dir) {
  if (!isAbsolute(dir)) return { dir: dir.replace(/\/+$/, '') }
  const rel = relative(resolve(root), resolve(dir))
  if (rel === '' || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return { error: `ledger dir ${dir} is not under --root ${root}` }
  return { dir: rel.split(sep).join('/') }
}
