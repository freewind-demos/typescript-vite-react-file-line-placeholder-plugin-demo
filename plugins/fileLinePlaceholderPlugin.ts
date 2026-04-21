import path from 'node:path'
import { parse } from '@babel/parser'
import traverseModule from '@babel/traverse'
import type { NodePath } from '@babel/traverse'
import type { Identifier } from '@babel/types'
import MagicString from 'magic-string'
import type { Plugin } from 'vite'

export interface FileLinePlaceholderOptions {
  marker?: string
}

const SUPPORTED_EXTENSIONS = /\.(?:[cm]?ts|tsx)$/
const traverse =
  ('default' in traverseModule ? traverseModule.default : traverseModule) as
    typeof import('@babel/traverse').default

export function fileLinePlaceholderPlugin(
  options: FileLinePlaceholderOptions = {},
): Plugin {
  const marker = options.marker ?? '$FL$'

  return {
    name: 'file-line-placeholder-plugin',
    enforce: 'pre',
    transform(code, id) {
      const cleanId = stripQuery(id)

      if (
        cleanId.endsWith('.d.ts') ||
        !SUPPORTED_EXTENSIONS.test(cleanId) ||
        !code.includes(marker)
      ) {
        return null
      }

      const parserPlugins = ['typescript'] as ('typescript' | 'jsx')[]
      if (cleanId.endsWith('x')) {
        parserPlugins.push('jsx')
      }

      const ast = parse(code, {
        sourceType: 'module',
        sourceFilename: cleanId,
        plugins: parserPlugins,
      })

      const magic = new MagicString(code)
      let changed = false
      const absoluteFilePath = path.isAbsolute(cleanId)
        ? cleanId
        : path.resolve(cleanId)

      traverse(ast, {
        Identifier(identifierPath: NodePath<Identifier>) {
          const node = identifierPath.node

          if (node.name !== marker || !identifierPath.isReferencedIdentifier()) {
            return
          }

          if (node.start == null || node.end == null) {
            return
          }

          const position = indexToLineColumn(code, node.start)
          const replacement = JSON.stringify(
            `${absoluteFilePath}:${position.line}:${position.column}`,
          )

          magic.overwrite(node.start, node.end, replacement)
          changed = true
        },
      })

      if (!changed) {
        return null
      }

      return {
        code: magic.toString(),
        map: magic.generateMap({
          hires: true,
          source: cleanId,
        }),
      }
    },
  }
}

function stripQuery(id: string) {
  const queryIndex = id.search(/[?#]/)
  return queryIndex >= 0 ? id.slice(0, queryIndex) : id
}

function indexToLineColumn(code: string, index: number) {
  let line = 1
  let column = 1

  for (let cursor = 0; cursor < index; cursor += 1) {
    const current = code[cursor]

    if (current === '\n') {
      line += 1
      column = 1
      continue
    }

    if (current !== '\r') {
      column += 1
    }
  }

  return { line, column }
}
