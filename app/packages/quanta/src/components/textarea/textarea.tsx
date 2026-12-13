'use client'

import type { ComponentProps } from 'react'
import { Field } from '@base-ui/react/field'
import { FieldFrame, type FieldPresentationProps } from '../field-frame.tsx'
import { cx } from '../../utils/cx.ts'

/**
 * Textarea — a multi-line labelled field on Base UI `Field`. Shares the
 * Input field scaffolding while its control grows vertically and stays
 * top-aligned. `rows` sets the textarea's intrinsic row count.
 *
 *   <Textarea label="Bio" placeholder="Add description" description="We'll never share it" />
 *   <Textarea label="Notes" rows={6} error="Please enter only letters" defaultValue="Mary387" />
 */

export type TextareaProps = FieldPresentationProps & Omit<ComponentProps<'textarea'>, 'prefix' | 'color' | 'children'>

export function Textarea({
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
  rows,
  className,
  controlClassName,
  inputClassName,
  fieldProps,
  ...controlProps
}: TextareaProps) {
  const invalid = invalidProp ?? error != null

  return (
    <FieldFrame
      rootClassName="q-field q-field-multiline"
      controlBaseClassName="q-field-control q-field-control-multiline"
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
        render={render ?? <textarea rows={rows} />}
        className={cx('q-field-input q-field-input-multiline', inputClassName)}
        aria-invalid={invalid || undefined}
        {...(controlProps as unknown as ComponentProps<typeof Field.Control>)}
      />
    </FieldFrame>
  )
}
