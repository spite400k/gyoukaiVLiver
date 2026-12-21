import Link from "next/link";
import { AdminPanel } from "@/components/AdminPanel";
import { isAdminAuthenticated } from "@/lib/auth/session";
import { getIndustries } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "管理 | 業界Vライバー",
  description: "投稿の審査・承認・編集",
};

export default async function AdminPage() {
  const industries = getIndustries();
  const initiallyAuthenticated = await isAdminAuthenticated();

  return (
    <main className="page-shell">
      <header className="page-header">
        <p className="page-kicker">
          <Link href="/">業界Vライバー</Link>
        </p>
        <h1 className="page-title">管理画面</h1>
        <p className="page-lead">
          投稿の一覧・編集・承認 / 却下を行います。公認・自認の区分も確認し、承認済みデータはカタログ一覧に反映されます。
        </p>
      </header>
      <AdminPanel
        industries={industries}
        initiallyAuthenticated={initiallyAuthenticated}
      />
      <footer className="site-footer">
        <Link href="/">一覧に戻る</Link>
      </footer>
    </main>
  );
}
