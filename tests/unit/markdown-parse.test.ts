import { describe, expect, it } from 'vitest'
import { renderMarkdownHtml } from '../../app/composables/markdown/parse'

describe('renderMarkdownHtml', () => {
  const work = String.raw`W_{\text{net}} = \Delta K = K_f - K_i`
  it.each([
    `$$${work}$$`, `$$\n${work}\n$$`, `\\[\n${work}\n\\]`,
    `\\(${work}\\)`, `\\[${work}\\]`, `$${work}$`,
    `$$\n$${work}$\n$$`, `$$${work}$`,
  ])('preserves a single work-energy equation in %s', (formula) => {
    const html = renderMarkdownHtml(`Theorem\n\n${formula}\n\nIn simpler terms`, { repairMath: true })
    expect(html.match(/class="katex"/g)).toHaveLength(1)
    expect(html).not.toContain('katex-error')
    expect(html).toContain('In simpler terms')
    expect(html).toContain('K_f - K_i')
    expect(html).not.toContain('$')
  })

  it('retains text following a display formula', () => {
    const html = renderMarkdownHtml(`$$${work}$$ where K is kinetic energy.`, { repairMath: true })
    expect(html).toContain('where K is kinetic energy.')
    expect(html).not.toContain('katex-error')
  })

  it('renders inline markdown formatting instead of literal markers', () => {
    const html = renderMarkdownHtml('This is **bold**, _italic_, and `code`.')

    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('<em>italic</em>')
    expect(html).toContain('<code>code</code>')
    expect(html).not.toContain('**bold**')
  })

  it('renders markdown tables with a scroll wrapper', () => {
    const html = renderMarkdownHtml([
      '| Topic | Status |',
      '| --- | --- |',
      '| Tables | Render correctly |'
    ].join('\n'))

    expect(html).toContain('<div class="markdown-table-wrap"><table>')
    expect(html).toContain('<thead>')
    expect(html).toContain('<tbody>')
    expect(html).toContain('<th>Topic</th>')
    expect(html).toContain('<td>Render correctly</td>')
  })

  it('escapes raw HTML instead of rendering executable elements', () => {
    const html = renderMarkdownHtml('<script>alert("xss")</script>')

    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
  })

  it('does not render unsafe javascript links', () => {
    const html = renderMarkdownHtml('[bad](javascript:alert(1))')

    expect(html).not.toContain('href="javascript:')
    expect(html).not.toContain("href='javascript:")
  })

  it.each([
    '[mixed case](JaVaScRiPt:alert(1))',
    '[encoded](javascript&#58;alert(1))',
    '[data](data:text/html,<script>alert(1)</script>)',
    '[file](file:///etc/passwd)',
    '[protocol relative](//attacker.example/x)',
  ])('does not render hostile or capability-bearing links: %s', (source) => {
    const html = renderMarkdownHtml(source)
    expect(html).not.toContain('<a ')
    expect(html).not.toMatch(/href=/i)
  })

  it('never renders Markdown images or remote tracking pixels', () => {
    const html = renderMarkdownHtml('![tracking pixel](https://attacker.example/pixel.png)')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('attacker.example')
  })

  it.each([
    String.raw`$\href{javascript:alert(1)}{click}$`,
    String.raw`$\url{javascript:alert(1)}$`,
    String.raw`$\includegraphics{https://attacker.example/pixel.png}$`,
    String.raw`$\htmlClass{evil}{payload}$`,
  ])('keeps untrusted KaTeX commands from creating active content: %s', (source) => {
    const html = renderMarkdownHtml(source)
    expect(html).not.toMatch(/href=["']javascript:/i)
    expect(html).not.toContain('<img')
    expect(html).not.toContain('class="evil"')
  })

  it('adds safe attributes to explicit links', () => {
    const html = renderMarkdownHtml('[docs](https://example.com)')

    expect(html).toContain('href="https://example.com"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('renders inline and block LaTeX with KaTeX', () => {
    const html = renderMarkdownHtml(['Inline $E=mc^2$.', '', '$$', '\\frac{a}{b}', '$$'].join('\n'))

    expect(html).toContain('katex')
    expect(html).toContain('math-block')
    expect(html).not.toContain('$E=mc^2$')
  })

  it('renders the complete L Hopital formula seen in streamed Chat output', () => {
    const html = renderMarkdownHtml(
      "$\\lim_{x\\to c}\\frac{f(x)}{g(x)}$ = $\\lim_{x\\to c}\\frac{f'(x)}{g'(x)}$.",
      { repairMath: true }
    )

    expect(html.match(/class="katex"/g)?.length).toBe(2)
    expect(html).not.toContain('katex-error')
    expect(html).not.toContain('$\\lim')
  })

  it('repairs escaped math delimiters and doubled model command slashes', () => {
    const html = renderMarkdownHtml(
      String.raw`\$\\lim_{x\\to c}\\frac{f(x)}{g(x)}\$`,
      { repairMath: true }
    )

    expect(html).toContain('katex')
    expect(html).not.toContain('katex-error')
    expect(html).not.toContain('$')
  })

  it('renders generated math fences and LaTeX environments with KaTeX', () => {
    const html = renderMarkdownHtml([
      '```latex',
      '\\frac{a}{b}',
      '```',
      '',
      '\\begin{aligned}',
      'a &= b + c',
      '\\end{aligned}'
    ].join('\n'))

    expect(html).toContain('katex')
    expect(html.match(/math-block/g)?.length).toBe(2)
    expect(html).not.toContain('<code class="language-latex">')
  })

  it('renders display math delimiters even when generated inline with text', () => {
    const html = renderMarkdownHtml([
      'Use \\[a^2 + b^2 = c^2\\] for right triangles.',
      '',
      'Also parse $$\\Delta G = -RT\\ln K$$ in a paragraph.'
    ].join('\n'))

    expect(html).toContain('katex')
    expect(html.match(/math-display-inline/g)?.length).toBe(2)
    expect(html).not.toContain('\\[a^2 + b^2 = c^2\\]')
    expect(html).not.toContain('$$\\Delta G = -RT\\ln K$$')
  })

  it('repairs generated study-card LaTeX with a missing opening delimiter', () => {
    const html = renderMarkdownHtml(
      '\\displaystyle\\lim_{h\\to0}\\frac{f(x_0+h)-f(x_0)}{h}=\\pm\\infty$',
      { repairMath: true }
    )

    expect(html).toContain('katex')
    expect(html).toMatch(/^<p><span class="katex"/)
  })

  it('renders standalone LaTeX commands in study-card content', () => {
    const html = renderMarkdownHtml('\\frac{a}{b}', { repairMath: true })

    expect(html).toContain('katex')
    expect(html).toMatch(/^<p><span class="katex"/)
  })

  it('removes a dangling model-generated math fragment from a term', () => {
    const html = renderMarkdownHtml('Vertical tangent definition $\\', {
      repairMath: true
    })

    expect(html).toContain('Vertical tangent definition')
    expect(html).not.toContain('$')
    expect(html).not.toContain('\\')
  })

  it('does not repair currency or LaTeX inside inline code', () => {
    const html = renderMarkdownHtml('It costs $5 and use `\\frac{a}{b}` literally.', {
      repairMath: true
    })

    expect(html).toContain('It costs $5')
    expect(html).toContain('<code>\\frac{a}{b}</code>')
  })

  it('renders undelimited LaTeX command spans inside later-card prose', () => {
    const html = renderMarkdownHtml(
      'A sum of the form \\sum_{k=1}^{n} f(c_k)\\Delta x_k approximating area under a curve.',
      { repairMath: true }
    )

    expect(html).toContain('katex')
    expect(html).toContain('approximating area under a curve')
    expect(html).not.toContain('katex-error')
  })

  it('renders multiple undelimited formula spans without swallowing connecting prose', () => {
    const html = renderMarkdownHtml(
      '\\sum_{i=1}^{n} c a_i = c\\sum_{i=1}^{n} a_i and \\sum_{i=1}^{n}(a_i\\pm b_i)=\\sum a_i\\pm\\sum b_i.',
      { repairMath: true }
    )

    expect(html.match(/class="katex"/g)?.length).toBe(2)
    expect(html).toContain(' and ')
    expect(html).not.toContain('katex-error')
  })

  it('repairs missing braces and unmatched scalable delimiters before rendering', () => {
    const html = renderMarkdownHtml(
      '$\\text{If } f(x)=\\left(\\frac{x}{2}\\text{ then the expression is defined$',
      { repairMath: true }
    )

    expect(html).toContain('katex')
    expect(html).not.toContain('katex-error')
  })

  it('renders long formulas beyond the previous macro-expansion allowance', () => {
    const expression = Array.from({ length: 2_000 }, (_, index) => `x_{${index}}`).join('+')
    const html = renderMarkdownHtml(`$${expression}$`, { repairMath: true })

    expect(html).toContain('katex')
    expect(html).not.toContain('katex-error')
  })
})
