/** The words of the business, with the services that they are about. */
export const TERMS: readonly {
  id: string;
  name: string;
  definition: string;
  about: string[];
  topics: string[];
  scope: 'common' | 'industry' | 'company';
  level: 'basic' | 'intermediate' | 'advanced';
}[] = [
  {
    id: 'seller',
    name: 'Seller',
    definition: 'A business that sells its products on the marketplace.',
    about: ['seller-service'],
    topics: ['Sellers'],
    scope: 'common',
    level: 'basic',
  },
  {
    id: 'listing',
    name: 'Listing',
    definition: "A seller's offer of a product: price, stock and delivery.",
    about: ['listing-service'],
    topics: ['Catalog', 'Sellers'],
    scope: 'industry',
    level: 'basic',
  },
  {
    id: 'sku',
    name: 'SKU',
    definition: 'The code of one variant of a product, such as a size and colour.',
    about: ['product-service'],
    topics: ['Catalog'],
    scope: 'industry',
    level: 'intermediate',
  },
  {
    id: 'basket',
    name: 'Basket',
    definition: 'What a customer means to buy, before checkout.',
    about: ['basket-service'],
    topics: ['Checkout'],
    scope: 'common',
    level: 'basic',
  },
  {
    id: 'order',
    name: 'Order',
    definition: 'A paid basket; split into one part per seller and warehouse.',
    about: ['order-service'],
    topics: ['Orders'],
    scope: 'common',
    level: 'basic',
  },
  {
    id: 'parcel',
    name: 'Parcel',
    definition: 'One box that leaves a warehouse with a carrier.',
    about: ['shipment-service'],
    topics: ['Shipping'],
    scope: 'common',
    level: 'basic',
  },
  {
    id: 'payout',
    name: 'Payout',
    definition: 'Money the marketplace pays a seller for their sales.',
    about: ['payout-service'],
    topics: ['Payments', 'Sellers'],
    scope: 'industry',
    level: 'intermediate',
  },
  {
    id: 'commission',
    name: 'Commission',
    definition: "The marketplace's share of each sale.",
    about: ['commission-service'],
    topics: ['Payments', 'Sellers'],
    scope: 'industry',
    level: 'intermediate',
  },
  {
    id: 'split-shipment',
    name: 'Split shipment',
    definition: 'One order sent as several parcels, from different warehouses or sellers.',
    about: ['shipment-service', 'order-service'],
    topics: ['Orders', 'Shipping'],
    scope: 'industry',
    level: 'advanced',
  },
  {
    id: 'pick-wave',
    name: 'Pick wave',
    definition:
      'The team name for a batch of orders that warehouse staff pick together in one round.',
    about: ['fulfilment-planner'],
    topics: ['Fulfilment'],
    scope: 'company',
    level: 'intermediate',
  },
];
