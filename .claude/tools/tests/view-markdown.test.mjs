import { test } from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml, bodyOf, renderMarkdown, renderFile } from '../lib/view-markdown.mjs'

test('escapeHtml escapes the five characters', () => {
  assert.equal(escapeHtml(`<a href="x" class='y'>&</a>`), '&lt;a href=&quot;x&quot; class=&#39;y&#39;&gt;&amp;&lt;/a&gt;')
})

test('bodyOf strips a leading frontmatter block only', () => {
  assert.equal(bodyOf('---\nid: S1\ntitle: x\n---\n# Body\n'), '# Body\n')
  assert.equal(bodyOf('# No front\n---\nx'), '# No front\n---\nx')
  assert.equal(bodyOf('---\nunclosed\n'), '---\nunclosed\n')
  assert.equal(bodyOf(undefined), 'undefined')
})

test('headings h1 to h6', () => {
  assert.equal(renderMarkdown('# One\n## Two\n###### Six'), '<h1>One</h1>\n<h2>Two</h2>\n<h6>Six</h6>')
})

test('paragraph lines join, blank lines end paragraphs', () => {
  assert.equal(renderMarkdown('a\nb\n\nc'), '<p>a\nb</p>\n<p>c</p>')
})

test('nested unordered list with a continuation line', () => {
  assert.equal(
    renderMarkdown('- a\n  more\n  - b\n  - c\n- d'),
    '<ul><li>a\nmore<ul><li>b</li><li>c</li></ul></li><li>d</li></ul>',
  )
})

test('ordered list with both marker forms', () => {
  assert.equal(renderMarkdown('1. a\n2) b'), '<ol><li>a</li><li>b</li></ol>')
})

test('table with header and two rows', () => {
  assert.equal(
    renderMarkdown('| h1 | h2 |\n|---|:--:|\n| a | b |\n| c | d |\nafter'),
    '<table><thead><tr><th>h1</th><th>h2</th></tr></thead><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>\n<p>after</p>',
  )
})

test('fenced code with tildes and with backticks', () => {
  assert.equal(renderMarkdown('~~~\n# not <h>\n~~~'), '<pre><code># not &lt;h&gt;</code></pre>')
  assert.equal(renderMarkdown('```js\nlet a = 1\n~~~\n```\nafter'), '<pre><code>let a = 1\n~~~</code></pre>\n<p>after</p>')
  assert.equal(renderMarkdown('````\nx\n```\ny'), '<pre><code>x\n```\ny</code></pre>')
})

test('inline code, bold, em', () => {
  assert.equal(renderMarkdown('a `**b** <c>` d'), '<p>a <code>**b** &lt;c&gt;</code> d</p>')
  assert.equal(renderMarkdown('**b** and __c__'), '<p><strong>b</strong> and <strong>c</strong></p>')
  assert.equal(renderMarkdown('*e* and _f_'), '<p><em>e</em> and <em>f</em></p>')
  assert.equal(renderMarkdown('snake_case_word'), '<p>snake_case_word</p>')
})

test('links: http, repo path, anchor', () => {
  assert.equal(
    renderMarkdown('[site](https://example.com/a?b=1&c=2)'),
    '<p><a href="https://example.com/a?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">site</a></p>',
  )
  assert.equal(renderMarkdown('[doc](docs/a.md)'), '<p><a href="#" data-path="docs/a.md">doc</a></p>')
  assert.equal(renderMarkdown('[sec](#part)'), '<p>sec</p>')
  assert.equal(renderMarkdown('![pic](docs/p.png)'), '<p><a href="#" data-path="docs/p.png">pic</a></p>')
})

test('a backtick line with a backtick in its info string is not a fence', () => {
  assert.equal(renderMarkdown('```x``` inline\nnext'), '<p><code>x</code> inline\nnext</p>')
  assert.equal(renderMarkdown('~~~x`\n<a>\n~~~'), '<pre><code>&lt;a&gt;</code></pre>')
})

test('a link label may be inline code', () => {
  assert.equal(renderMarkdown('[`docs/x.md`](docs/x.md)'), '<p><a href="#" data-path="docs/x.md"><code>docs/x.md</code></a></p>')
  assert.equal(renderMarkdown('[`<b>`](https://a.b/) `[c](d)`'), '<p><a href="https://a.b/" target="_blank" rel="noopener noreferrer"><code>&lt;b&gt;</code></a> <code>[c](d)</code></p>')
})

test('blockquote and hr', () => {
  assert.equal(renderMarkdown('> # q\n> text'), '<blockquote><h1>q</h1>\n<p>text</p></blockquote>')
  assert.equal(renderMarkdown('a\n\n---\n\n***\n___'), '<p>a</p>\n<hr>\n<hr>\n<hr>')
})

test('renderFile: .md renders, anything else is escaped code', () => {
  assert.equal(renderFile('x.rs', '<a>'), '<pre><code>&lt;a&gt;</code></pre>')
  assert.equal(renderFile('docs/X.MD', '# h'), '<h1>h</h1>')
})

const HOSTILE = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '<!-- c -->',
  '[x](javascript:alert(1))',
  '[x](JaVaScRiPt:alert(1))',
  '[x]( javascript:alert(1))',
  '[x](data:text/html,<b>)',
  '[x](https://a.b/"onmouseover="y)',
  '[x](docs/a.md"onclick="y)',
  '![a](https://evil.example/x.png)',
  '`<b>`',
  '| <i> | x |\n|---|---|\n| <u> | y |',
  '# <h1>x',
  '```\n</code></pre><script>x</script>\n```',
  '**<em>**',
  '&lt;',
  '- <script>x</script>\n  1. [a](vbscript:x)',
  '> <iframe src=x>',
  '[**x**](https://a.b/)',
  `[x](file:///etc/passwd) [y](  DATA:text/html,x)`,
]

const TAG = /^<\/?(h[1-6]|p|ul|ol|li|table|thead|tbody|tr|th|td|pre|code|a|strong|em|blockquote|hr)(\s+(href|data-path|target|rel)="[^"<>]*")*\s*\/?>$/

for (const src of HOSTILE) {
  test('hostile input stays inert: ' + JSON.stringify(src), () => {
    const html = renderMarkdown(src)
    for (const tag of html.match(/<[^>]*>/g) ?? []) assert.match(tag, TAG, 'tag ' + tag)
    assert.doesNotMatch(html, /<img/i)
    assert.doesNotMatch(html, /<script/i)
    assert.doesNotMatch(html, /<[^>]*\s(onerror|onclick|onmouseover)\s*=/i)
    for (const [, href] of html.matchAll(/\shref="([^"]*)"/g)) {
      assert.ok(href === '#' || href.startsWith('http://') || href.startsWith('https://'), 'href ' + href)
      assert.doesNotMatch(href, /javascript:|data:/i)
    }
  })
}

test('an escaped entity in the source is escaped again', () => {
  assert.equal(renderMarkdown('&lt;'), '<p>&amp;lt;</p>')
})

test('unclosed backtick runs render in linear time', () => {
  let src = ''
  for (let n = 1; src.length < 200000; n++) src += '`'.repeat(n) + ' x '
  const t0 = performance.now()
  const html = renderMarkdown(src)
  assert.ok(performance.now() - t0 < 500, 'took ' + (performance.now() - t0) + ' ms')
  assert.ok(html.startsWith('<p>'))
})

test('source NUL bytes cannot forge a code placeholder', () => {
  assert.equal(renderMarkdown('a\x00b `c`'), '<p>a\u{FFFD}b <code>c</code></p>')
})

test('deep nesting and long input do not throw', () => {
  assert.equal(typeof renderMarkdown('>'.repeat(20000) + ' x'), 'string')
  assert.equal(typeof renderMarkdown('- a\n'.repeat(2000) + ' '.repeat(4000) + '- b'), 'string')
  assert.equal(typeof renderMarkdown('**a '.repeat(20000)), 'string')
})
