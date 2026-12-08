/** Client-safe mapper — no mongoose model imports. */

export interface OrderItemLike {
  quantity: number;
  productSnapshot: {
    name: string;
    productCode: string;
    thumbnailImage?: string;
    category?: string;
    selectedSize?: string;
    selectedColor?: string;
    metalComposition?: { variantName: string; weightInGrams: number }[];
    selectedMetalVariants?: {
      metalName: string;
      variantName: string;
      weightInGrams: number;
    }[];
    selectedGemstone?: {
      gemstoneName: string;
      variantName: string;
      weightInCarats: number;
      quantity: number;
    };
  };
}

export interface WorkItemMapped {
  productName: string;
  productCode: string;
  thumbnailImage: string;
  quantity: number;
  category: string;
  selectedSize: string;
  selectedColor: string;
  metals: Array<{ metalName: string; variantName: string; weightInGrams: number }>;
  gemstones: Array<{
    gemstoneName: string;
    variantName: string;
    weightInCarats: number;
    quantity: number;
  }>;
  itemNotes: string;
}

export function mapOrderItemToWorkItem(item: OrderItemLike): WorkItemMapped {
  const snap = item.productSnapshot;

  const metals =
    snap.selectedMetalVariants && snap.selectedMetalVariants.length > 0
      ? snap.selectedMetalVariants.map((m) => ({
          metalName: m.metalName,
          variantName: m.variantName,
          weightInGrams: m.weightInGrams,
        }))
      : (snap.metalComposition || []).map((m) => ({
          metalName: m.variantName.includes("Gold")
            ? "Gold"
            : m.variantName.includes("Silver")
              ? "Silver"
              : m.variantName.includes("Platinum")
                ? "Platinum"
                : "Metal",
          variantName: m.variantName,
          weightInGrams: m.weightInGrams,
        }));

  const gemstones = snap.selectedGemstone
    ? [
        {
          gemstoneName: snap.selectedGemstone.gemstoneName,
          variantName: snap.selectedGemstone.variantName,
          weightInCarats: snap.selectedGemstone.weightInCarats,
          quantity: snap.selectedGemstone.quantity,
        },
      ]
    : [];

  return {
    productName: snap.name,
    productCode: snap.productCode,
    thumbnailImage: snap.thumbnailImage || "",
    quantity: item.quantity,
    category: snap.category || "",
    selectedSize: snap.selectedSize || "",
    selectedColor: snap.selectedColor || "",
    metals,
    gemstones,
    itemNotes: "",
  };
}
