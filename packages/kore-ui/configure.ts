/*
|--------------------------------------------------------------------------
| Configure hook for @kore-ui/core
|--------------------------------------------------------------------------
*/

import type ConfigureCommand from '@adonisjs/core/commands/configure'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { stubsRoot } from './stubs/main.js'

export async function configure(command: ConfigureCommand) {
  const appRoot = command.app.makePath()
  const codemods = await command.createCodemods()
  const tasks = command.ui.tasks({ verbose: command.verbose === true })

  tasks
    .add('Check package.json', async (task) => {
      const pkgPath = join(appRoot, 'package.json')
      if (!existsSync(pkgPath)) {
        return task.error('package.json not found')
      }
      return 'package.json found'
    })
    .add('Install Tailwind CSS and dependencies', async (task) => {
      const pkgPath = join(appRoot, 'package.json')
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'))
      const deps = { ...pkg.dependencies, ...pkg.devDependencies }
      const tailwindVersion = deps['tailwindcss']
      const hasTailwind = !!tailwindVersion
      const isV4 =
        typeof tailwindVersion === 'string' &&
        (tailwindVersion.startsWith('4') ||
          tailwindVersion.includes('^4') ||
          tailwindVersion.includes('~4'))

      const toInstall: { name: string; isDevDependency: boolean }[] = []

      if (!hasTailwind) {
        task.update('Installing tailwindcss@^4')
        toInstall.push({ name: 'tailwindcss@^4', isDevDependency: true })
      } else if (!isV4) {
        task.update('Upgrading to tailwindcss@^4')
        toInstall.push({ name: 'tailwindcss@^4', isDevDependency: true })
      }

      if (!deps['tailwind-variants']) {
        toInstall.push({ name: 'tailwind-variants', isDevDependency: true })
      }
      if (!deps['tailwind-merge']) {
        toInstall.push({ name: 'tailwind-merge', isDevDependency: true })
      }
      if (!deps['@iconify-json/ph']) {
        toInstall.push({ name: '@iconify-json/ph', isDevDependency: false })
      }

      if (toInstall.length === 0) {
        return 'Dependencies already satisfied'
      }

      try {
        await codemods.installPackages(toInstall)
        const names = toInstall.map((p) => p.name).join(', ')
        return `Installed: ${names}`
      } catch (error) {
        if (command.verbose) {
          command.logger.fatal(error)
          return task.error('Unable to install packages')
        }
        return task.error(error)
      }
    })
    .add('Register provider and commands in adonisrc', async (task) => {
      try {
        await codemods.updateRcFile((rcFile) => {
          rcFile
            .addProvider('@kore-ui/core/providers/ui_provider')
            .addCommand('@kore-ui/core/commands')
        })
        return 'adonisrc.ts updated'
      } catch (error) {
        if (command.verbose) {
          command.logger.fatal(error)
          return task.error('Unable to update adonisrc')
        }
        return task.error(error)
      }
    })
    .add('Create config/kore_ui.ts', async (task) => {
      try {
        await codemods.makeUsingStub(stubsRoot, 'config/kore_ui.stub', {})
        return 'config/kore_ui.ts created'
      } catch (error) {
        if (command.verbose) {
          command.logger.fatal(error)
          return task.error('Unable to create config file')
        }
        return task.error(error)
      }
    })

  await tasks.run()

  if (tasks.getState() === 'succeeded') {
    command.logger.success('Kore UI configured successfully')
  } else {
    command.exitCode = 1
  }
}
