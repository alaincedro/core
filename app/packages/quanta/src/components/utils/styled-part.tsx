import { createElement } from 'react'
import type { ComponentProps, ElementType } from 'react'
import { closeButton, CloseIcon } from '../close-button/index.ts'
import { Icon } from '../icon/index.ts'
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

/** Create a shared styled dismiss button around a primitive Close component. */
export function createPrimitiveCloseButton<T extends ElementType>(PrimitiveClose: T) {
  type Props = Omit<ComponentProps<T>, 'className'> & { className?: string }

  return function CloseButton({ className, children, ...props }: Props) {
    return createElement(PrimitiveClose as ElementType<any>, {
      'aria-label': 'Close',
      className: closeButton({}, className),
      ...props,
      children: children ?? createElement(Icon, { as: CloseIcon, size: 'md' }),
    })
  }
}
