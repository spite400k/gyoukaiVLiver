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

    expect(screen.getByText("業界マップ")).toBeInTheDocument();
    expect(screen.getAllByText("宇推くりあ").length).toBeGreaterThan(0);

    const industryMap = screen.getByRole("group", { name: "業界マップ" });
    await user.click(
      within(industryMap).getByRole("button", { name: /宇宙・科学/ }),
    );

    expect(screen.getByText(/\d+ 件表示/)).toBeInTheDocument();
    expect(screen.getAllByText("宇推くりあ").length).toBeGreaterThan(0);
    expect(screen.queryByText("みやこボイス")).not.toBeInTheDocument();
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
