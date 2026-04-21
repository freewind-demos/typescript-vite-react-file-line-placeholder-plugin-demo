# TypeScript + Vite + React：FileLine Placeholder plugin

## 简介

这个 Demo 演示一个自定义 Vite 插件：当它在 `.ts` 或 `.tsx` 代码里看到指定占位标记时，会把这个标记替换成它所在位置的源码坐标：

```text
绝对路径:行:列
```

这样你在页面里看到某个组件、某条记录或某段 UI 时，可以直接把页面上显示的源码坐标发给同事，不需要再口头描述“应该在左边那个卡片组件附近”。

## 快速开始

### 环境要求

需要：

- Node.js 20.10+  
- pnpm

这个 Demo 当前固定使用：

- `vite@6.4.2`
- `@vitejs/plugin-react@5.2.0`

这样可以兼容本机现有的 Node 20.10 环境；如果直接使用 Vite 8，会要求更高的 Node 版本。

### 运行

```bash
cd typescript-vite-react-file-line-placeholder-plugin-demo
pnpm install
pnpm dev
```

生产构建：

```bash
pnpm build
```

## 概念讲解

### 第一部分：占位标记长什么样

这个 Demo 约定的标记是：

```ts
$FL$
```

在业务代码里，它看起来像一个全局常量：

```ts
const source = $FL$
```

或者在 TSX 里这样用：

```tsx
<aside data-source={$FL$} />
```

为了让 TypeScript 不报“未定义变量”，仓库里额外放了一个声明文件：

```ts
declare global {
  const $FL$: string
}
```

注意，这个值并不会真的在浏览器运行时存在。真正的替换发生在 Vite 的 `transform` 阶段。

### 第二部分：插件怎么判断该替换哪里

插件文件在：

```ts
plugins/fileLinePlaceholderPlugin.ts
```

核心思路不是直接做字符串替换，而是：

1. 用 `@babel/parser` 解析 `.ts/.tsx` 源码
2. 用 `@babel/traverse` 遍历 AST
3. 只处理“被真正引用到的标识符”
4. 用 `magic-string` 把它替换成字符串字面量

核心逻辑大致是：

```ts
traverse(ast, {
  Identifier(identifierPath) {
    const node = identifierPath.node

    if (node.name !== marker || !identifierPath.isReferencedIdentifier()) {
      return
    }

    const position = indexToLineColumn(code, node.start!)
    const replacement = JSON.stringify(
      `${absoluteFilePath}:${position.line}:${position.column}`,
    )

    magic.overwrite(node.start!, node.end!, replacement)
  },
})
```

这样有两个直接好处：

- 不会误伤注释里的文本
- 不会误伤字符串字面量里的 `$FL$`

### 第三部分：为什么页面里能直接看到路径

因为插件把占位标记替换成了普通字符串，所以业务代码最终看到的是这种结果：

```ts
const source =
  "/Volumes/SN550-2T/freewind-demos/typescript-vite-react-file-line-placeholder-plugin-demo/src/App.tsx:10:27"
```

随后 React 正常把它渲染到页面上。  
这也是为什么这个功能很适合“调试可视化定位”。

### 第四部分：TS 和 TSX 都会生效

这个 Demo 现在只保留两类最小演示：

1. `src/App.tsx`

这里展示 TSX 组件中的占位标记会被替换。

2. `src/demoMetadata.ts`

这里展示普通 TS 模块中的占位标记也会被替换，然后再由页面渲染出来。

## 完整示例

### 在 `vite.config.ts` 注册插件

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileLinePlaceholderPlugin } from './plugins/fileLinePlaceholderPlugin'

export default defineConfig({
  plugins: [fileLinePlaceholderPlugin(), react()],
})
```

这里的 `marker` 是可配置的，所以你以后可以换成自己的占位符名字。

### 插件主体

```ts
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

      // 解析 AST，找出真正的标识符引用，再替换成 "绝对路径:行:列"
    },
  }
}
```

`enforce: 'pre'` 的意思是先于 React 插件运行，这样 JSX 还没被转成别的形式时，我们就能拿到最原始的 TS/TSX 源码位置。

### 业务代码中的写法

```tsx
const appModuleLocation = $FL$

function App() {
  const appRenderLocation = $FL$

  return (
    <section>
      <div>{appModuleLocation}</div>
      <div>{appRenderLocation}</div>
    </section>
  )
}
```

`src/demoMetadata.ts` 里也有同样的写法，所以页面上会同时显示一条来自 TSX、一条来自 TS 的坐标。

## 注意事项

- 这个 Demo 当前支持的是“裸标识符”写法，也就是 `$FL$` 直接出现在表达式位置。
- 如果你把它写进普通字符串里，比如 `'$FL$'`，插件不会替换，因为那不是 AST 里的标识符引用。
- 输出的是绝对路径，所以构建机不同，最后显示出来的路径也会不同。
- 这个插件很适合内部调试、联调和沟通定位；如果用于线上环境，通常要再考虑是否暴露本机绝对路径。

## 完整讲解（中文）

这个 Demo 的核心目的很单纯：**让页面本身成为“源码定位器”**。

平时你在浏览器里看到一个组件时，知道它大概来自某个 TSX 文件，但真正交流起来经常还是费劲。比如你可能会说：

```text
就是那个页面左边第二个卡片，标题下面那一行
```

这种描述很容易歧义。这个插件的做法是反过来想：

既然页面最终要渲染文本，那我就让构建阶段把一个固定占位标记直接编译成源码坐标。这样页面上显示出来的就不是“猜测”，而是精确到文件、行、列的结果。

它的流程是这样的：

1. 你在 `.ts` 或 `.tsx` 里写 `$FL$`
2. Vite 在 `transform` 阶段读到原始源码
3. 插件先把源码解析成 AST
4. 插件找到名字等于这个 marker 的标识符引用
5. 插件根据字符偏移计算出它所在的行和列
6. 插件把这个标识符替换成字符串字面量  
   例如：

```ts
"/Volumes/SN550-2T/freewind-demos/typescript-vite-react-file-line-placeholder-plugin-demo/src/components/SourcePanel.tsx:4:26"
```

7. 后续 React/Vite 正常继续构建
8. 浏览器里渲染出来的自然就是这串定位信息

为什么这里不用正则直接全局替换？因为那样很粗糙。  
如果你在注释、字符串、类型位置里也恰好写了这个文本，正则很可能会误替换，最后要么行为不对，要么源码直接坏掉。AST 的好处就是它知道“这是个真正的变量引用”还是“只是文本长得像”。

这个 Demo 还特意做了两个层面的验证。

第一个是 `src/App.tsx`，证明在 TSX 组件里写这个占位符，页面上能直接显示当前组件对应的源码位置。

第二个是 `src/demoMetadata.ts`，证明即使不在 JSX 里，只要是普通 TS 模块里的表达式引用，同样可以被替换。这样你以后完全可以把它放在配置对象、调试元数据、日志上下文里。

如果你后面想把它从 Demo 变成真正可复用的插件，下一步通常会做这几件事：

- 把 `marker` 做成 npm 包选项
- 增加 `include` / `exclude` 过滤规则
- 增加生产环境开关，避免线上暴露绝对路径
- 视需要改成支持字符串占位符、模板标签或函数调用形式

这套基础已经在这个 Demo 里跑通了。你可以直接在页面上看效果，也可以把插件文件抽出去，继续封装成单独的 Vite 插件包。
