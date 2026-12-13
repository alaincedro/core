'use client'

import type { ComponentProps } from 'react'
import { Field } from '@base-ui/react/field'
import { FieldFrame, splitFieldProps, type FieldPresentationProps } from '../field-frame.tsx'
import { cx } from '../utils/cx.ts'

/**
 * Input — a single-line labelled text field on Base UI `Field`. One 40px
 * filled surface whose border turns lime on focus and red on error. For
 * multi-line input use `Textarea`.
 *
 *   <Input label="Email" placeholder="you@example.com" description="We'll never share it" />
 *   <Input label="Name" error="Please enter only letters" defaultValue="Mary387" />
 */

export type InputProps = FieldPresentationProps & Omit<ComponentProps<'input'>, 'size' | 'prefix' | 'color' | 'children'>

export function Input(props: InputProps) {
  const { frame, render, inputClassName, controlProps } = splitFieldProps(props)

  return (
    <FieldFrame {...frame} rootClassName="q-field" controlBaseClassName="q-field-control">
      <Field.Control
        className={cx('q-field-input', inputClassName)}
        aria-invalid={frame.invalid || undefined}
        render={render}
        {...controlProps}
      />
    </FieldFrame>
  )
}
