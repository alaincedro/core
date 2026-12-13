import { createElement } from 'react'
import type { ComponentProps, ElementType } from 'react'
import { cx } from './cx.ts'

/** Create a typed primitive wrapper that applies a component's base class. */
export function createStyledPart<T extends ElementType>(Component: T, baseClassName: string) {
  type Props = Omit<ComponentProps<T>, 'className'> & { className?: string }

  return function StyledPart({ className, ...props }: Props) {
    return createElement(Component as ElementType<any>, {
      ...props,
      className: cx(baseClassName, className),
    })
  }
}
