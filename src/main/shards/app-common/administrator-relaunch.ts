export interface AdministratorRelaunchOptions {
  executablePath: string
  applicationPath: string
  isPackaged: boolean
}

export function getAdministratorRelaunchArguments({
  executablePath,
  applicationPath,
  isPackaged
}: AdministratorRelaunchOptions) {
  return isPackaged ? [executablePath] : [executablePath, applicationPath]
}
