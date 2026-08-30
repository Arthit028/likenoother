import type { ConfigOption, ConfigurableLayer, Product } from '@/lib/catalog';

/** Return a complete ordered layer set for the current option selections, or null when the hero photo must be used. */
export function getConfiguredLayers(product: Pick<Product, 'options'|'configLayers'>, selections: Record<string, string>): ConfigurableLayer[] | null {
  const layers = product.configLayers || [];
  const layerOptions = (product.options || []).filter(option => option.kind === 'color' || layers.some(layer => layer.optionKey === option.key));
  if (!layerOptions.length) return null;
  const selected = layerOptions.map(option => {
    const choiceValue = selections[option.key] || option.choices[0]?.value;
    return layers.find(layer => layer.optionKey === option.key && layer.choiceValue === choiceValue);
  });
  if (selected.some(layer => !layer)) return null;
  return selected.filter((layer): layer is ConfigurableLayer => Boolean(layer)).sort((a, b) => a.layerOrder - b.layerOrder);
}

export function getLayerOptions(product: Pick<Product, 'options'|'configLayers'>): ConfigOption[] {
  const keys = new Set((product.configLayers || []).map(layer => layer.optionKey));
  return (product.options || []).filter(option => keys.has(option.key));
}
