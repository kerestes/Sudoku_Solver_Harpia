import { describe, expect, it } from 'vitest'
import { gridToString, parseGridString } from './parse'
import { SIZES } from './sizes'

const VALID_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]

describe('parseGridString', () => {
  it('chaîne correcte', () => {
    expect(parseGridString('1234341223414123', 4)).toEqual(VALID_4x4)
  })

  it('avec espaces et sauts de ligne', () => {
    const text = '1 2 3 4\n3 4 1 2\n2 3 4 1\n4 1 2 3'
    expect(parseGridString(text, 4)).toEqual(VALID_4x4)

    const text9 =
      '530070000\n600195000\n098000060\n800006000\n400803000\n700026000\n060000280\n000419005\n000080079'
    const parsed = parseGridString(text9, 9)
    expect(parsed).not.toBeNull()
    expect(parsed!.length).toBe(81)
    expect(parsed![0]).toBe(5)
    expect(parsed![1]).toBe(3)
    expect(parsed![2]).toBe(0)
  })

  it('avec 0, . et - comme vide', () => {
    const text = '1 2 . 4\n3 4 1 -\n2 3 4 1\n4 1 2 3'
    expect(parseGridString(text, 4)).toEqual([1, 2, 0, 4, 3, 4, 1, 0, 2, 3, 4, 1, 4, 1, 2, 3])
  })

  it('grille vide totale', () => {
    expect(parseGridString('0000000000000000', 4)).toEqual(new Array(16).fill(0))
    expect(parseGridString('................', 4)).toEqual(new Array(16).fill(0))
    expect(parseGridString('----------------', 4)).toEqual(new Array(16).fill(0))
  })

  it('chaîne de mauvaise longueur', () => {
    expect(parseGridString('1234', 4)).toBeNull()
    expect(parseGridString('12343412234141234', 4)).toBeNull()
    expect(parseGridString('', 4)).toBeNull()
    expect(parseGridString('1234341223414123', 9)).toBeNull()
  })

  it('caractères invalides', () => {
    expect(parseGridString('12a4341223414123', 4)).toBeNull()
    expect(parseGridString('12 3 4 3412 23414123', 4)).not.toBeNull() // espaces OK
    expect(parseGridString('1;2;3;4', 4)).toBeNull()
  })

  it('valeurs hors domaine', () => {
    expect(parseGridString('5234341223414123', 4)).toBeNull() // 5 > 4
    expect(parseGridString('1234341223414123', 3)).toBeNull() // 4 > 3
  })

  it('format espacé pour 16×16 (valeurs 10..16)', () => {
    const row = '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16'
    const text = Array.from({ length: 16 }, () => row).join('\n')
    const expected = Array.from({ length: 16 }, () => [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
    ])
    expect(parseGridString(text, 16)).toEqual(expected.flat())
  })
})

describe('gridToString', () => {
  it('chaîne de chiffres, une ligne par rang', () => {
    expect(gridToString(VALID_4x4)).toBe('1234\n3412\n2341\n4123')
  })

  it('lève une erreur si la longueur n\u2019est pas un carré parfait', () => {
    expect(() => gridToString([1, 2, 3])).toThrow(RangeError)
  })
})

describe('round-trip gridToString → parseGridString', () => {
  for (const size of SIZES) {
    it(`round-trip ${size}×${size}`, () => {
      const grid = new Array(size * size).fill(0)
      for (let i = 0; i < size * size; i += 3) {
        grid[i] = (i % size) + 1
      }
      const text = gridToString(grid)
      const parsed = parseGridString(text, size)
      expect(parsed).not.toBeNull()
      expect(parsed).toEqual(grid)
    })
  }

  it('round-trip sur grille 9×9 partiellement remplie', () => {
    const grid = '530070000600195000098000060800006000400803000700026000060000280000419005000080079'
      .split('')
      .map(Number)
    const text = gridToString(grid)
    expect(parseGridString(text, 9)).toEqual(grid)
  })
})
