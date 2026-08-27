import test from'node:test';import assert from'node:assert/strict';import{formatTHB,products}from'../lib/catalog.ts';import{canTransition}from'../lib/order.ts';
test('catalog has unique IDs, slugs and SKUs-ready variants',()=>{assert.equal(new Set(products.map(p=>p.id)).size,products.length);assert.equal(new Set(products.map(p=>p.slug)).size,products.length);for(const p of products){assert.ok(p.price>0);assert.ok(p.colors.length>0);assert.match(p.leadTime,/Ships in/)}});
test('formats whole-baht prices',()=>assert.match(formatTHB(4250),/4,250/));
test('order state transitions reject impossible jumps',()=>{assert.equal(canTransition('paid','in_production'),true);assert.equal(canTransition('paid','shipped'),false);assert.equal(canTransition('refunded','paid'),false)});
