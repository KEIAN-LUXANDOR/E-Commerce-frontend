import type { OrderItem, ShippingAddress } from "@/lib/types/order";

export const orderItem: OrderItem = {
  lineNumber: 1,
  productSlug: "oval-diamond",
  productName: "Oval diamond",
  sku: "KL-OV-01",
  description: "1.20 ct · F · VS1 · IGI",
  imageUrl: null,
  pricePaise: 185000,
};

export const shippingAddress: ShippingAddress = {
  fullName: "Riya Shah",
  phone: "+91 98765 43210",
  line1: "12 Ring Road",
  line2: "Flat 4",
  landmark: "City Centre",
  city: "Surat",
  state: "Gujarat",
  pincode: "395006",
  countryCode: "IN",
};
