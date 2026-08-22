import type { Rectangle } from 'electron'

export type WindowCorner = 'top-right' | 'bottom-right'

export function getCornerAnchoredBounds(
  workArea: Rectangle,
  size: Pick<Rectangle, 'width' | 'height'>,
  corner: WindowCorner
): Rectangle {
  const width = Math.min(workArea.width, Math.max(1, Math.round(size.width)))
  const height = Math.min(workArea.height, Math.max(1, Math.round(size.height)))

  return {
    x: workArea.x + workArea.width - width,
    y: corner === 'top-right' ? workArea.y : workArea.y + workArea.height - height,
    width,
    height
  }
}
