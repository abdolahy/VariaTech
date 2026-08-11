import type { CatalogueItem, VfdRequest } from "./types";

export function publicRequest(item: VfdRequest): VfdRequest {
  const safe = { ...item };
  delete safe.partnerReference;
  delete safe.partnerModel;
  delete safe.purchaseCost;
  delete safe.supplierLeadTime;
  delete safe.warranty;
  delete safe.integrationLevel;
  delete safe.spareAvailability;
  return safe;
}

export function publicCatalogueItem(item: CatalogueItem): CatalogueItem {
  const safe = { ...item };
  delete safe.partnerReference;
  delete safe.partnerModel;
  delete safe.purchaseCost;
  delete safe.supplierLeadTime;
  delete safe.warranty;
  delete safe.integrationLevel;
  delete safe.spareAvailability;
  return safe;
}
