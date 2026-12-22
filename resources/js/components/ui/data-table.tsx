"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { cn } from 'cn';
import { Link } from "@inertiajs/react"
import { Plus } from "lucide-react"
import {
    useTable,
    type ColumnDef,
    type ColumnFiltersState,
    type ColumnVisibilityState,
    type PaginationState,
    type RowData,
    type SortingState,
} from "@tanstack/react-table"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination"
import {
    Field,
    FieldLabel,
} from "@/components/ui/field"
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectGroup,
    SelectItem
} from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"

import { features, type DataTableFeatures } from "./data-table-features"

function getPageItems(current: number, total: number) {
    const pages: (number | "ellipsis")[] = []
    for (let i = 0; i < total; i++) {
        if (i === 0 || i === total - 1 || Math.abs(i - current) <= 1) {
            pages.push(i)
        } else if (pages[pages.length - 1] !== "ellipsis") {
            pages.push("ellipsis")
        }
    }
    return pages
}

interface DataTableProps<TData extends RowData> {
    columns: ColumnDef<DataTableFeatures, TData>[]
    data: TData[]
    searchColumn?: string
    searchPlaceholder?: string
    createHref?: React.ComponentProps<typeof Link>["href"]
    createLabel?: string
    toolbar?: React.ReactNode
    filters?: React.ReactNode
    aside?: React.ReactNode
    onRowClick?: (row: TData) => void
}

interface RowsPerPageProps {
    value: number
    onChange: (pageSize: number) => void
    options?: number[]
}

function RowsPerPage({ value, onChange, options = [10, 25, 50, 100] }: RowsPerPageProps) {
    return (
        <Field orientation="horizontal" className="w-fit">
            <FieldLabel htmlFor="select-rows-per-page">Rows per page</FieldLabel>
            <Select
                value={String(value)}
                onValueChange={(v) => v && onChange(Number(v))}
            >
                <SelectTrigger className="w-20" id="select-rows-per-page">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                    <SelectGroup>
                        {options.map((size) => (
                            <SelectItem key={size} value={String(size)}>
                                {size}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>
        </Field>
    )
}

export function DataTable<TData extends RowData>({
    columns,
    data,
    searchColumn,
    searchPlaceholder,
    createHref,
    createLabel,
    toolbar,
    filters,
    aside,
    onRowClick,
}: DataTableProps<TData>) {
    const [sorting, setSorting] = React.useState<SortingState>([])
    const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
    const [columnVisibility, setColumnVisibility] =
        React.useState<ColumnVisibilityState>({})
    const [rowSelection, setRowSelection] = React.useState({})
    const [pagination, setPagination] = React.useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    })

    // When printing, show every row instead of one page
    const [printing, setPrinting] = React.useState(false)

    React.useEffect(() => {
        const showAll = () => flushSync(() => setPrinting(true))
        const showPages = () => setPrinting(false)

        window.addEventListener("beforeprint", showAll)
        window.addEventListener("afterprint", showPages)

        return () => {
            window.removeEventListener("beforeprint", showAll)
            window.removeEventListener("afterprint", showPages)
        }
    }, [])

    const table = useTable({
        features,
        data,
        columns,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        onPaginationChange: setPagination,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
            pagination: printing
                ? { pageIndex: 0, pageSize: Math.max(data.length, 1) }
                : pagination,
        },
    })

    const pageCount = table.getPageCount()
    const selectedCount = table.getFilteredSelectedRowModel().rows.length
    const currentPage = pagination.pageIndex

    return (
        <div>
            <div className="flex items-center py-4 gap-2 print:hidden">
                {searchColumn && (
                    <Input
                        placeholder={searchPlaceholder ? searchPlaceholder : "Search..."}
                        value={(table.getColumn(searchColumn)?.getFilterValue() as string) ?? ""}
                        onChange={(e) => table.getColumn(searchColumn)?.setFilterValue(e.target.value)}
                        className="w-48"
                    />
                )}

                {filters}

                {/* <ColumnDropdown table={table} /> */}

                <div className="ml-auto flex items-center gap-2">
                    {toolbar}
                    {createHref && createLabel && (
                        <Button
                            className="ml-auto"
                            render={<Link href={createHref} />}
                        >
                            <Plus className="size-4" />
                            {createLabel}
                        </Button>
                    )}
                </div>
            </div>
            <div className="flex flex-col gap-4 lg:flex-row">
                <div className="min-w-0 flex-1">

                    <div className="overflow-hidden rounded-md border">
                        <Table>
                            <TableHeader>
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <TableRow key={headerGroup.id}>
                                        {headerGroup.headers.map((header) => (
                                            <TableHead
                                                key={header.id}
                                                className={cn(header.column.id === 'actions' && 'print:hidden')}
                                            >
                                                {header.isPlaceholder ? null : (
                                                    <table.FlexRender header={header} />
                                                )}
                                            </TableHead>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableHeader>
                            <TableBody>
                                {table.getRowModel().rows?.length ? (
                                    table.getRowModel().rows.map((row) => (
                                        <TableRow
                                            key={row.id}
                                            data-state={row.getIsSelected() && "selected"}
                                            className={cn(onRowClick && "cursor-pointer")}
                                            onClick={(event) => {
                                                if ((event.target as HTMLElement).closest("a, button, input")) return
                                                onRowClick?.(row.original)
                                            }}
                                        >
                                            {row.getVisibleCells().map((cell) => (
                                                <TableCell
                                                    key={cell.id}
                                                    className={cn(cell.column.id === 'actions' && 'print:hidden')}
                                                >
                                                    <table.FlexRender cell={cell} />
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell
                                            colSpan={columns.length}
                                            className="h-24 text-center"
                                        >
                                            No results.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Pagination */}
                    <div className="flex items-center justify-between py-4 print:hidden">
                        <div className="text-sm text-muted-foreground">
                            {selectedCount > 0 && (
                                <>
                                    {selectedCount} of {table.getFilteredRowModel().rows.length} row(s) selected.
                                </>
                            )}
                        </div>

                        <div className="flex">
                            <RowsPerPage
                                value={pagination.pageSize}
                                onChange={(size) => table.setPageSize(size)}
                            />

                            {pageCount > 1 && (
                                <Pagination className="mx-0 w-auto">
                                    <PaginationContent>
                                        <PaginationItem>
                                            <PaginationPrevious
                                                href="#"
                                                aria-disabled={!table.getCanPreviousPage()}
                                                className={!table.getCanPreviousPage() ? "pointer-events-none opacity-50" : ""}
                                                onClick={(e) => {
                                                    e.preventDefault()
                                                    table.previousPage()
                                                }}
                                            />
                                        </PaginationItem>

                                        {getPageItems(currentPage, pageCount).map((item, i) => (
                                            <PaginationItem key={`${item}-${i}`}>
                                                {item === "ellipsis" ? (
                                                    <PaginationEllipsis />
                                                ) : (
                                                    <PaginationLink
                                                        href="#"
                                                        isActive={item === currentPage}
                                                        onClick={(e) => {
                                                            e.preventDefault()
                                                            table.setPageIndex(item)
                                                        }}
                                                    >
                                                        {item + 1}
                                                    </PaginationLink>
                                                )}
                                            </PaginationItem>
                                        ))}

                                        <PaginationItem>
                                            <PaginationNext
                                                href="#"
                                                aria-disabled={!table.getCanNextPage()}
                                                className={!table.getCanNextPage() ? "pointer-events-none opacity-50" : ""}
                                                onClick={(e) => {
                                                    e.preventDefault()
                                                    table.nextPage()
                                                }}
                                            />
                                        </PaginationItem>
                                    </PaginationContent>
                                </Pagination>
                            )}
                        </div>
                    </div>
                </div>
                {aside}
            </div>
        </div >
    )
}