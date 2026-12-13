'use client'

import type { ComponentProps } from 'react'
import { Field } from '@base-ui/react/field'
import { FieldFrame, type FieldPresentationProps } from '../field-frame.tsx'
import { cx } from '../../utils/cx.ts'

/**
 * Input — a single-line labelled text field on Base UI `Field`. One 40px
 * filled surface whose border turns lime on focus and red on error. For
 * multi-line input use `Textarea`.
 *
 *   <Input label="Email" placeholder="you@example.com" description="We'll never share it" />
 *   <Input label="Name" error="Please enter only letters" defaultValue="Mary387" />
 */

export type InputProps = FieldPresentationProps & Omit<ComponentProps<'input'>, 'size' | 'prefix' | 'color' | 'children'>

export function Input({
  label,
  description,
  error,
  invalid: invalidProp,
  required = false,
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
}: InputProps) {
  const invalid = invalidProp ?? error != null

  return (
    <FieldFrame
      rootClassName="q-field"
      controlBaseClassName="q-field-control"
      label={label}
      description={description}
      error={error}
      required={required}
      invalid={invalid}
      start={start ?? prefix}
      end={end ?? suffix}
      className={className}
      controlClassName={controlClassName}
      fieldProps={fieldProps}
    >
      <Field.Control
        className={cx('q-field-input', inputClassName)}
        aria-invalid={invalid || undefined}
        render={render}
        {...controlProps}
      />
    </FieldFrame>
  )
}
