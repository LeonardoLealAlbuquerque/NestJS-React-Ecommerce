type Props = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
};

type PageItem = number | 'ellipsis-start' | 'ellipsis-end';

function getPageItems(page: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const visiblePages = new Set([1, totalPages]);
  for (
    let pageNumber = Math.max(1, page - 1);
    pageNumber <= Math.min(totalPages, page + 1);
    pageNumber += 1
  ) {
    visiblePages.add(pageNumber);
  }

  const sortedPages = [...visiblePages].sort((a, b) => a - b);
  const items: PageItem[] = [];

  sortedPages.forEach((pageNumber, index) => {
    const previousPage = sortedPages[index - 1];
    if (previousPage !== undefined) {
      const gap = pageNumber - previousPage;
      if (gap === 2) {
        items.push(previousPage + 1);
      } else if (gap > 2) {
        items.push(
          previousPage === 1 ? 'ellipsis-start' : 'ellipsis-end',
        );
      }
    }
    items.push(pageNumber);
  });

  return items;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  disabled = false,
}: Props) {
  if (totalPages <= 1) return null;

  return (
    <nav className="catalog-pagination" aria-label="Paginação do catálogo">
      <p className="pagination-summary" aria-live="polite">
        Página <strong>{page}</strong> de <strong>{totalPages}</strong>
      </p>

      <div className="pagination-controls">
        <button
          className="pagination-direction"
          type="button"
          aria-label="Ir para a página anterior"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m10 3-5 5 5 5" />
          </svg>
          <span className="pagination-direction-label">Anterior</span>
        </button>

        {getPageItems(page, totalPages).map((item) =>
          typeof item === 'number' ? (
            <button
              className={`pagination-page${item === page ? ' is-active' : ''}`}
              key={item}
              type="button"
              aria-label={`Ir para a página ${item}`}
              aria-current={item === page ? 'page' : undefined}
              disabled={disabled}
              onClick={() => onPageChange(item)}
            >
              {item}
            </button>
          ) : (
            <span className="pagination-ellipsis" key={item} aria-hidden="true">
              …
            </span>
          ),
        )}

        <button
          className="pagination-direction"
          type="button"
          aria-label="Ir para a próxima página"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <span className="pagination-direction-label">Próxima</span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m6 3 5 5-5 5" />
          </svg>
        </button>
      </div>
    </nav>
  );
}
