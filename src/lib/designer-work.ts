export { mapOrderItemToWorkItem as orderItemToWorkItem } from "@/lib/designer-work-map";

export function generateWorkNumber(year: number, sequence: number): string {
  return `DW-${year}-${String(sequence).padStart(4, "0")}`;
}
