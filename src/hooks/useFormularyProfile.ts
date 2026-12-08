import { useMemo } from 'react';
import { ILE_CATALOG } from '../data/ileCatalog';
import { MCB_2_CHAMBER_CATALOG, MCB_3_CHAMBER_CATALOG } from '../data/mcbCatalog';
import type { InstitutionalFormularyProfile } from '../types/preferences';

export function useFormularyProfile(activeFormulary: InstitutionalFormularyProfile) {
  return useMemo(() => {
    const enabledMcbSet = new Set(activeFormulary.enabledMcbIds);
    const enabledIleSet = new Set(activeFormulary.enabledIleIds);

    const filteredMcb2 = MCB_2_CHAMBER_CATALOG.filter((p) => enabledMcbSet.has(p.id));
    const filteredMcb3 = MCB_3_CHAMBER_CATALOG.filter((p) => enabledMcbSet.has(p.id));
    const filteredIle = ILE_CATALOG.filter(
      (p) => enabledIleSet.has(p.id) && p.id !== 'omegaven-10',
    );

    return {
      mcb2Products: filteredMcb2.length > 0 ? filteredMcb2 : MCB_2_CHAMBER_CATALOG,
      mcb3Products: filteredMcb3.length > 0 ? filteredMcb3 : MCB_3_CHAMBER_CATALOG,
      ileProducts:
        filteredIle.length > 0
          ? filteredIle
          : ILE_CATALOG.filter((p) => p.id !== 'omegaven-10'),
      defaultAdultAaStockId: activeFormulary.defaultAdultAaStockId,
      defaultDextroseStockId: activeFormulary.defaultDextroseStockId,
      potassiumPhosphateStockId: activeFormulary.potassiumPhosphateStockId,
      defaultAdultMviId: activeFormulary.defaultAdultMviId,
      defaultTraceId: activeFormulary.defaultTraceId,
      ibwFormula: activeFormulary.ibwFormula,
    };
  }, [activeFormulary]);
}
