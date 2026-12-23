import type { Flow, Step } from './oecm.ts';

export type Interact = (
  sourceId: string,
  targetId: string,
  name: string,
  protocol: string,
  pattern: string,
) => string;
export type Call = (sourceId: string, targetId: string, operation?: string) => string;

/** Four flows: placing an order, shipping it, a seller listing a product, and a search. */
export function marketplaceFlows(interact: Interact, call: Call): Flow[] {
  const step = (id: string, interaction: string, description: string): Step => ({
    kind: 'interaction',
    id,
    interaction,
    description,
  });
  const action = (id: string, performer: string, description: string): Step => ({
    kind: 'action',
    id,
    performer,
    description,
  });
  const hear = (topic: string, listener: string, event: string) =>
    interact(topic, listener, `Receive ${event.toLowerCase()}`, 'kafka', 'publish-subscribe');
  const publish = (producer: string, topic: string, event: string) =>
    interact(producer, topic, `Publish ${event.toLowerCase()}`, 'kafka', 'publish-subscribe');

  const placeOrder: Flow = {
    id: 'place-order',
    name: 'Place an order',
    trigger: 'A customer places the order in their basket.',
    phases: [
      {
        id: 'browse',
        name: 'Browse',
        description: 'The customer looks at a product and its price.',
        start: 'open-product-page',
      },
      {
        id: 'basket',
        name: 'Basket and checkout',
        description: 'The product goes into the basket, and the customer checks out.',
        start: 'add-to-basket',
      },
      {
        id: 'payment',
        name: 'Payment',
        description: 'Stock is held and the card is authorized.',
        start: 'reserve-stock',
      },
      {
        id: 'confirmation',
        name: 'Confirmation',
        description: 'The order is created and everyone who needs it hears about it.',
        start: 'create-order',
      },
    ],
    steps: [
      step(
        'open-product-page',
        interact('web-shop', 'storefront-gateway', 'Get product page', 'http', 'request-response'),
        'The customer opens a product.',
      ),
      step(
        'compose-product-page',
        call('storefront-gateway', 'storefront-api', 'Get product page'),
        'The gateway asks the storefront API for the page.',
      ),
      step(
        'get-product',
        call('storefront-api', 'product-service', 'Get product'),
        'The page shows the product and its variants.',
      ),
      step(
        'get-price',
        call('storefront-api', 'price-service', 'Get price'),
        "The page shows the customer's price.",
      ),
      step(
        'add-to-basket',
        call('storefront-api', 'basket-service', 'Add item'),
        'The customer puts the product in the basket.',
      ),
      step(
        'start-checkout',
        call('storefront-api', 'checkout-service', 'Start checkout'),
        'The customer checks out.',
      ),
      step(
        'get-delivery-options',
        call('checkout-service', 'delivery-option-service', 'Get delivery options'),
        'The customer chooses how the order is delivered.',
      ),
      step(
        'calculate-tax',
        call('checkout-service', 'tax-service', 'Calculate tax'),
        'Taxes are added to the total.',
      ),
      step(
        'reserve-stock',
        call('checkout-service', 'stock-service', 'Reserve stock'),
        'The stock is held for the order.',
      ),
      step(
        'authorize-payment',
        call('checkout-service', 'payment-service', 'Authorize payment'),
        'The checkout asks for the payment.',
      ),
      step(
        'authorize-card',
        interact(
          'payment-service',
          'card-network',
          'Authorize card payment',
          'http',
          'request-response',
        ),
        'The card network authorizes the card.',
      ),
      {
        kind: 'choice',
        id: 'card-decision',
        branches: [
          {
            condition: 'The card is declined',
            steps: [
              step(
                'release-stock',
                call('checkout-service', 'stock-service', 'Release stock'),
                'The held stock goes back on sale.',
              ),
              action(
                'ask-for-another-card',
                'checkout-service',
                'Asks the customer for another way to pay.',
              ),
              { kind: 'end', id: 'payment-declined', outcome: 'failure' },
            ],
          },
          {
            condition: 'The card is authorized',
            steps: [
              step(
                'create-order',
                call('checkout-service', 'order-service', 'Create order'),
                'The order is created.',
              ),
              step(
                'announce-order',
                publish('order-service', 'order-events', 'Order placed'),
                'The order service announces the order.',
              ),
              step(
                'plan-fulfilment',
                hear('order-events', 'fulfilment-planner', 'Order placed'),
                'Fulfilment hears of the order and plans it.',
              ),
              step(
                'confirm-to-customer',
                hear('order-events', 'notification-service', 'Order placed'),
                'Notifications hear of the order.',
              ),
              step(
                'send-confirmation',
                interact(
                  'notification-service',
                  'email-provider',
                  'Send email',
                  'http',
                  'request-response',
                ),
                'The customer gets a confirmation by email.',
              ),
              { kind: 'end', id: 'order-placed', outcome: 'success' },
            ],
          },
        ],
      },
    ],
  };

  const shipOrder: Flow = {
    id: 'ship-order',
    name: 'Ship an order',
    trigger: 'Fulfilment has planned an order.',
    phases: [
      {
        id: 'pick-and-pack',
        name: 'Pick and pack',
        description: 'The warehouse picks the items and packs the parcel.',
        start: 'create-pick-list',
      },
      {
        id: 'hand-over',
        name: 'Hand over',
        description: 'A carrier is chosen and booked.',
        start: 'select-carrier',
      },
      {
        id: 'track',
        name: 'Track',
        description: 'The parcel is followed until it is delivered.',
        start: 'poll-tracking',
      },
    ],
    steps: [
      step(
        'create-pick-list',
        call('fulfilment-planner', 'warehouse-service', 'Create pick list'),
        'The planner sends the order lines to the warehouse.',
      ),
      step(
        'find-slot',
        call('warehouse-service', 'slotting-service', 'Get slot'),
        'The warehouse finds where each item is kept.',
      ),
      step(
        'choose-box',
        call('warehouse-service', 'packaging-service', 'Choose box'),
        'The right box is chosen.',
      ),
      action('pack-parcel', 'warehouse-service', 'Records the parcel as packed.'),
      step(
        'announce-packed',
        publish('warehouse-service', 'fulfilment-events', 'Parcel packed'),
        'The warehouse announces the parcel.',
      ),
      step(
        'hear-packed',
        hear('fulfilment-events', 'shipment-service', 'Parcel packed'),
        'Shipping hears of the parcel.',
      ),
      step(
        'select-carrier',
        call('shipment-service', 'carrier-selection-service', 'Select carrier'),
        'The carrier is chosen by size and destination.',
      ),
      step(
        'book-pickup',
        interact(
          'shipment-service',
          'parcel-carrier',
          'Book carrier pickup',
          'http',
          'request-response',
        ),
        'The carrier is booked to collect the parcel.',
      ),
      step(
        'create-label',
        call('shipment-service', 'label-service', 'Create label'),
        'The label is printed.',
      ),
      step(
        'poll-tracking',
        interact(
          'tracking-service',
          'parcel-carrier',
          'Fetch tracking events',
          'http',
          'request-response',
        ),
        'Tracking asks the carrier for news.',
      ),
      step(
        'announce-delivered',
        publish('tracking-service', 'shipment-events', 'Parcel delivered'),
        'Tracking announces the delivery.',
      ),
      step(
        'tell-customer',
        hear('shipment-events', 'notification-service', 'Parcel delivered'),
        'The customer is told the parcel arrived.',
      ),
      { kind: 'end', id: 'parcel-delivered', outcome: 'success' },
    ],
  };

  const listProduct: Flow = {
    id: 'list-product',
    name: 'A seller lists a product',
    trigger: 'A seller puts a new product up for sale in the seller portal.',
    phases: [
      {
        id: 'describe',
        name: 'Describe',
        description: 'The seller describes the product.',
        start: 'create-listing',
      },
      {
        id: 'check',
        name: 'Check',
        description: 'The catalog checks that the product is complete.',
        start: 'validate-product',
      },
      {
        id: 'publish',
        name: 'Publish',
        description: 'The product goes on sale and becomes searchable.',
        start: 'announce-listing',
      },
    ],
    steps: [
      step(
        'create-listing',
        call('seller-portal', 'listing-service', 'Create listing'),
        'The seller enters the product.',
      ),
      step(
        'create-product',
        call('listing-service', 'product-service', 'Create product'),
        'The listing creates the product in the catalog.',
      ),
      step(
        'upload-media',
        call('seller-portal', 'media-service', 'Upload media'),
        'The seller adds photos.',
      ),
      step(
        'validate-product',
        call('product-service', 'product-validation-service', 'Validate product'),
        'The product is checked for completeness.',
      ),
      step(
        'set-price',
        call('listing-service', 'price-service', 'Update price'),
        "The seller's price is set.",
      ),
      step(
        'announce-listing',
        publish('listing-service', 'seller-events', 'Listing published'),
        'The listing is announced.',
      ),
      step(
        'announce-product',
        publish('product-service', 'product-events', 'Product changed'),
        'The catalog announces the new product.',
      ),
      step(
        'index-product',
        hear('product-events', 'indexing-service', 'Product changed'),
        'Search indexes the product.',
      ),
      { kind: 'end', id: 'product-listed', outcome: 'success' },
    ],
  };

  const search: Flow = {
    id: 'search-products',
    name: 'Search for products',
    trigger: 'A customer types in the search box of the app.',
    steps: [
      step(
        'suggest',
        interact(
          'android-app',
          'storefront-gateway',
          'Get suggestions',
          'http',
          'request-response',
        ),
        'The app suggests words as the customer types.',
      ),
      step(
        'search',
        call('storefront-api', 'search-service', 'Search products'),
        'The customer searches.',
      ),
      step(
        'rank',
        call('search-service', 'ranking-service', 'Rank products'),
        'The results are ordered.',
      ),
      step(
        'price-results',
        call('search-service', 'price-service', 'List prices'),
        'The results show current prices.',
      ),
      { kind: 'end', id: 'results-shown', outcome: 'success' },
    ],
  };
  return [placeOrder, shipOrder, listProduct, search];
}
