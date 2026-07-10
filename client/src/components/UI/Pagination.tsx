type Props = {
    page: number;
    totalPages: number;
    onPageChange: (p: number) => void;
    disabled?: boolean;
};

export function Pagination({ page, totalPages, onPageChange, disabled }: Props) {
    if (totalPages <= 1) return null;

    return (
        <nav>
            <button disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}>
                Prev
            </button>
            <span>{page}/{totalPages}</span>
            <button disabled={disabled || page >= totalPages} onClick={() => onPageChange(page + 1)}>
                Next
            </button>
        </nav>
    )
}