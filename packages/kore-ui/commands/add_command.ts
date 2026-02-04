import { args, BaseCommand, flags } from '@adonisjs/core/ace'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ui as registry } from '../src/registry/index.js'
import type { RegistryItem } from '../src/registry/schema.js'

/** URL base do registry (GitHub raw). Override com --registry no futuro. */
const REGISTRY_BASE_URL = 'https://raw.githubusercontent.com/koreui/kore/main/registry'

export default class KoreUiAddCommand extends BaseCommand {
  static commandName = 'kore-ui:add'
  static description = 'Add a Kore UI component from the registry (fetches from GitHub)'

  @args.string({ description: 'Component name (e.g. button, input)' })
  declare name: string

  @flags.string({
    description: 'Override registry URL (e.g. custom fork or local path)',
  })
  declare registry?: string

  async run() {
    const componentName = this.name.toLowerCase().trim()
    const appRoot = this.app.makePath()
    const config = await this.app.container.make('config')
    const koreUiConfig = config.get('kore_ui') as { componentsPath?: string } | undefined
    const componentsPath = koreUiConfig?.componentsPath ?? 'resources/views/components'
    const registryBaseUrl = this.registry ?? REGISTRY_BASE_URL
    const componentsDir = join(appRoot, componentsPath)

    const item = registry.find((i) => i.name === componentName)
    if (!item) {
      const names = registry.map((i) => i.name).join(', ')
      this.logger.error(`Unknown component "${componentName}". Available: ${names}`)
      return
    }

    const visited = new Set<string>()
    const missingDeps = this.getMissingRegistryDependencies(item, componentsDir)
    if (missingDeps.length > 0) {
      const list = missingDeps.join(', ')
      const installDeps = await this.prompt.confirm(
        `O componente "${componentName}" depende de: ${list}. Deseja instalar também?`,
        { name: 'installDeps', default: true }
      )
      if (installDeps) {
        for (const depName of missingDeps) {
          await this.addComponent(depName, componentsDir, registryBaseUrl, visited)
        }
      }
    }

    await this.addComponent(componentName, componentsDir, registryBaseUrl, visited)
    this.logger.success(`Adicionado: ${componentName}`)
  }

  /**
   * Returns registry dependency names that are not yet present in componentsDir.
   */
  private getMissingRegistryDependencies(item: RegistryItem, componentsDir: string): string[] {
    const deps = item.registryDependencies ?? []
    return deps.filter((depName) => {
      const depItem = registry.find((i) => i.name === depName)
      if (!depItem?.files?.length) return false
      const allExist = depItem.files.every((f) => {
        const targetPath = join(componentsDir, f.path)
        return existsSync(targetPath)
      })
      return !allExist
    })
  }

  /**
   * Fetches and writes one component by name. Skips if already added in this run (visited).
   */
  private async addComponent(
    componentName: string,
    componentsDir: string,
    baseUrl: string,
    visited: Set<string>
  ) {
    if (visited.has(componentName)) return
    const item = registry.find((i) => i.name === componentName)
    if (!item) return
    if (!item.files?.length) {
      visited.add(componentName)
      return
    }

    for (const depName of item.registryDependencies ?? []) {
      await this.addComponent(depName, componentsDir, baseUrl, visited)
    }

    for (const file of item.files) {
      const url = baseUrl.replace(/\/$/, '') + '/' + file.path
      const targetPath = join(componentsDir, file.path)
      const targetDir = dirname(targetPath)
      if (!existsSync(targetDir)) {
        mkdirSync(targetDir, { recursive: true })
      }
      try {
        const res = await fetch(url)
        if (!res.ok) {
          this.logger.warning(`Não foi possível baixar ${url} (${res.status})`)
          continue
        }
        const content = await res.text()
        writeFileSync(targetPath, content, 'utf-8')
        this.logger.info(`  ${file.path}`)
      } catch (err) {
        this.logger.warning(`Erro ao baixar ${url}: ${err}`)
      }
    }
    visited.add(componentName)
  }
}
