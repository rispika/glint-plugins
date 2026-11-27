import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const config = JSON.parse(await readFile(join(root, 'repository.json'), 'utf8'))
if (typeof config.name !== 'string' || !config.name.trim() || config.name.length > 60 ||
  /[\u0000-\u001f\u007f]/u.test(config.name)) throw new Error('仓库名称无效')
const allowedSteps = ['trim', 'uppercase', 'lowercase', 'remove-empty-lines', 'unique-lines']
const fields = ['schemaVersion', 'id', 'name', 'description', 'version', 'permissions', 'steps']
const ids = new Set()
const plugins = []
for (const entry of (await readdir(join(root, 'plugins'), { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
  if (!entry.isDirectory()) continue
  if (!/^[a-zA-Z0-9_-]+$/.test(entry.name)) throw new Error('插件目录只支持字母、数字、下划线和短横线')
  const path = `plugins/${entry.name}/manifest.json`
  const bytes = await readFile(join(root, path))
  const plugin = JSON.parse(bytes.toString('utf8'))
  const officialPermissions = config.official === true && plugin.id === 'glint.video'
    ? '网络访问|运行视频处理程序|保存下载文件'
    : config.official === true && plugin.id === 'glint.keyboard-pet'
      ? '键盘活动|鼠标活动|桌面悬浮窗口'
      : null
  const validOperations = officialPermissions
    ? Array.isArray(plugin.permissions) && plugin.permissions.join('|') === officialPermissions && Array.isArray(plugin.steps) && plugin.steps.length === 0
    : Array.isArray(plugin.permissions) && plugin.permissions.length === 1 && plugin.permissions[0] === 'text.input' &&
      Array.isArray(plugin.steps) && plugin.steps.length >= 1 && plugin.steps.length <= 8 && plugin.steps.every(step => allowedSteps.includes(step))
  if (bytes.length > 16 * 1024 || Object.keys(plugin).some(field => !fields.includes(field)) || plugin.schemaVersion !== 1 ||
    !/^[a-z][a-z0-9-]{0,29}(\.[a-z][a-z0-9-]{0,29}){1,3}$/.test(plugin.id) ||
    plugin.id.startsWith('glint.') !== (config.official === true) ||
    !/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/.test(plugin.version) ||
    !validOperations) {
    throw new Error(`${path} 清单格式无效`)
  }
  for (const [field, limit] of [['name', 60], ['description', 240]]) {
    if (typeof plugin[field] !== 'string' || !plugin[field].trim() || plugin[field].length > limit ||
      /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(plugin[field])) throw new Error(`${path} 的 ${field} 无效`)
  }
  if (ids.has(plugin.id)) throw new Error(`插件 ID 重复 ${plugin.id}`)
  ids.add(plugin.id)
  const iconFile = (await readdir(join(root, 'plugins', entry.name))).find(name => /^icon\.(svg|png|jpe?g|webp|gif)$/i.test(name))
  plugins.push({ id: plugin.id, name: plugin.name.trim(), description: plugin.description.trim(), version: plugin.version,
    manifest: path, sha256: createHash('sha256').update(bytes).digest('hex'),
    ...(iconFile ? { icon: `plugins/${entry.name}/${iconFile}` } : {}) })
}
if (plugins.length > 128) throw new Error('单个仓库最多发布 128 个插件')
const output = JSON.stringify({ schemaVersion: 1, name: config.name.trim(), plugins }, null, 2) + '\n'
const registryPath = join(root, 'registry.json')
if (process.argv.includes('--check')) {
  if (await readFile(registryPath, 'utf8') !== output) throw new Error('registry.json 需要更新，请运行 node scripts/build-registry.mjs')
} else await writeFile(registryPath, output)
console.log(`已校验 ${plugins.length} 个插件`)
