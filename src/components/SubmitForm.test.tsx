import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getIndustries } from "@/lib/catalog";
import { SubmitForm } from "./SubmitForm";

describe("SubmitForm", () => {
  it("lets the submitter choose 自認 and 公認 labels", () => {
    render(<SubmitForm industries={getIndustries()} />);

    expect(screen.getByLabelText("自認")).toBeInTheDocument();
    expect(screen.getByLabelText("公認")).toBeInTheDocument();
    expect(
      screen.getByText(/両方当てはまる場合は両方選んでください/),
    ).toBeInTheDocument();
  });
});
