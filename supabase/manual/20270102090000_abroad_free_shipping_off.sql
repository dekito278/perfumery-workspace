-- Abroad shipping: free shipping OFF (Dekito, 2 Jan 2027, on DHL's 2027 sheet: "Hapus gratis ongkir").
-- Shipping is now a fee per region and parcel size (apps/web/src/utils/internationalShippingPrice.js), the dearest
-- DHL zone in the region rounded up to US$5, so a free parcel would be a loss again. The threshold stays a setting
-- (Studio → Ekspor, "Gratis ongkir mulai"); 0 = never free.
--
-- Backup before running (2 Jan 2027): id 'default', free_from_usd 500, flat_usd 65, cost_rate_idr 18000,
-- max_quoted_bottles 6. Undo: update ... set free_from_usd = 500 where id = 'default';
update public.storefront_export_shipping_settings
   set free_from_usd = 0, updated_at = now()
 where id = 'default';

select id, free_from_usd, cost_rate_idr, max_quoted_bottles, updated_at
  from public.storefront_export_shipping_settings;
