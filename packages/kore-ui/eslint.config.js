import { configPkg } from '@adonisjs/eslint-config'

export default configPkg({
  parserOptions: {
    projectService: true,
    tsconfigRootDir: import.meta.dirname,
  },
})
