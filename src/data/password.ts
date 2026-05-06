const PWD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ' // no I, O
const PWD_DIGITS = '23456789' // no 0, 1
const PWD_SYMS = '@#$&'

export function generatePassword(): string {
  const pick = (s: string, n: number) =>
    Array.from({ length: n }, () => s[Math.floor(Math.random() * s.length)]).join('')
  return (
    pick(PWD_ALPHABET, 2) +
    pick(PWD_DIGITS, 4) +
    pick(PWD_SYMS, 1) +
    pick(PWD_ALPHABET.toLowerCase(), 1)
  )
}
