import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CsvWizard } from "@/components/admin/csv-wizard";

const mocks = vi.hoisted(() => ({
  enabled: true,
  importProductsCsv: vi.fn(),
}));

vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  NotConnected: ({ feature }: { feature: string }) => <p>Disabled: {feature}</p>,
}));
vi.mock("@/config/features", () => ({ isEnabled: () => mocks.enabled }));
vi.mock("@/lib/api/admin", () => ({ importProductsCsv: mocks.importProductsCsv }));

beforeEach(() => {
  mocks.enabled = true;
  mocks.importProductsCsv.mockReset();
  mocks.importProductsCsv.mockResolvedValue({ rows: 2, created: 2, updated: 0, errors: [], dryRun: true });
});

function chooseFile(file: File) {
  fireEvent.change(screen.getByLabelText("CSV file"), { target: { files: [file] } });
}

describe("CsvWizard", () => {
  it("rejects non-CSV files and enables real import only after a clean validation", async () => {
    const { rerender } = render(<CsvWizard />);
    const check = screen.getByRole("button", { name: "Check file" });
    const importButton = screen.getByRole("button", { name: "Import valid rows" });
    expect(check).toBeDisabled();
    expect(importButton).toBeDisabled();

    chooseFile(new File(["name"], "diamonds.xlsx"));
    fireEvent.click(check);
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a .csv file.");
    expect(mocks.importProductsCsv).not.toHaveBeenCalled();

    chooseFile(new File(["sku,name"], "diamonds.CSV", { type: "text/csv" }));
    fireEvent.click(screen.getByRole("button", { name: "Check file" }));
    await waitFor(() => expect(mocks.importProductsCsv).toHaveBeenCalledWith(expect.any(File), true));
    expect(screen.getByText("Validation complete: 2 rows, 2 created, 0 updated.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import valid rows" })).toBeEnabled();

    mocks.importProductsCsv.mockResolvedValueOnce({
      rows: 2,
      created: 1,
      updated: 1,
      errors: [{ row: 3, field: "carat", message: "Must be positive" }],
      dryRun: false,
    });
    fireEvent.click(screen.getByRole("button", { name: "Import valid rows" }));
    expect(await screen.findByText("Import complete: 2 rows, 1 created, 1 updated.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Row 3, carat: Must be positive");

    mocks.enabled = false;
    rerender(<CsvWizard />);
    expect(screen.getByText("Disabled: adminCatalog")).toBeInTheDocument();
    expect(screen.getByLabelText("CSV file")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Check file" })).toBeDisabled();
  });

  it("displays API errors and supports a dry run with row errors", async () => {
    mocks.importProductsCsv
      .mockResolvedValueOnce({ rows: 1, created: 0, updated: 0, errors: [{ row: 2, field: "sku", message: "Missing SKU" }], dryRun: true })
      .mockRejectedValueOnce(new Error("Import service offline"))
      .mockRejectedValueOnce("unknown");
    render(<CsvWizard />);
    chooseFile(new File(["data"], "inventory.csv"));
    fireEvent.click(screen.getByRole("button", { name: "Check file" }));
    expect(await screen.findByText("Row 2, sku: Missing SKU")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Import valid rows" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Check file" }));
    expect(await screen.findByText("Import service offline")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check file" }));
    expect(await screen.findByText("CSV import failed.")).toBeInTheDocument();
  });
});
