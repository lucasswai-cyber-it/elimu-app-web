function cleanStars(str) {
  return String(str || '').replace(/\*/g, '')
}

function formatInline(text) {
  const normalized = String(text || '').replace(/\*\*\*/g, '**')
  const parts = normalized.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) {
      return <strong key={i} style={{ color: '#0f5132' }}>{cleanStars(p.slice(2, -2))}</strong>
    }
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2) {
      return <em key={i}>{cleanStars(p.slice(1, -1))}</em>
    }
    return cleanStars(p)
  })
}

export default function MarkdownBody({ content }) {
  if (!content) return null
  const lines = String(content).split(/\r?\n/)
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i].trim()

    if (!line) {
      blocks.push(<div key={`sp-${i}`} style={{ height: '0.6rem' }} />)
      i++
      continue
    }

    // Markdown Table (| col1 | col2 |)
    if (line.startsWith('|') && line.endsWith('|')) {
      const tableLines = []
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim())
        i++
      }
      const rows = tableLines
        .filter((r) => !/^\|[\s:-]+\|/.test(r))
        .map((r) => r.slice(1, -1).split('|').map((c) => c.trim()))

      if (rows.length > 0) {
        const [header, ...bodyRows] = rows
        blocks.push(
          <div key={`tbl-${i}`} style={{ overflowX: 'auto', margin: '1rem 0' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
              <thead>
                <tr style={{ background: '#ecfdf5', borderBottom: '2px solid #0f5132' }}>
                  {header.map((h, hIdx) => (
                    <th key={hIdx} style={{ padding: '0.6rem 0.75rem', textAlign: 'left', color: '#0f5132' }}>
                      {formatInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} style={{ padding: '0.55rem 0.75rem', verticalAlign: 'top' }}>
                        {formatInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
      continue
    }

    // Headings (#, ##, ###, ####)
    if (/^#{1,6}\s*/.test(line)) {
      const heading = cleanStars(line.replace(/^#{1,6}\s*/, ''))
      blocks.push(
        <h3
          key={`h-${i}`}
          style={{
            color: '#0f5132',
            marginTop: '1.25rem',
            marginBottom: '0.45rem',
            fontSize: '1.15rem',
            borderBottom: '1px solid #d1fae5',
            paddingBottom: '0.25rem'
          }}
        >
          {heading}
        </h3>
      )
      i++
      continue
    }

    // Bullet points (*, -, •)
    if (/^(\*|-|•)\s+/.test(line)) {
      const item = line.replace(/^(\*|-|•)\s+/, '')
      blocks.push(
        <div key={`li-${i}`} style={{ display: 'flex', gap: '0.55rem', marginBottom: '0.45rem', paddingLeft: '0.4rem' }}>
          <span style={{ color: '#0f5132', fontWeight: 800 }}>•</span>
          <span>{formatInline(item)}</span>
        </div>
      )
      i++
      continue
    }

    // Numbered list (1., 2., etc.)
    const numMatch = line.match(/^(\d+\.)\s+(.*)/)
    if (numMatch) {
      blocks.push(
        <div key={`num-${i}`} style={{ display: 'flex', gap: '0.55rem', marginBottom: '0.45rem', paddingLeft: '0.4rem' }}>
          <strong style={{ color: '#0f5132', minWidth: '1.4rem' }}>{numMatch[1]}</strong>
          <span>{formatInline(numMatch[2])}</span>
        </div>
      )
      i++
      continue
    }

    // Normal paragraph
    blocks.push(
      <p key={`p-${i}`} style={{ marginBottom: '0.6rem' }}>
        {formatInline(line)}
      </p>
    )
    i++
  }

  return <div style={{ lineHeight: 1.75, color: '#1f2937', fontSize: '1rem' }}>{blocks}</div>
}
