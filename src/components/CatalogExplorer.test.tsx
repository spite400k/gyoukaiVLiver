import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { getIndustries, getVLivers } from "@/lib/catalog";
import { CatalogExplorer } from "./CatalogExplorer";

describe("CatalogExplorer", () => {
  it("shows brand catalog and filters by industry map", async () => {
    const user = userEvent.setup();
    render(
      <CatalogExplorer industries={getIndustries()} vlivers={getVLivers()} />,
    );

    expect(screen.getByText("自認の業界マップ")).toBeInTheDocument();
    expect(screen.getByText("公認の業界マップ")).toBeInTheDocument();
    expect(screen.getByText("自認の一覧")).toBeInTheDocument();
    expect(screen.getByText("公認の一覧")).toBeInTheDocument();
    expect(screen.getAllByText("宇推くりあ").length).toBeGreaterThan(0);
    expect(screen.getAllByText("自認").length).toBeGreaterThan(0);
    expect(screen.getAllByText("公認").length).toBeGreaterThan(0);

    const industryMap = screen.getByRole("group", { name: "自認の業界マップ" });
    await user.click(
      within(industryMap).getByRole("button", { name: /宇宙・科学/ }),
    );

    expect(screen.getAllByText(/\d+ 件表示/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("宇推くりあ").length).toBeGreaterThan(0);
    expect(screen.queryByText("みやこボイス")).not.toBeInTheDocument();
  });

  it("keeps official people in a separate list from self-identified people", async () => {
    const user = userEvent.setup();
    render(
      <CatalogExplorer industries={getIndustries()} vlivers={getVLivers()} />,
    );

    const officialSection = document.getElementById("official-catalog");
    const selfSection = document.getElementById("catalog");
    expect(officialSection).toBeTruthy();
    expect(selfSection).toBeTruthy();
    if (!officialSection || !selfSection) return;

    expect(within(selfSection).getByText("宇推くりあ")).toBeInTheDocument();
    expect(within(selfSection).queryByText("茨ひより")).not.toBeInTheDocument();
    expect(within(officialSection).getByText("茨ひより")).toBeInTheDocument();
    expect(
      within(officialSection).queryByText("宇推くりあ"),
    ).not.toBeInTheDocument();

    const officialMap = screen.getByRole("group", { name: "公認の業界マップ" });
    await user.click(
      within(officialMap).getByRole("button", { name: /地方自治体/ }),
    );
    expect(within(officialSection).getByText("茨ひより")).toBeInTheDocument();
    expect(within(selfSection).getByText("宇推くりあ")).toBeInTheDocument();
  });

  it("shows both labels for people who are official and self-identified", async () => {
    const user = userEvent.setup();
    render(
      <CatalogExplorer industries={getIndustries()} vlivers={getVLivers()} />,
    );

    await user.type(screen.getByLabelText("キーワード"), "蒼藍アオ");

    const selfSection = document.getElementById("catalog");
    const officialSection = document.getElementById("official-catalog");
    expect(selfSection).toBeTruthy();
    expect(officialSection).toBeTruthy();
    if (!selfSection || !officialSection) return;

    expect(within(selfSection).getAllByText("蒼藍アオ").length).toBeGreaterThan(
      0,
    );
    expect(
      within(officialSection).getAllByText("蒼藍アオ").length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("自認").length).toBeGreaterThan(0);
    expect(screen.getAllByText("公認").length).toBeGreaterThan(0);
  });

  it("does not list game streamers under the game industry", async () => {
    const user = userEvent.setup();
    render(
      <CatalogExplorer industries={getIndustries()} vlivers={getVLivers()} />,
    );

    const unlabeled = document.getElementById("unlabeled-catalog");
    const selfSection = document.getElementById("catalog");
    const officialSection = document.getElementById("official-catalog");
    expect(unlabeled).toBeTruthy();
    expect(selfSection).toBeTruthy();
    expect(officialSection).toBeTruthy();
    if (!unlabeled || !selfSection || !officialSection) return;
    expect(within(unlabeled).getByText("花芽すみれ")).toBeInTheDocument();

    const selfMap = screen.getByRole("group", { name: "自認の業界マップ" });
    await user.click(within(selfMap).getByRole("button", { name: /ゲーム/ }));
    expect(
      within(selfSection).queryByText("花芽すみれ"),
    ).not.toBeInTheDocument();
    expect(
      within(officialSection).queryByText("花芽すみれ"),
    ).not.toBeInTheDocument();
  });

  it("searches by keyword and shows detail link", async () => {
    const user = userEvent.setup();
    render(
      <CatalogExplorer industries={getIndustries()} vlivers={getVLivers()} />,
    );

    await user.type(screen.getByLabelText("キーワード"), "clearusui");

    expect(screen.getAllByText("宇推くりあ").length).toBeGreaterThan(0);
    const detailLink = screen.getAllByRole("link", {
      name: /Xで見る \(@clearusui\)/,
    })[0];
    expect(detailLink).toHaveAttribute("href", "https://x.com/clearusui");
  });
});
