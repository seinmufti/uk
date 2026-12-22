import { notFound } from "next/navigation"
import { AccountsTable } from "@/components/accounts-table"
import { CategoriesEditor } from "@/components/categories-editor"
import { PageHeader } from "@/components/page-header"
import { getT } from "@/i18n/server"
import { getSession } from "@/lib/auth"
import { db, must } from "@/lib/db"

/** Admin: the expense categories, and (admins) everyone who can sign in. The demo can edit its categories. */
export default async function AdminPage() {
  const me = await getSession()
  if (!me || !(me.admin || me.userId === "demo")) notFound()
  const t = await getT()
  const users = me.admin ? must(await db().from("users").select("id, username, status, is_admin, created_at").order("created_at")) : []
  return (
    <div className="mx-auto grid max-w-3xl gap-4 p-4 md:p-6">
      <PageHeader title={t("admin.title")} />
      <CategoriesEditor />
      {me.admin && <AccountsTable users={users} me={me.userId} />}
    </div>
  )
}
