import { describe, expect } from 'vitest'
import { test, fc } from '@fast-check/vitest'
import { preservedItemFields } from './orderItemDrafts'
import type { OrderItemDto } from '../types/api'

const text = fc.oneof(fc.string(), fc.constant(''), fc.constantFrom('ポケモンカード', '😀 promo', 'é'))
const nullable = <T>(arbitrary: fc.Arbitrary<T>) => fc.option(arbitrary, { nil: null })
const currency = fc.constantFrom('EUR' as const, 'JPY' as const)

const orderItem: fc.Arbitrary<OrderItemDto> = fc.record({
  id: fc.uuid(),
  title: text,
  description: nullable(text),
  imageKey: nullable(text),
  condition: nullable(fc.constantFrom('NEW' as const, 'USED' as const)),
  currency,
  maxPrice: nullable(fc.double({ noNaN: true, noDefaultInfinity: true })),
  actualPrice: nullable(fc.double({ noNaN: true, noDefaultInfinity: true })),
  actualPriceCurrency: nullable(currency),
  weight: nullable(fc.double({ noNaN: true, noDefaultInfinity: true })),
  status: fc.constantFrom('REQUESTED' as const, 'CONFIRMING' as const, 'BUYING' as const, 'BOUGHT' as const, 'SHIPPED' as const),
  paid: fc.boolean(),
  paidAt: nullable(text),
  link: nullable(text),
  purchasedAt: nullable(text),
  quantity: fc.integer({ min: 1, max: 1000 }),
  isPreorder: fc.boolean(),
  expectedReleaseDate: nullable(text),
  soldPrice: nullable(fc.double({ noNaN: true, noDefaultInfinity: true })),
  soldPriceCurrency: nullable(currency),
  profit: nullable(fc.double({ noNaN: true, noDefaultInfinity: true })),
})

const deepFreeze = <T extends object>(value: T): T => Object.freeze(value)

describe('preservedItemFields', () => {
  test.prop([orderItem])('carries non-null price and weight fields, drops nulls to undefined', (item) => {
    const patch = preservedItemFields(item)
    for (const field of ['actualPrice', 'soldPrice', 'weight'] as const) {
      if (item[field] === null) expect(patch[field]).toBeUndefined()
      else expect(patch[field]).toBe(item[field])
    }
  })

  test.prop([orderItem])('does not mutate its input', (item) => {
    const frozen = deepFreeze(structuredClone(item))
    expect(() => preservedItemFields(frozen)).not.toThrow()
    expect(frozen).toEqual(item)
  })
})

