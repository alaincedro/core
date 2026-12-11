import type { SVGProps } from 'react'

/**
 * Unit-test glyphs for Quanta's private icon package imports.
 * These keep component tests focused on layout, accessibility and interaction;
 * the application supplies the real public Material Symbols bridge at runtime.
 */
const Glyph = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" {...props}>
    <path d="M5 5h14v14H5z" />
  </svg>
)

export {
  Glyph as IconMagnifyingGlass2Outlined,
  Glyph as IconMagnifyingGlassOutlined,
  Glyph as IconFolder1Outlined,
  Glyph as IconCheckmark2MediumOutlined,
  Glyph as IconPlusMediumOutlined,
  Glyph as IconPinFilledThin,
  Glyph as IconExclamationTriangleOutlined,
  Glyph as IconCrossMediumOutlined,
  Glyph as IconCircleXOutlined,
  Glyph as IconCircleOutlined,
  Glyph as IconCircleInfoOutlined,
  Glyph as IconCircleCheckOutlined,
  Glyph as IconChevronRightMediumOutlined,
  Glyph as IconChevronLeftMediumOutlined,
  Glyph as IconChevronGrabberVerticalOutlined,
  Glyph as IconChevronDownMediumOutlined,
  Glyph as IconChevronBottomOutlined,
}
