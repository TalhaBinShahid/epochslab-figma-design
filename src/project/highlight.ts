export type Token = { text: string; cls?: string }

const KEYWORDS = new Set(
  'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(
    ' ',
  ),
)
const CONSTANTS = new Set(['True', 'False', 'None'])
const BUILTINS = new Set(['print', 'len', 'list', 'dict', 'int', 'float', 'str', 'max', 'min', 'sum', 'sorted', 'range', 'open'])

const PATTERN =
  /(#.*$)|((?:[rfbuRFBU]{1,2})?"(?:[^"\\]|\\.)*"|(?:[rfbuRFBU]{1,2})?'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|([\s\S])/gm

/** Tiny Python tokenizer, enough for readable notebook cells without a dependency. */
export function highlightLine(line: string): Token[] {
  const tokens: Token[] = []
  PATTERN.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = PATTERN.exec(line))) {
    const [text, comment, string, number, word] = match
    if (comment) tokens.push({ text, cls: 'tk-com' })
    else if (string) tokens.push({ text, cls: 'tk-str' })
    else if (number) tokens.push({ text, cls: 'tk-num' })
    else if (word) {
      const next = line.slice(PATTERN.lastIndex).trimStart()[0]
      if (KEYWORDS.has(word)) tokens.push({ text, cls: 'tk-kw' })
      else if (CONSTANTS.has(word)) tokens.push({ text, cls: 'tk-num' })
      else if (BUILTINS.has(word)) tokens.push({ text, cls: 'tk-bi' })
      else if (next === '(') tokens.push({ text, cls: 'tk-fn' })
      else tokens.push({ text })
    } else tokens.push({ text })
  }
  return tokens
}
