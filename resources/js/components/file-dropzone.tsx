import { AlertCircle, FileSpreadsheet } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Props = {
    file: File | null;
    onChange: (file: File | null) => void;
    error?: string;
    processing?: boolean;
    className?: string;
};

function formatSize(bytes: number) {
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileDropzone({
    file,
    onChange,
    error,
    processing = false,
    className,
}: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);

    return (
        <>
            <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.txt"
                className="hidden"
                onChange={(e) => {
                    onChange(e.target.files?.[0] ?? null);
                    e.target.value = '';
                }}
            />
            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    if (!processing) setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    if (!processing)
                        onChange(e.dataTransfer.files?.[0] ?? null);
                }}
                className={cn(
                    'flex h-60 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/40 p-6 text-center',
                    dragging && 'border-primary bg-muted',
                    className,
                )}
            >
                <div className="flex size-12 items-center justify-center rounded-full bg-background">
                    <FileSpreadsheet className="size-6" />
                </div>

                {file ? (
                    <>
                        <div className="max-w-full truncate font-medium">
                            {file.name}
                        </div>
                        <div className="text-sm text-muted-foreground">
                            {processing
                                ? 'Reading file…'
                                : formatSize(file.size)}
                        </div>
                    </>
                ) : (
                    <>
                        <div className="font-medium">Upload DO Excel File</div>
                        <div className="text-sm text-muted-foreground">
                            .xlsx or .xls, up to 10 MB
                        </div>
                        <Button
                            variant="outline"
                            onClick={() => inputRef.current?.click()}
                        >
                            Browse files
                        </Button>
                    </>
                )}
            </div>

            {error && (
                <p className="flex items-center gap-2 text-sm text-destructive">
                    <AlertCircle className="size-4" />
                    {error}
                </p>
            )}
        </>
    );
}
