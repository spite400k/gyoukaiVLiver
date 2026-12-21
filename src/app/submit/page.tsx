import Link from "next/link";
import { SubmitForm } from "@/components/SubmitForm";
import { getIndustries } from "@/lib/catalog";

export const metadata = {
  title: "投稿 | 業界Vライバー",
  description: "業界Vライバーの掲載情報を投稿するフォーム",
};

export default function SubmitPage() {
  const industries = getIndustries();

  return (
    <main className="page-shell">
      <header className="page-header">
        <p className="page-kicker">
          <Link href="/">業界Vライバー</Link>
        </p>
        <h1 className="page-title">掲載を提案する</h1>
        <p className="page-lead">
          公開情報をもとにカタログへの追加を提案できます。自認と公認の区分も記入し、投稿は審査後に反映されます。
        </p>
      </header>
      <SubmitForm industries={industries} />
      <footer className="site-footer">
        <Link href="/">一覧に戻る</Link>
      </footer>
    </main>
  );
}
