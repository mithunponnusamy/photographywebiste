import { Card, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { CreateUserForm } from "@/features/users/create-user-form";
import { UserRow } from "@/features/users/user-row";

export const metadata = { title: "Users" };

const roles = [
  ["Super admin", "Everything, including adding and removing other admins."],
  ["Admin", "Upload, edit, publish and delete photos; manage categories."],
  ["Editor", "Upload photos and edit their own. Can't publish or manage categories."],
];

export default async function UsersPage() {
  const me = await requireUser("user:manage");
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, role: true, active: true } });

  return (
    <div className="space-y-6">
      <PageHeader title="Users" description="Add people who can help manage the gallery. There's no public sign-up — only you can create accounts." />

      <Card>
        <h2 className="mb-3 text-lg font-bold">Add a person</h2>
        <CreateUserForm />
        <dl className="mt-4 grid gap-2 border-t border-neutral-100 pt-4 text-sm sm:grid-cols-3">
          {roles.map(([name, desc]) => (
            <div key={name}><dt className="font-semibold">{name}</dt><dd className="text-neutral-600">{desc}</dd></div>
          ))}
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold">Team ({users.length})</h2>
        <ul className="divide-y divide-neutral-100">
          {users.map((u) => <UserRow key={u.id} user={u} self={u.id === me.id} />)}
        </ul>
      </Card>
    </div>
  );
}
