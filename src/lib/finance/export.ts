import type { Category, Transaction } from "./types";

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function toCsv(txs: Transaction[], categories: Category[]): string {
  const name = (id: string) => categories.find((c) => c.id === id)?.nameAr ?? id;
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = txs.map((t) =>
    [t.date, esc(t.title), t.amount, esc(name(t.categoryId)), t.paymentMethod, t.reference ?? "", esc(t.notes ?? "")].join(","),
  );
  return "\uFEFFdate,title,amount_sdg,category,payment_method,reference,notes\n" + rows.join("\n");
}

export function exportCsv(txs: Transaction[], categories: Category[]) {
  download(`mansarifati-${Date.now()}.csv`, toCsv(txs, categories), "text/csv;charset=utf-8");
}

export function exportJson(data: unknown) {
  download(`mansarifati-${Date.now()}.json`, JSON.stringify(data, null, 2), "application/json");
}
