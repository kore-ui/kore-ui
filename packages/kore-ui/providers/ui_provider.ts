import type { ApplicationService } from '@adonisjs/core/types'
import edge from 'edge.js'
import type { KoreUiConfig } from '../src/types.js'
import { edgeIconify, addCollection } from 'edge-iconify'

export default class UiServiceProvider {
  constructor(protected app: ApplicationService) {}

  async boot() {
    const { tv } = await import('tailwind-variants')
    const config = await this.app.container.make('config')
    const koreUiConfig = config.get<KoreUiConfig>('kore_ui', { strategy: 'base', icon: 'phosphor' })

    edge.mount('ui', koreUiConfig.componentsPath)

    edge.global('$ui', {
      variants: tv,
      config: {
        strategy: koreUiConfig.strategy ?? 'base',
      },
    })

    const { icons } = await koreUiConfig.icon()
    addCollection(icons)

    edge.use(edgeIconify)
  }
}
