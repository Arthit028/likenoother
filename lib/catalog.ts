export type ColorOption = { name: string; value: string };
export type ConfigChoice = { name: string; value: string; surcharge?: number; colorValue?: string };
export type ConfigOption = { key: string; label: string; kind?: 'select'|'color'; choices: ConfigChoice[] };
export type ConfigurableLayer = { id:string; optionKey:string; choiceValue:string; storagePath?:string; url:string; alt:string; layerOrder:number; canvasWidth:number; canvasHeight:number };
export type ProductExperience = {
  concept: string;
  designer: string;
  modular?: string[];
  process: string[];
  technical: string[];
};
export type ProductMedia = { id:string; role:'hero'|'front'|'side'|'detail'|'lifestyle'|'packaging'|'idea'; url:string; alt:string; position:number; variantId?:string; storagePath?:string };
export type ProductVariant = { id?:string; sku:string; colorName:string; colorValue:string; size?:string; price:number; enabled:boolean };
export type Product = {
  id: string; slug: string; name: string; category: 'Lighting' | 'Objects';
  price: number; description: string; short: string; colors: ColorOption[];
  leadTime: string; featured?: boolean; isNew?: boolean; shape: string;
  dimensions: string; material: string; specifications: string[]; sku?: string;
  options?: ConfigOption[]; configLayers?: ConfigurableLayer[]; experience?: ProductExperience;
  media?: ProductMedia[]; careInstructions?:string; warranty?:string; shippingInfo?:string;
  seoTitle?:string; seoDescription?:string; status?:'draft'|'published'|'archived';
  variants?:ProductVariant[];
};

export const products: Product[] = [
  { id:'pivot',slug:'pivot-modular-lamp',name:'Pivot Modular Lamp',category:'Lighting',price:8900,featured:true,isNew:true,shape:'pivot',leadTime:'Ships in 14–18 days',short:'The kinetic sculpture that happens to be a lamp.',description:'Pivot is a modular light that changes with the room. Rotate the arm, choose a shade, and build a configuration that feels entirely yours.',colors:[{name:'Signal Red',value:'#b21f35'},{name:'Butter',value:'#f2b521'},{name:'Chalk',value:'#e9e5da'}],dimensions:'W 58 × D 32 × H 48 cm',material:'Plant-based PLA biopolymer and powder-coated steel',specifications:['Integrated warm LED','220–240V','2 m fabric cord','Inline dimmer'],sku:'LNO-PIVOT-001',options:[{key:'main-color',label:'Main part colour',kind:'color',choices:[{name:'Signal Red',value:'signal-red',colorValue:'#b21f35'},{name:'Butter',value:'butter',colorValue:'#f2b521'},{name:'Chalk',value:'chalk',colorValue:'#e9e5da'}]},{key:'second-color',label:'Second part colour',kind:'color',choices:[{name:'Signal Red',value:'signal-red',colorValue:'#b21f35'},{name:'Butter',value:'butter',colorValue:'#f2b521'},{name:'Chalk',value:'chalk',colorValue:'#e9e5da'}]},{key:'configuration',label:'Configuration',choices:[{name:'Low arc',value:'low'},{name:'High arc',value:'high',surcharge:450},{name:'Twin arm',value:'twin',surcharge:900}]},{key:'cord',label:'Cord',choices:[{name:'Charcoal textile',value:'charcoal'},{name:'Natural textile',value:'natural'}]},{key:'finish',label:'Finish',choices:[{name:'Soft matte',value:'matte'},{name:'Satin',value:'satin',surcharge:250}]}],experience:{concept:'The kinetic sculpture that happens to be a lamp.',designer:'Likenoother Studio',modular:['Base','Joint','Arm','Shade','Light'],process:['Digital form','Printed to order','Finished by hand','Tested in Bangkok'],technical:['Integrated 2700K LED','Dimmable inline control','Thai 220–240V electrical set','Two-year lighting warranty']}},
  { id:'orbit',slug:'orbit-table-lamp',name:'Orbit Table Lamp',category:'Lighting',price:4250,featured:true,isNew:true,shape:'orbit',leadTime:'Ships in 10–14 days',short:'A soft dome of light balanced on a slender stem.',description:'Orbit turns a familiar silhouette into a tactile study of proportion. Its broad shade casts warm, indirect light while the visible print lines give every piece a quiet rhythm.',colors:[{name:'Signal Red',value:'#b72b35'},{name:'Butter',value:'#f2b521'},{name:'Chalk',value:'#e9e5da'}],dimensions:'Ø 32 × H 43 cm',material:'Plant-based PLA biopolymer',specifications:['E27 LED bulb included','220–240V','2 m fabric cord','Inline dimmer'] },
  { id:'pleat',slug:'pleat-table-lamp',name:'Pleat Table Lamp',category:'Lighting',price:3650,featured:true,shape:'pleat',leadTime:'Ships in 7–10 days',short:'Deep folds that turn printed layers into warm texture.',description:'Pleat is built from a repeating radial fold that catches daylight when off and diffuses a gentle glow when on. Compact enough for a bedside table, expressive enough for the room.',colors:[{name:'Deep Blue',value:'#07566d'},{name:'Chalk',value:'#e9e5da'},{name:'Charcoal',value:'#292929'}],dimensions:'Ø 24 × H 31 cm',material:'Recycled PLA blend',specifications:['E14 LED bulb included','220–240V','1.8 m fabric cord','Touch switch'] },
  { id:'halo',slug:'halo-floor-lamp',name:'Halo Floor Lamp',category:'Lighting',price:7950,featured:true,shape:'halo',leadTime:'Ships in 14–18 days',short:'A tall architectural light with a floating luminous ring.',description:'Halo draws a clean vertical line through the room, ending in a wide luminous ring. The shade is printed as one continuous spiral for an even, glare-free glow.',colors:[{name:'Chalk',value:'#e9e5da'},{name:'Signal Red',value:'#b72b35'}],dimensions:'Ø 38 × H 145 cm',material:'Plant-based PLA and powder-coated steel',specifications:['Integrated warm LED','220–240V','Foot dimmer','Replaceable light module'] },
  { id:'mush',slug:'mushroom-mini-lamp',name:'Mushroom Mini Lamp',category:'Lighting',price:2450,isNew:true,shape:'mush',leadTime:'Ships in 7–10 days',short:'Small, rounded and softly luminous.',description:'A portable-looking accent lamp with a grounded stance. Mushroom brings a warm pool of light to shelves, desks, and intimate corners.',colors:[{name:'Butter',value:'#f2b521'},{name:'Signal Red',value:'#b72b35'},{name:'Deep Blue',value:'#07566d'}],dimensions:'Ø 18 × H 21 cm',material:'Plant-based PLA biopolymer',specifications:['G9 LED bulb included','220–240V','1.8 m cord','Inline switch'] },
  { id:'ripple',slug:'ripple-vase',name:'Ripple Vase',category:'Objects',price:1850,featured:true,shape:'vase',leadTime:'Ships in 5–7 days',short:'A rhythmic vessel formed from a single rising line.',description:'Ripple celebrates the trace left by the printer. Its exaggerated ridges create changing shadows and a sure grip, with or without flowers.',colors:[{name:'Deep Blue',value:'#07566d'},{name:'Signal Red',value:'#b72b35'},{name:'Chalk',value:'#e9e5da'}],dimensions:'Ø 15 × H 28 cm',material:'Recycled PLA blend',specifications:['Removable glass insert','For indoor use','Wipe clean'] },
  { id:'arc',slug:'arc-catchall',name:'Arc Catchall',category:'Objects',price:1250,isNew:true,shape:'arc',leadTime:'Ships in 5–7 days',short:'A graphic landing place for everyday things.',description:'Arc is equal parts tray and small sculpture. Two intersecting curves keep keys, jewellery, and desk objects in their place.',colors:[{name:'Signal Red',value:'#b72b35'},{name:'Butter',value:'#f2b521'},{name:'Charcoal',value:'#292929'}],dimensions:'W 24 × D 16 × H 6 cm',material:'Plant-based PLA biopolymer',specifications:['Soft cork feet','For indoor use','Wipe clean'] },
  { id:'column',slug:'column-pendant',name:'Column Pendant',category:'Lighting',price:4950,shape:'column',leadTime:'Ships in 10–14 days',short:'Vertical ribs, warm light, and a precise silhouette.',description:'Column is a slender pendant designed for dining tables, kitchen islands, and quiet corners. Fine ribs soften the bulb while emphasising its height.',colors:[{name:'Chalk',value:'#e9e5da'},{name:'Deep Blue',value:'#07566d'}],dimensions:'Ø 19 × H 42 cm',material:'Recycled PLA blend',specifications:['E27 LED bulb included','220–240V','2.5 m cord','Ceiling canopy included'] },
  { id:'wave',slug:'wave-bookend',name:'Wave Bookend',category:'Objects',price:1450,shape:'wave',leadTime:'Ships in 5–7 days',short:'A weighty wave that keeps a shelf in motion.',description:'Wave turns the structural strength of a repeated curve into a useful object. Use it alone as a small sculpture or as a pair around favourite books.',colors:[{name:'Butter',value:'#f2b521'},{name:'Deep Blue',value:'#07566d'},{name:'Signal Red',value:'#b72b35'}],dimensions:'W 13 × D 10 × H 19 cm',material:'Mineral-filled PLA',specifications:['Weighted core','Sold individually','Felt base'] },
];

export type JournalEntry = { id?:string; slug:string; tag:string; title:string; excerpt:string; body?:string; body2?:string; body3?:string; color:string; coverUrl?:string; photos?:Array<{url:string;alt:string;caption?:string}>; layoutStyle?:import('@/lib/journal-layout').JournalLayoutStyle; published?:boolean; featured?:boolean; publishedAt?:string|null };

export const journal: JournalEntry[] = [
  {slug:'why-we-print-to-order',tag:'Process',title:'Why we print only what is wanted',excerpt:'A slower production model can make room for more ambitious objects and much less waste.',color:'#07566d'},
  {slug:'inside-the-layer',tag:'Materials',title:'Inside the layer',excerpt:'The texture of a printed object is not a flaw to disguise. It is a record of how the object came to be.',color:'#b72b35'},
  {slug:'lighting-the-quiet-corner',tag:'Living',title:'Lighting the quiet corner',excerpt:'A practical guide to pools of light, softer rooms, and choosing the right glow.',color:'#f2b521'},
];

export function formatColorName(value:string){
  return value.split('+').map(part=>{
    const cleaned=part.replace(/\s+/g,' ').trim();
    const multicolor=cleaned.match(/^multi\s*color\s*#?\s*(\d+)$/i);
    if(multicolor)return `Multicolor ${multicolor[1]}`;
    return cleaned
      .replace(/orangecolour/gi,'Orange')
      .replace(/\bnevy\b/gi,'Navy')
      .replace(/\bgrey\b/gi,'Gray')
      .split(' ')
      .filter(Boolean)
      .map(word=>word.charAt(0).toUpperCase()+word.slice(1).toLowerCase())
      .join(' ');
  }).join(' + ');
}

export function formatProductName(value:string){
  return value.replace(/\b(lamp|vase|tray|catchall|bookend|pendant)\b/gi,word=>word.charAt(0).toUpperCase()+word.slice(1).toLowerCase());
}

export const formatTHB = (amount:number) => new Intl.NumberFormat('en-TH',{style:'currency',currency:'THB',maximumFractionDigits:0}).format(amount);
export const findProduct = (slug:string) => products.find((p)=>p.slug===slug);
export function getConfiguredPrice(product:Product, selections:Record<string,string>={},colorName?:string,variantId?:string){
  const variant=product.variants?.find(variant=>variant.enabled&&(variantId?variant.id===variantId:variant.colorName===colorName));
  const base=variant?.price??product.price;
  return base + (product.options||[]).reduce((total,option)=>total+(option.choices.find(choice=>choice.value===selections[option.key])?.surcharge||0),0);
}
