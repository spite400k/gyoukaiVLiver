import { CatalogExplorer } from "@/components/CatalogExplorer";
import { getIndustries, getVLivers } from "@/lib/catalog";

export default function HomePage() {
  const industries = getIndustries();
  const vlivers = getVLivers();

  return (
    <main className="page-shell">
      <header className="hero">
        <h1 className="brand">業界Vライバー</h1>
        <p className="hero-lead">
          宇宙・アイドル・ゲーム・企業公式など、業界を軸にVライバーをマップ化して探せます。
        </p>
        <div className="hero-actions">
          <a className="button" href="#industry-map">
            業界マップを見る
          </a>
          <a className="button button-ghost" href="#catalog">
            検索する
          </a>
        </div>
      </header>

      <CatalogExplorer industries={industries} vlivers={vlivers} />

      <footer className="site-footer">
        データは JSON シードで管理しています。掲載情報は公開情報の範囲にとどめ、不確かな内容は含めていません。
        地理マップは後日拡張予定です。
      </footer>
    </main>
  );
}
