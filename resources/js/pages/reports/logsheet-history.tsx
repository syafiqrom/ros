import { Head } from '@inertiajs/react';
import * as React from 'react';
import { DataTable } from '@/components/ui/data-table';
import { deliveryPerformance, logsheetHistory } from '@/routes/reports';
import { columns, type Logsheet } from './columns-logsheet-history';

LogsheetHistory.layout = {
    breadcrumbs: [
        { title: 'Reports', href: deliveryPerformance() },
        { title: 'Logsheet history', href: logsheetHistory() },
    ],
};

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
                filters=<></>
            />
        </>
    );
}
