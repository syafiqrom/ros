import { Head } from '@inertiajs/react';
import { isSameDay, parseISO } from 'date-fns';
import * as React from 'react';
import { DatePicker } from '@/components/date-picker';
import { DataTable } from '@/components/ui/data-table';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { deliveryPerformance, logsheetHistory } from '@/routes/reports';
import { columns, type Logsheet } from './columns-logsheet-history';

LogsheetHistory.layout = {
    breadcrumbs: [
        { title: 'Reports', href: deliveryPerformance() },
        { title: 'Logsheet history', href: logsheetHistory() },
    ],
};

type Option = { label: string; value: string | null };

export default function LogsheetHistory({
    logsheets,
}: {
    logsheets: Logsheet[];
}) {
    return (
        <>
            <Head title="Logsheet history" />

            <DataTable
                columns={columns}
                data={logsheets}
                searchColumn="code"
                searchPlaceholder="Search logsheet..."
                filters=
                <>

                </>
            />
        </>
    );
}
