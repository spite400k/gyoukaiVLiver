import Link from "next/link";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { loadCatalog } from "@/lib/catalog-loader";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { industries, vlivers } = await loadCatalog();

  return (
    <main>
      <header className="hero">
        <div className="hero-inner">
          <h1 className="brand">業界Vライバー</h1>
          <p className="hero-lead">
            業界を自認するVライバーを応援するためのカタログです。自認を先に見せ、公認は別枠で残せます。
          </p>
          <div className="hero-actions">
            <a className="button" href="#industry-map">
              業界マップを見る
            </a>
            <a className="button button-ghost" href="#search">
              検索する
            </a>
            <a className="button button-ghost" href="#official-catalog">
              公認を見る
            </a>
            <Link className="button button-ghost" href="/submit">
              掲載を提案する
            </Link>
          </div>
        </div>
      </header>

      <div className="page-shell">
        <CatalogExplorer industries={industries} vlivers={vlivers} />

        <footer className="site-footer">
          データは JSON シードと承認済み投稿で管理しています。掲載情報は公開情報の範囲にとどめ、不確かな内容は含めていません。
          地理マップは後日拡張予定です。
        </footer>
      </div>
    </main>
  );
}
