'use client';

import Image from 'next/image';
import Link from '@/components/native-link';
import { useState } from 'react';
import { ProductVisual } from './product-visual';
import { formatColorName, formatProductName, formatTHB, getConfiguredPrice, type Product } from '@/lib/catalog';
import { useStore } from './store-provider';
import { optionsForColor, primaryColorOption, resolveVariant, selectionAvailable, variantGallery } from '@/lib/product-variants';

function sampledOptions(product: Product, color: string, index: number) {
  const options = optionsForColor(product, color);
  let hash = 0;
  for (const c of `${product.id}:${color}:${index}`) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  for (const [optionIndex, option] of (product.options || []).entries()) {
    if (option === primaryColorOption(product) || option.choices.length < 2) continue;
    const choice = option.choices[(hash + optionIndex * 17) % option.choices.length];
    if (choice) options[option.key] = choice.value;
  }
  return options;
}

function optionSummary(product: Product, options: Record<string, string>) {
  const primary = primaryColorOption(product)?.key;
  return (product.options || [])
    .filter(option => option.key !== primary)
    .map(option => {
      const choice = option.choices.find(candidate => candidate.value === options[option.key]);
      return choice ? `${option.label}: ${option.kind === 'color' ? formatColorName(choice.name) : choice.name}` : null;
    })
    .filter(Boolean)
    .join(' · ');
}

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const [color, setColor] = useState(product.colors[0]);
  const { add } = useStore();
  const variant = resolveVariant(product, { color: color.name });
  const hero = variantGallery(product.media, variant?.id)[0];
  const options = sampledOptions(product, color.name, index);
  const summary = optionSummary(product, options);
  const productName = formatProductName(product.name);
  const colorName = formatColorName(color.name);
  const alt = `${productName} product photo in ${colorName}`;
  const hasColorOptions = product.colors.length > 1;
  const colorIndex = product.colors.findIndex(candidate => candidate.name === color.name);
  const changeColor = (direction: number) => {
    if (!hasColorOptions) return;
    const nextIndex = (colorIndex + direction + product.colors.length) % product.colors.length;
    setColor(product.colors[nextIndex]);
  };

  return <article className="product-card">
    <Link href={`/products/${product.slug}`} className={`card-visual tone-${index % 4}`}>
      {hero ? <Image className="product-photo" src={hero.url} alt={alt} fill sizes="(max-width: 700px) 100vw, (max-width: 1050px) 50vw, 25vw" /> : <ProductVisual shape={product.shape} color={color.value} label={alt} />}
      {product.isNew && <span className="new-badge">NEW</span>}
    </Link>
    <div className="card-info">
      <div className="card-top">
        <Link href={`/products/${product.slug}`}><h3>{productName}</h3></Link>
        {hasColorOptions && <div className="color-nav" aria-label={`Change colour for ${productName}`}>
          <button type="button" onClick={() => changeColor(-1)} aria-label={`Previous colour: ${formatColorName(product.colors[(colorIndex - 1 + product.colors.length) % product.colors.length].name)}`}>‹</button>
          <button type="button" onClick={() => changeColor(1)} aria-label={`Next colour: ${formatColorName(product.colors[(colorIndex + 1) % product.colors.length].name)}`}>›</button>
        </div>}
      </div>
      <small className="card-color" aria-live="polite">{colorName}</small>
      {summary ? <small className="card-options">{summary}</small> : <span className="card-options-spacer" aria-hidden="true" />}
      <small>{product.leadTime}</small>
      <div className="card-bottom">
        <p className="card-price">{formatTHB(getConfiguredPrice(product, options, color.name, variant?.id))}</p>
        <button className="quick-add" disabled={!selectionAvailable(product, { color: color.name })} onClick={() => add(product, color.name, 1, options, variant?.id)} aria-label={`Quick add ${productName} in ${colorName}`}>Quick add +</button>
      </div>
    </div>
  </article>;
}
