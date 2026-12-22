// Emergency maintenance deployment. Ship only the notice and its two public images.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { maintenanceResponse } from '../src/maintenance.ts'

const out = '.vercel/output'
const assets = ['usg-emblem.png', 'campus-gate.png']
mkdirSync(out + '/static/brand', { recursive: true })
for (const name of assets) {
  copyFileSync('public/brand/' + name, out + '/static/brand/' + name)
}

const routes = assets.map((name) => ({
  src: '^/brand/' + name.replace('.', '[.]') + '$',
  dest: '/brand/' + name,
  methods: ['GET', 'HEAD'],
}))
for (const [api, src, dest] of [
  [true, '^/api(?:/.*)?$', '/maintenance.json'],
  [false, '^/.*$', '/maintenance.html'],
]) {
  const response = maintenanceResponse('GET', api)
  writeFileSync(out + '/static' + dest, await response.text())
  routes.push({ src, dest, status: 503, headers: Object.fromEntries(response.headers) })
}
writeFileSync(out + '/config.json', JSON.stringify({ version: 3, routes }))
