import { Head } from '@inertiajs/react';
import { create, index as usersIndex } from '@/routes/users';
import { DataTable } from '@/components/ui/data-table';
import { columns, type UserRow } from './columns';
import * as React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function UsersPage({ users }: { users: UserRow[] }) {
    const [status, setStatus] = React.useState('all');

    const filteredUsers = React.useMemo(() => {
        if (status === 'all') return users;
        return users.filter((v) => v.status === status); // adjust to your field name
    }, [users, status]);

    return (
        <>
            <Head title="Users" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <DataTable
                    columns={columns}
                    data={filteredUsers}
                    filterColumn="email"
                    filterPlaceholder="Search emails..."
                    createHref={create()}
                    createLabel="Add User"
                    filters={
                        <Tabs value={status} onValueChange={setStatus}>
                            <TabsList>
                                <TabsTrigger value="all">All</TabsTrigger>
                                <TabsTrigger value="active">Active</TabsTrigger>
                                <TabsTrigger value="inactive">
                                    Inactive
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    }
                />
            </div>
        </>
    );
}

UsersPage.layout = {
    breadcrumbs: [{ title: 'Users', href: usersIndex() }],
};
