import { Head } from '@inertiajs/react';
import { create, index as usersIndex } from '@/routes/users';
import { DataTable } from '@/components/ui/data-table';
import { columns, type UserRow } from './columns';
import * as React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { Link } from '@inertiajs/react';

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
                <div className="flex items-start justify-between gap-4">
                    <div className="grid">
                        <h1 className="text-2xl font-bold">Users</h1>
                        <p className="text-muted-foreground">
                            Manage user accounts and roles.
                        </p>
                    </div>

                    <Button render={<Link href={create()} />}>
                        <Plus className='size-4' />
                        Create User
                    </Button>
                </div>
                <DataTable
                    columns={columns}
                    data={filteredUsers}
                    searchColumn="email"
                    searchPlaceholder="Search emails..."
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
