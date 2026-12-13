'use client'

import type { ComponentProps, ReactNode } from 'react'
import { Field } from '@base-ui/react/field'
import { cx } from './utils/cx.ts'

export type FieldPresentationProps = {
  label?: ReactNode
  description?: ReactNode
  error?: ReactNode
  invalid?: boolean
  required?: boolean
  start?: ReactNode
  end?: ReactNode
  /** @deprecated Use `start` — kept as a back-compat alias. */
  prefix?: ReactNode
  /** @deprecated Use `end` — kept as a back-compat alias. */
  suffix?: ReactNode
  render?: ComponentProps<typeof Field.Control>['render']
  className?: string
  controlClassName?: string
  inputClassName?: string
  fieldProps?: ComponentProps<typeof Field.Root>
}

type FieldFrameProps = Pick<
  FieldPresentationProps,
  'label' | 'description' | 'error' | 'required' | 'className' | 'controlClassName' | 'fieldProps'
> & {
  invalid: boolean
  rootClassName: string
  controlBaseClassName: string
  start?: ReactNode
  end?: ReactNode
  children: ReactNode
}

/** Shared labelled-field structure for single-line and multiline controls. */
export function FieldFrame({
  label,
  description,
  error,
  required = false,
  invalid,
  className,
  controlClassName,
  fieldProps,
  rootClassName,
  controlBaseClassName,
  start,
  end,
  children,
}: FieldFrameProps) {
  return (
    <Field.Root className={cx(rootClassName, className)} {...fieldProps}>
      {label != null
        ? (
            <Field.Label className={cx('q-field-label', invalid && 'q-field-label-invalid')}>
              {label}
              {required ? <span aria-hidden className="q-field-required">*</span> : null}
            </Field.Label>
          )
        : null}

      <div className={cx(controlBaseClassName, invalid && 'q-field-control-invalid', controlClassName)}>
        {start != null ? <span className="q-field-affix">{start}</span> : null}
        {children}
        {end != null ? <span className="q-field-affix">{end}</span> : null}
      </div>

      {invalid && error != null
        ? <Field.Error match className="q-field-error">{error}</Field.Error>
        : description != null
          ? <Field.Description className="q-field-description">{description}</Field.Description>
          : null}
    </Field.Root>
  )
}

/** Split shared presentation options from the native input/textarea attributes. */
export function splitFieldProps<T extends FieldPresentationProps>(props: T) {
  const {
    label,
    description,
    error,
    invalid: invalidProp,
    required,
    start,
    end,
    prefix,
    suffix,
    render,
    className,
    controlClassName,
    inputClassName,
    fieldProps,
    ...controlProps
  } = props

  return {
    frame: {
      label,
      description,
      error,
      required,
      invalid: invalidProp ?? error != null,
      start: start ?? prefix,
      end: end ?? suffix,
      className,
      controlClassName,
      fieldProps,
    },
    render,
    inputClassName,
    controlProps,
  }
}
