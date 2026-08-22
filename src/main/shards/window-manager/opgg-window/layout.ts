export interface DisplayWorkArea {
  x: number
  y: number
  width: number
  height: number
}

export function getDefaultOpggWindowBounds(
  workArea: DisplayWorkArea,
  options: {
    minimumWidth: number
    minimumHeight: number
    preferredHeight: number
  }
) {
  const width = Math.min(
    workArea.width,
    Math.max(options.minimumWidth, Math.floor((workArea.width * 2) / 3))
  )
  const height = Math.min(workArea.height, Math.max(options.minimumHeight, options.preferredHeight))

  return {
    x: workArea.x + workArea.width - width,
    y: workArea.y,
    width,
    height
  }
}
