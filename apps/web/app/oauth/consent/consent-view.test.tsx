import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ConsentView } from "./consent-view";

function renderConsent(requestedScopes: string[]) {
  return render(
    <ConsentView
      requestId="pending"
      csrf="test-csrf"
      clientName="Test client"
      redirectOrigin="https://client.example"
      requestedScopes={requestedScopes}
      projects={[{ slug: "shop", name: "Shop" }]}
    />,
  );
}

describe("ConsentView permissions", () => {
  it("lets the user add either or both permissions to a read-only request", () => {
    renderConsent(["read"]);

    const permissions = within(screen.getByRole("group", { name: "Permissions" }));
    expect(permissions.getAllByRole("listitem")).toHaveLength(3);
    expect(permissions.getByText("Required")).toBeTruthy();
    expect(permissions.getByText(/test sessions and their runs/)).toBeTruthy();
    const run = permissions.getByRole<HTMLInputElement>("checkbox", {
      name: "Run checks manually",
      description: /Extra access/,
    });
    const deploy = permissions.getByRole<HTMLInputElement>("checkbox", {
      name: "Record application releases",
      description: /Extra access/,
    });
    const form = run.form!;
    expect(new FormData(form).has("run")).toBe(false);
    expect(new FormData(form).has("deploy")).toBe(false);
    fireEvent.click(run);
    expect(new FormData(form).get("run")).toBe("yes");
    expect(new FormData(form).has("deploy")).toBe(false);
    fireEvent.click(deploy);
    expect(new FormData(form).get("run")).toBe("yes");
    expect(new FormData(form).get("deploy")).toBe("yes");
    fireEvent.click(run);
    expect(new FormData(form).has("run")).toBe(false);
    expect(new FormData(form).get("deploy")).toBe("yes");
  });

  it.each([
    ["run", "Run checks manually"],
    ["deploy", "Record application releases"],
  ])(
    "submits the optional %s permission only after an explicit selection",
    (scope, label) => {
      renderConsent(["read", scope]);

      const input = screen.getByRole<HTMLInputElement>("checkbox", {
        name: label,
        description: /Requested by app/,
      });
      const form = input.form!;
      expect(input.disabled).toBe(false);
      expect(input.checked).toBe(false);
      expect(new FormData(form).has(scope)).toBe(false);
      fireEvent.click(input);
      expect(new FormData(form).get(scope)).toBe("yes");
    },
  );
});
