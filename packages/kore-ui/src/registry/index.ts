import type { Registry } from './schema.js'

export const ui: Registry = [
  {
    name: 'button',
    type: 'registry:ui',
    files: [{ path: 'button.edge', type: 'registry:ui' }],
  },
  {
    name: 'input',
    type: 'registry:ui',
    files: [{ path: 'input.edge', type: 'registry:ui' }],
  },
  {
    name: 'alert-dialog',
    type: 'registry:ui',
    registryDependencies: ['button'],
    files: [{ path: 'alert-dialog.edge', type: 'registry:ui' }],
  },
]
