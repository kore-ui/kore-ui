import type { IconifyJSON } from '@iconify/types'

interface IconifyPackage {
  icons: IconifyJSON
}

export type KoreUiConfig = {
  componentsPath: string
  icon: () => Promise<IconifyPackage>
  strategy?: string
}
