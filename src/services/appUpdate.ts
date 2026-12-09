declare const __APP_VERSION__: string
export async function checkAppUpdate(): Promise<boolean> {
  const response = await fetch(new URL('version.json', document.baseURI), { cache: 'no-store' })
  if (!response.ok) throw Error('数据已同步，暂时无法检查功能更新')
  const version = await response.json()
  if (typeof version.version !== 'string') throw Error('数据已同步，版本信息暂不可用')
  if (version.version === __APP_VERSION__) return false
  const url = new URL(location.href)
  url.searchParams.set('v', version.version)
  location.replace(url.href)
  return true
}
