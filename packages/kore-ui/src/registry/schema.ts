/**
 * Registry item: one component (e.g. button) with its files and optional deps.
 * Files are fetched from registryBaseUrl + file.path (e.g. GitHub raw).
 */
export type RegistryFile = {
  path: string
  type?: string
}

export type RegistryItem = {
  name: string
  type?: string
  files?: RegistryFile[]
  registryDependencies?: string[]
}

export type Registry = RegistryItem[]
