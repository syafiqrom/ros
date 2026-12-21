import { ClipboardList, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';

export default function LogsheetEmptyDemo() {
    return (
        <Empty>
            <EmptyHeader>
                <EmptyMedia variant="icon">
                    <ClipboardList />
                </EmptyMedia>
                <EmptyTitle>No Logsheets Yet</EmptyTitle>
                <EmptyDescription>
                    You haven&apos;t created any logsheet yet. <br />
                    Get started by creating your first logsheet.
                </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row justify-center gap-2">
                <Button>
                    <Plus /> Create Logsheet
                </Button>
            </EmptyContent>
        </Empty>
    );
}
