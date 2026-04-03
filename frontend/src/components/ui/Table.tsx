interface Column<T> {
  key: string
  header: string
  render?: (row: T) => React.ReactNode
  className?: string
}

interface TableProps<T extends { id: string }> {
  columns: Column<T>[]
  data: T[]
  onRowClick?: (row: T) => void
  emptyMessage?: string
}

export default function Table<T extends { id: string }>({
  columns, data, onRowClick, emptyMessage = 'No data'
}: TableProps<T>) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border border-white/5">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/5">
            {columns.map(col => (
              <th key={col.key} className={`px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider ${col.className ?? ''}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-muted text-sm">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr
                key={row.id}
                onClick={() => onRowClick?.(row)}
                className={`
                  border-b border-white/[0.04] last:border-0
                  transition-colors duration-100
                  ${i % 2 === 0 ? 'bg-transparent' : 'bg-white/[0.01]'}
                  ${onRowClick ? 'cursor-pointer hover:bg-white/[0.03]' : ''}
                `}
              >
                {columns.map(col => (
                  <td key={col.key} className={`px-4 py-3 text-[#E5E7EB] ${col.className ?? ''}`}>
                    {col.render ? col.render(row) : (row as Record<string, unknown>)[col.key] as React.ReactNode}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
