import { useEffect, useRef } from 'react'

type Point = {
  x: number
  y: number
  z: number
}

type ProjectedPoint = Point

interface KnowledgeCoreProps {
  motionEnabled?: boolean
}

const POINT_COUNT = 220
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

const points: Point[] = Array.from({ length: POINT_COUNT }, (_, index) => {
  const y = 1 - (2 * (index + 0.5)) / POINT_COUNT
  const radius = Math.sqrt(1 - y * y)
  const angle = index * GOLDEN_ANGLE

  return {
    x: radius * Math.cos(angle),
    y,
    z: radius * Math.sin(angle),
  }
})

const edges: [number, number][] = []

for (let i = 0; i < points.length; i++) {
  for (let j = i + 1; j < points.length; j++) {
    const a = points[i]!
    const b = points[j]!

    if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.29) {
      edges.push([i, j])
    }
  }
}

export function KnowledgeCore({ motionEnabled = true }: KnowledgeCoreProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const angleRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    let width = 0
    let height = 0
    let frame = 0
    let lastTime = 0
    let visible = false
    let disposed = false

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const draw = () => {
      if (!width || !height || disposed) return

      context.clearRect(0, 0, width, height)

      const cx = width / 2
      const cy = height / 2
      const radius = Math.min(width, height) * 0.34
      const angle = angleRef.current

      // Warm, layered ambient glow.
      const glow = context.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.7)

      glow.addColorStop(0, 'rgba(198, 177, 237, 0.17)')
      glow.addColorStop(0.45, 'rgba(237, 181, 155, 0.085)')
      glow.addColorStop(0.75, 'rgba(177, 212, 184, 0.045)')
      glow.addColorStop(1, 'rgba(198, 177, 237, 0)')

      context.fillStyle = glow
      context.fillRect(0, 0, width, height)

      // Independently animated orbital rings.
      context.save()
      context.translate(cx, cy)

      const orbitColors = [
        'rgba(198, 177, 237, 0.28)',
        'rgba(237, 181, 155, 0.32)',
        'rgba(177, 212, 184, 0.26)',
      ]

      for (let index = 0; index < 3; index++) {
        const orbitRotation = -0.32 + index * 0.12 + angle * (index === 1 ? -0.18 : 0.12)

        const orbitWidth = radius * (1.38 + index * 0.08)
        const orbitHeight = radius * (0.25 + index * 0.04)

        context.save()
        context.rotate(orbitRotation)

        context.beginPath()
        context.ellipse(0, 0, orbitWidth, orbitHeight, 0, 0, Math.PI * 2)

        context.strokeStyle = orbitColors[index]!
        context.lineWidth = 0.9
        context.stroke()

        // Moving orbital particle.
        const particleAngle = angle * (index === 1 ? -1.35 : 1.0) + index * 2.1

        const particleX = Math.cos(particleAngle) * orbitWidth
        const particleY = Math.sin(particleAngle) * orbitHeight

        context.beginPath()
        context.arc(particleX, particleY, 3.1, 0, Math.PI * 2)

        context.shadowColor = orbitColors[index]!
        context.shadowBlur = 13
        context.fillStyle = orbitColors[index]!
        context.fill()

        context.shadowBlur = 0
        context.restore()
      }

      context.restore()

      // Three-dimensional perspective projection.
      const projected: ProjectedPoint[] = points.map(({ x, y, z }) => {
        const rotatedX = x * Math.cos(angle) + z * Math.sin(angle)
        const rotatedZ = -x * Math.sin(angle) + z * Math.cos(angle)

        const rotatedY = y * Math.cos(0.3) - rotatedZ * Math.sin(0.3)

        const depth = y * Math.sin(0.3) + rotatedZ * Math.cos(0.3)

        const perspective = 3.5 / (3.5 - depth)

        return {
          x: cx + rotatedX * radius * perspective,
          y: cy + rotatedY * radius * perspective,
          z: depth,
        }
      })

      // Neural connections with restrained accent variation.
      for (const [i, j] of edges) {
        const a = projected[i]!
        const b = projected[j]!
        const depth = (a.z + b.z + 2) / 4
        const opacity = 0.13 + depth * 0.42

        context.beginPath()
        context.moveTo(a.x, a.y)
        context.lineTo(b.x, b.y)

        context.strokeStyle =
          i % 9 === 0
            ? `rgba(237, 181, 155, ${opacity * 0.75})`
            : i % 7 === 0
              ? `rgba(177, 212, 184, ${opacity * 0.8})`
              : `rgba(198, 177, 237, ${opacity})`

        context.lineWidth = 0.7 + depth * 0.25
        context.stroke()
      }

      // Draw rear particles first.
      const sorted = [...projected].sort((a, b) => a.z - b.z)

      for (const point of sorted) {
        const depth = (point.z + 1) / 2

        context.beginPath()
        context.arc(point.x, point.y, 0.8 + depth * 1.35, 0, Math.PI * 2)

        context.fillStyle =
          depth > 0.78
            ? `rgba(237, 181, 155, ${0.35 + depth * 0.45})`
            : depth > 0.48
              ? `rgba(198, 177, 237, ${0.32 + depth * 0.55})`
              : `rgba(177, 212, 184, ${0.24 + depth * 0.48})`

        context.fill()
      }
    }

    const resize = () => {
      const bounds = canvas.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)

      width = bounds.width
      height = bounds.height

      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)

      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw()
    }

    const stopAnimation = () => {
      if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }

      lastTime = 0
    }

    const animate = (time: number) => {
      frame = 0

      if (disposed || !motionEnabled || !visible || document.hidden) {
        return
      }

      const elapsed = lastTime ? Math.min(time - lastTime, 50) : 0

      lastTime = time
      angleRef.current += elapsed * 0.0009

      draw()
      frame = requestAnimationFrame(animate)
    }

    const startAnimation = () => {
      if (disposed || !motionEnabled || !visible || document.hidden || frame) {
        return
      }

      lastTime = 0
      frame = requestAnimationFrame(animate)
    }

    const handleVisibility = () => {
      if (document.hidden) {
        stopAnimation()
      } else {
        startAnimation()
      }
    }

    const handleMotionPreference = () => {
      stopAnimation()
      draw()
      startAnimation()
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false

      if (visible) {
        startAnimation()
      } else {
        stopAnimation()
      }
    })

    visibilityObserver.observe(canvas)

    document.addEventListener('visibilitychange', handleVisibility)
    reducedMotion.addEventListener('change', handleMotionPreference)

    resize()

    return () => {
      disposed = true
      stopAnimation()

      resizeObserver.disconnect()
      visibilityObserver.disconnect()

      document.removeEventListener('visibilitychange', handleVisibility)
      reducedMotion.removeEventListener('change', handleMotionPreference)
    }
  }, [motionEnabled])

  return (
    <div className="knowledge-core" aria-hidden="true">
      <canvas ref={canvasRef} />
      <div className="core-caption">
        <span className="core-indicator" />
        Knowledge intelligence core
      </div>
    </div>
  )
}
