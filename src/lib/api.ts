export interface ExtractedCouponData {
  code: string;
  brand: string;
  category: Coupon['category'];
  platform: Coupon['platform'];
  description: string;
  expiryDate: string;
  minOrder: string;
  terms: string;
}

export async function extractCouponFromScreenshot(
  imageBase64: string,
  mimeType: string,
): Promise<ExtractedCouponData> {
  const res = await fetch('/api/coupons/extract', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ imageBase64, mimeType }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not scan screenshot.');
  return data.extracted as ExtractedCouponData;
}
