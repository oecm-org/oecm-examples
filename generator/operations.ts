// What each operation of the services looks like over HTTP, and the data it takes and gives.
//
// An operation is written as "METHOD path?query Body -> Result". Without a result it answers with
// nothing but success. A type in square brackets is a list. Services whose repositories were not
// read are missing here: only the calls made to them are known.

import type { Fields } from './fields.ts';

export const OPERATIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'recommendation-service': {
    'Get recommendations': 'GET /recommendations?productId&customerId -> Recommendation[]',
    'Record product view': 'POST /product-views ProductView',
  },
  'review-service': {
    'List reviews': 'GET /products/{productId}/reviews?page -> ReviewPage',
    'Add review': 'POST /products/{productId}/reviews NewReview -> Review',
    'Hide review': 'PUT /reviews/{reviewId}/hidden HideReason -> Review',
  },
  'content-service': {
    'Get landing page': 'GET /pages/{slug} -> LandingPage',
    'Get banners': 'GET /banners?pageSlug -> Banner[]',
  },
  'wishlist-service': {
    'Get wishlist': 'GET /customers/{customerId}/wishlist -> Wishlist',
    'Add to wishlist': 'POST /customers/{customerId}/wishlist NewWish -> Wishlist',
  },
  'feature-flag-service': { 'Get flags': 'GET /flags?client -> Flag[]' },
  'image-service': { 'Get image': 'GET /images/{mediaId}?width&format -> ImageLocation' },
  'product-service': {
    'Get product': 'GET /products/{productId} -> Product',
    'List products': 'GET /products?categoryId&brandId&page -> ProductPage',
    'Create product': 'POST /products NewProduct -> Product',
    'Update product': 'PUT /products/{productId} NewProduct -> Product',
    'Read products': 'POST /products/read ProductIds -> Product[]',
  },
  'category-service': {
    'Get category': 'GET /categories/{categoryId} -> Category',
    'List categories': 'GET /categories?parentId -> Category[]',
  },
  'media-service': {
    'Upload media': 'POST /media NewMedia -> Media',
    'Get media': 'GET /media/{mediaId} -> Media',
  },
  'brand-service': {
    'Get brand': 'GET /brands/{brandId} -> Brand',
    'List brands': 'GET /brands -> Brand[]',
  },
  'catalog-import-service': {
    'Start import': 'POST /imports NewImport -> Import',
    'Get import status': 'GET /imports/{importId} -> Import',
  },
  'product-validation-service': {
    'Validate product': 'POST /validations NewProduct -> Validation',
  },
  'search-service': {
    'Search products': 'GET /search?q&category&brand&sort&page -> SearchResult',
    'Get facets': 'GET /facets?q&category -> Facet[]',
  },
  'suggestion-service': { 'Get suggestions': 'GET /suggestions?prefix&language -> Suggestion[]' },
  'indexing-service': { 'Reindex product': 'POST /products/{productId}/reindex -> IndexJob' },
  'synonym-service': { 'List synonyms': 'GET /synonyms?language -> SynonymGroup[]' },
  'price-service': {
    'Get price': 'GET /prices/{sku}?currency -> Price',
    'List prices': 'GET /prices?skus&currency -> Price[]',
    'Update price': 'PUT /prices/{sku} NewPrice -> Price',
  },
  'promotion-service': {
    'Get promotions': 'GET /promotions?sku -> Promotion[]',
    'Apply promotions': 'POST /promotions/apply PricedBasket -> PricedBasket',
  },
  'voucher-service': {
    'Check voucher': 'GET /vouchers/{code} -> Voucher',
    'Redeem voucher': 'POST /vouchers/{code}/redemptions Redemption -> Voucher',
  },
  'currency-service': { 'Convert price': 'GET /conversions?amount&from&to -> Conversion' },
  'price-rule-service': {
    'List price rules': 'GET /price-rules?sellerId -> PriceRule[]',
    'Update price rule': 'PUT /price-rules/{ruleId} PriceRule -> PriceRule',
  },
  'checkout-service': {
    'Start checkout': 'POST /checkouts NewCheckout -> Checkout',
    'Place order': 'POST /checkouts/{checkoutId}/order PlaceOrder -> Checkout',
    'Get checkout': 'GET /checkouts/{checkoutId} -> Checkout',
  },
  'basket-service': {
    'Get basket': 'GET /baskets/{basketId} -> Basket',
    'Add item': 'POST /baskets/{basketId}/items NewBasketItem -> Basket',
    'Remove item': 'DELETE /baskets/{basketId}/items/{sku} -> Basket',
  },
  'delivery-option-service': {
    'Get delivery options': 'GET /delivery-options?basketId&postcode -> DeliveryOption[]',
  },
  'checkout-rules-service': { 'Check basket': 'POST /basket-checks Basket -> BasketCheck' },
  'order-service': {
    'Create order': 'POST /orders NewOrder -> Order',
    'Get order': 'GET /orders/{orderId} -> Order',
    'List orders': 'GET /orders?customerId&status&page -> OrderPage',
    'Cancel order': 'POST /orders/{orderId}/cancellation CancelReason -> Order',
  },
  'order-history-service': {
    'List order history': 'GET /customers/{customerId}/orders?year&page -> OrderPage',
  },
  'invoice-service': {
    'Create invoice': 'POST /invoices NewInvoice -> Invoice',
    'Get invoice': 'GET /invoices/{invoiceId} -> Invoice',
  },
  'return-service': {
    'Start return': 'POST /returns NewReturn -> Return',
    'Get return': 'GET /returns/{returnId} -> Return',
    'Approve return': 'PUT /returns/{returnId}/approval -> Return',
  },
  'cancellation-service': {
    'Check cancellation': 'GET /orders/{orderId}/cancellation-check -> CancellationCheck',
  },
  'payment-service': {
    'Authorize payment': 'POST /payments NewPayment -> Payment',
    'Capture payment': 'POST /payments/{paymentId}/capture -> Payment',
    'Get payment': 'GET /payments/{paymentId} -> Payment',
  },
  'refund-service': {
    'Start refund': 'POST /refunds NewRefund -> Refund',
    'Get refund': 'GET /refunds/{refundId} -> Refund',
  },
  'fraud-check-service': { 'Score payment': 'POST /payment-scores NewPayment -> PaymentScore' },
  'payment-method-service': {
    'List payment methods': 'GET /customers/{customerId}/payment-methods -> PaymentMethod[]',
    'Add payment method': 'POST /customers/{customerId}/payment-methods NewCard -> PaymentMethod',
  },
  'reconciliation-service': {
    'Reconcile statement': 'POST /statements Statement -> Reconciliation',
  },
  'stock-service': {
    'Get stock': 'GET /stock/{sku} -> StockLevel[]',
    'Reserve stock': 'POST /reservations NewReservation -> Reservation',
    'Release stock': 'DELETE /reservations/{reservationId}',
  },
  'fulfilment-planner': { 'Plan fulfilment': 'POST /plans PlanRequest -> FulfilmentPlan' },
  'warehouse-service': {
    'Create pick list': 'POST /pick-lists NewPickList -> PickList',
    'Confirm packed': 'PUT /pick-lists/{pickListId}/packed PackedParcel -> PickList',
  },
  'inbound-service': {
    'Announce delivery': 'POST /deliveries NewDelivery -> Delivery',
    'Confirm receipt': 'PUT /deliveries/{deliveryId}/receipt Receipt -> Delivery',
  },
  'packaging-service': { 'Choose box': 'POST /box-choices BoxRequest -> Box' },
  'shipment-service': {
    'Book shipment': 'POST /shipments NewShipment -> Shipment',
    'Get shipment': 'GET /shipments/{shipmentId} -> Shipment',
  },
  'tracking-service': {
    'Get tracking': 'GET /shipments/{shipmentId}/tracking -> TrackingEvent[]',
  },
  'carrier-selection-service': {
    'Select carrier': 'GET /carriers/best?postcode&weightGrams -> CarrierOffer',
  },
  'label-service': { 'Create label': 'POST /labels NewLabel -> Label' },
  'account-service': {
    'Get account': 'GET /accounts/{accountId} -> Account',
    'Create account': 'POST /accounts NewAccount -> Account',
    'Update account': 'PUT /accounts/{accountId} NewAccount -> Account',
  },
  'identity-service': {
    'Sign in': 'POST /sign-ins Credentials -> Tokens',
    'Check token': 'POST /token-checks Token -> TokenCheck',
  },
  'address-book-service': {
    'List addresses': 'GET /accounts/{accountId}/addresses -> SavedAddress[]',
    'Add address': 'POST /accounts/{accountId}/addresses Address -> SavedAddress',
  },
  'notification-service': {
    'Send notification': 'POST /notifications NewNotification -> Notification',
  },
  'consent-service': {
    'Get consents': 'GET /accounts/{accountId}/consents -> Consent[]',
    'Update consents': 'PUT /accounts/{accountId}/consents Consent[] -> Consent[]',
  },
  'seller-service': {
    'Get seller': 'GET /sellers/{sellerId} -> Seller',
    'Register seller': 'POST /sellers NewSeller -> Seller',
    'Update seller': 'PUT /sellers/{sellerId} NewSeller -> Seller',
  },
  'listing-service': {
    'Create listing': 'POST /listings NewListing -> Listing',
    'Get listing': 'GET /listings/{listingId} -> Listing',
    'Update listing': 'PUT /listings/{listingId} NewListing -> Listing',
  },
  'payout-service': {
    'Schedule payout': 'POST /payouts NewPayout -> Payout',
    'Get payout': 'GET /payouts/{payoutId} -> Payout',
  },
  'seller-report-service': {
    'Get sales report': 'GET /sellers/{sellerId}/sales-report?from&to -> SalesReport',
  },
  'seller-onboarding-service': {
    'Start onboarding': 'POST /onboardings NewSeller -> Onboarding',
    'Approve seller': 'PUT /onboardings/{onboardingId}/approval -> Onboarding',
  },
  'ticket-service': {
    'Create ticket': 'POST /tickets NewTicket -> Ticket',
    'Get ticket': 'GET /tickets/{ticketId} -> Ticket',
    'Close ticket': 'PUT /tickets/{ticketId}/closed TicketOutcome -> Ticket',
  },
  'chat-service': {
    'Start chat': 'POST /chats NewChat -> Chat',
    'Send chat message': 'POST /chats/{chatId}/messages NewChatMessage -> ChatMessage',
  },
  'help-center-service': {
    'Search articles': 'GET /articles?q&language -> ArticleSummary[]',
    'Get article': 'GET /articles/{articleId} -> Article',
  },
  'case-routing-service': { 'Route case': 'POST /routings NewTicket -> Routing' },
  'survey-service': {
    'Send survey': 'POST /surveys NewSurvey -> Survey',
    'Record answer': 'POST /surveys/{surveyId}/answers SurveyAnswer -> Survey',
  },
};

/** The two operations of every back office. */
export function backOfficeOperations(domain: string): Record<string, string> {
  return {
    [`Search ${domain} records`]: 'GET /records?q&type&page -> RecordPage',
    [`Update ${domain} record`]: 'PUT /records/{type}/{recordId} RecordChange -> Record',
  };
}

export const SCHEMAS: Readonly<Record<string, Fields>> = {
  // Storefront
  Recommendation: { productId: 'uuid', score: 'number', reason: 'similar|bought-together|popular' },
  ProductView: { productId: 'uuid', sessionId: 'string', 'customerId?': 'uuid' },
  Review: {
    reviewId: 'string',
    productId: 'uuid',
    customerName: 'string',
    rating: 'integer',
    'title?': 'string',
    'text?': 'string',
    status: 'published|hidden',
    helpfulVotes: 'integer',
    createdAt: 'date-time',
  },
  ReviewPage: { averageRating: 'number', total: 'integer', items: 'Review[]' },
  NewReview: { customerId: 'uuid', rating: 'integer', 'title?': 'string', 'text?': 'string' },
  HideReason: { reason: 'spam|offensive|off-topic', 'note?': 'string' },
  LandingPage: { slug: 'string', title: 'string', body: 'string', banners: 'Banner[]' },
  Banner: {
    bannerId: 'uuid',
    headline: 'string',
    imageUrl: 'uri',
    targetUrl: 'uri',
    'visibleUntil?': 'date-time',
  },
  Wishlist: { customerId: 'uuid', items: 'Wish[]' },
  Wish: { productId: 'uuid', 'sku?': 'string', notifyWhenCheaper: 'boolean', addedAt: 'date-time' },
  NewWish: { productId: 'uuid', 'sku?': 'string', 'notifyWhenCheaper?': 'boolean' },
  Flag: { name: 'string', enabled: 'boolean', 'variant?': 'string' },
  ImageLocation: { url: 'uri', width: 'integer', height: 'integer', format: 'avif|webp|jpeg' },

  // Catalog
  Product: {
    productId: 'uuid',
    name: 'string',
    'description?': 'string',
    'brand?': 'Brand',
    categoryId: 'uuid',
    status: 'draft|active|withdrawn',
    variants: 'Variant[]',
    attributes: 'ProductAttribute[]',
    mediaIds: 'string[]',
    updatedAt: 'date-time',
  },
  NewProduct: {
    name: 'string',
    'description?': 'string',
    'brandId?': 'uuid',
    categoryId: 'uuid',
    variants: 'Variant[]',
    'attributes?': 'ProductAttribute[]',
  },
  Variant: {
    sku: 'string',
    'size?': 'string',
    'color?': 'string',
    'ean?': 'string',
    'weightGrams?': 'integer',
  },
  ProductAttribute: { attribute: 'string', value: 'string', 'unit?': 'string' },
  ProductPage: { page: 'integer', total: 'integer', items: 'Product[]' },
  ProductIds: { productIds: 'uuid[]' },
  Category: {
    categoryId: 'uuid',
    'parentId?': 'uuid',
    name: 'string',
    slug: 'string',
    position: 'integer',
  },
  Media: { mediaId: 'string', kind: 'image|video', url: 'uri', bytes: 'integer' },
  NewMedia: { productId: 'uuid', kind: 'image|video', fileName: 'string' },
  Brand: { brandId: 'uuid', name: 'string', 'logoUrl?': 'uri' },
  NewImport: { sellerId: 'uuid', fileName: 'string', format: 'csv|xlsx' },
  Import: {
    importId: 'uuid',
    status: 'received|running|finished|failed',
    rowsTotal: 'integer',
    rowsFailed: 'integer',
    errors: [{ line: 'integer', message: 'string' }],
    startedAt: 'date-time',
    'finishedAt?': 'date-time',
  },
  Validation: { valid: 'boolean', problems: [{ field: 'string', message: 'string' }] },

  // Search
  SearchResult: { searchId: 'uuid', total: 'integer', items: 'SearchHit[]', facets: 'Facet[]' },
  SearchHit: {
    productId: 'uuid',
    name: 'string',
    'brand?': 'string',
    price: 'money',
    currency: 'currency',
    inStock: 'boolean',
    'rating?': 'number',
  },
  Facet: { field: 'string', values: [{ value: 'string', count: 'integer' }] },
  Suggestion: { text: 'string', kind: 'term|category|brand|product' },
  IndexJob: { jobId: 'uuid', status: 'queued|running|finished' },
  SynonymGroup: { groupId: 'uuid', language: 'string', words: 'string[]' },

  // Pricing
  Price: {
    sku: 'string',
    sellerId: 'uuid',
    amount: 'money',
    currency: 'currency',
    'lowestIn30Days?': 'money',
    validFrom: 'date-time',
    'validUntil?': 'date-time',
  },
  NewPrice: { sellerId: 'uuid', amount: 'money', currency: 'currency', 'validFrom?': 'date-time' },
  Promotion: {
    promotionId: 'uuid',
    name: 'string',
    kind: 'percentage|amount|free-delivery',
    discount: 'money',
    startsAt: 'date-time',
    endsAt: 'date-time',
  },
  PricedBasket: {
    basketId: 'uuid',
    lines: [{ sku: 'string', quantity: 'integer', price: 'money', discount: 'money' }],
    promotions: 'Promotion[]',
    total: 'money',
    currency: 'currency',
  },
  Voucher: {
    code: 'string',
    valid: 'boolean',
    'amount?': 'money',
    'percent?': 'number',
    'currency?': 'currency',
    'expiresAt?': 'date-time',
  },
  Redemption: { orderId: 'uuid', customerId: 'uuid' },
  Conversion: { amount: 'money', currency: 'currency', rate: 'number', ratePublishedOn: 'date' },
  PriceRule: {
    ruleId: 'uuid',
    sellerId: 'uuid',
    kind: 'match-lowest|minimum-margin|end-of-season',
    'floor?': 'money',
    active: 'boolean',
  },

  // Checkout
  Basket: {
    basketId: 'uuid',
    'customerId?': 'uuid',
    items: 'BasketItem[]',
    total: 'money',
    currency: 'currency',
    expiresAt: 'date-time',
  },
  BasketItem: { sku: 'string', sellerId: 'uuid', quantity: 'integer', price: 'money' },
  NewBasketItem: { sku: 'string', sellerId: 'uuid', quantity: 'integer' },
  BasketCheck: {
    allowed: 'boolean',
    problems: [{ 'sku?': 'string', rule: 'age-limit|quantity-limit|country' }],
  },
  DeliveryOption: {
    optionId: 'string',
    name: 'string',
    price: 'money',
    currency: 'currency',
    arrivesFrom: 'date',
    arrivesBy: 'date',
  },
  NewCheckout: { basketId: 'uuid', 'customerId?': 'uuid' },
  PlaceOrder: { deliveryOptionId: 'string', paymentMethodId: 'uuid', shippingAddress: 'Address' },
  Checkout: {
    checkoutId: 'uuid',
    basket: 'Basket',
    status: 'open|paying|completed|abandoned',
    'deliveryOption?': 'DeliveryOption',
    'shippingAddress?': 'Address',
    'orderId?': 'uuid',
  },

  // Orders
  Order: {
    orderId: 'uuid',
    number: 'string',
    customerId: 'uuid',
    status: 'placed|picking|shipped|delivered|cancelled',
    lines: 'OrderLine[]',
    total: 'money',
    currency: 'currency',
    shippingAddress: 'Address',
    placedAt: 'date-time',
  },
  OrderLine: {
    line: 'integer',
    sku: 'string',
    sellerId: 'uuid',
    quantity: 'integer',
    unitPrice: 'money',
    tax: 'money',
  },
  NewOrder: {
    checkoutId: 'uuid',
    customerId: 'uuid',
    lines: 'OrderLine[]',
    currency: 'currency',
    shippingAddress: 'Address',
  },
  OrderPage: { page: 'integer', total: 'integer', items: 'Order[]' },
  CancelReason: { reason: 'changed-mind|too-late|cheaper-elsewhere|other', 'note?': 'string' },
  Invoice: {
    invoiceId: 'uuid',
    number: 'string',
    orderId: 'uuid',
    total: 'money',
    currency: 'currency',
    fileUrl: 'uri',
    issuedOn: 'date',
  },
  NewInvoice: { orderId: 'uuid' },
  Return: {
    returnId: 'uuid',
    orderId: 'uuid',
    status: 'requested|approved|received|refunded|refused',
    reason: 'too-small|too-large|damaged|not-as-described|other',
    items: 'ReturnItem[]',
    requestedAt: 'date-time',
    'approvedAt?': 'date-time',
  },
  ReturnItem: { line: 'integer', sku: 'string', quantity: 'integer' },
  NewReturn: {
    orderId: 'uuid',
    reason: 'too-small|too-large|damaged|not-as-described|other',
    items: 'ReturnItem[]',
  },
  CancellationCheck: { orderId: 'uuid', possible: 'boolean', 'until?': 'date-time' },

  // Payments
  Payment: {
    paymentId: 'uuid',
    checkoutId: 'uuid',
    amount: 'money',
    currency: 'currency',
    status: 'pending|authorized|captured|declined|refunded',
    'declineCode?': 'string',
    'capturedAt?': 'date-time',
  },
  NewPayment: {
    checkoutId: 'uuid',
    customerId: 'uuid',
    paymentMethodId: 'uuid',
    amount: 'money',
    currency: 'currency',
  },
  PaymentScore: { score: 'number', decision: 'accept|review|decline', reasons: 'string[]' },
  Refund: {
    refundId: 'uuid',
    paymentId: 'uuid',
    amount: 'money',
    currency: 'currency',
    status: 'pending|paid|failed',
  },
  NewRefund: { paymentId: 'uuid', 'returnId?': 'uuid', amount: 'money', currency: 'currency' },
  PaymentMethod: {
    paymentMethodId: 'uuid',
    kind: 'card|wallet|bank-account',
    'brand?': 'string',
    'lastFour?': 'string',
    'expiresOn?': 'date',
  },
  NewCard: { providerToken: 'string', kind: 'card|wallet|bank-account' },
  Statement: {
    account: 'string',
    day: 'date',
    lines: [{ reference: 'string', amount: 'money', currency: 'currency' }],
  },
  Reconciliation: { matched: 'integer', unmatched: 'string[]' },

  // Fulfilment
  StockLevel: { sku: 'string', warehouseId: 'string', available: 'integer', reserved: 'integer' },
  Reservation: {
    reservationId: 'uuid',
    sku: 'string',
    warehouseId: 'string',
    quantity: 'integer',
    expiresAt: 'date-time',
  },
  NewReservation: { checkoutId: 'uuid', sku: 'string', quantity: 'integer' },
  PlanRequest: { orderId: 'uuid', postcode: 'string', items: 'PickItem[]' },
  FulfilmentPlan: {
    orderId: 'uuid',
    parcels: [{ warehouseId: 'string', items: 'PickItem[]', shipBy: 'date-time' }],
  },
  PickItem: { sku: 'string', quantity: 'integer' },
  NewPickList: { orderId: 'uuid', warehouseId: 'string', items: 'PickItem[]' },
  PickList: {
    pickListId: 'string',
    orderId: 'uuid',
    status: 'open|picking|packed',
    items: [{ sku: 'string', shelf: 'string', quantity: 'integer' }],
  },
  PackedParcel: { box: 'string', weightGrams: 'integer' },
  NewDelivery: {
    sellerId: 'uuid',
    warehouseId: 'string',
    pallets: 'integer',
    expectedOn: 'date',
  },
  Delivery: {
    deliveryId: 'uuid',
    sellerId: 'uuid',
    warehouseId: 'string',
    pallets: 'integer',
    status: 'announced|received|refused',
    expectedOn: 'date',
    'receivedAt?': 'date-time',
  },
  Receipt: { pallets: 'integer', 'damaged?': 'integer' },
  BoxRequest: { items: 'PickItem[]' },
  Box: { box: 'string', lengthMm: 'integer', widthMm: 'integer', heightMm: 'integer' },

  // Shipping
  Shipment: {
    shipmentId: 'uuid',
    orderId: 'uuid',
    carrier: 'string',
    'trackingNumber?': 'string',
    'labelUrl?': 'uri',
    status: 'booked|in-transit|delivered|lost',
    'deliveredAt?': 'date-time',
  },
  NewShipment: {
    orderId: 'uuid',
    parcelId: 'string',
    weightGrams: 'integer',
    recipient: 'string',
    address: 'Address',
  },
  TrackingEvent: { code: 'string', 'location?': 'string', occurredAt: 'date-time' },
  CarrierOffer: { carrier: 'string', service: 'string', price: 'money', currency: 'currency' },
  NewLabel: { shipmentId: 'uuid', format: 'pdf|zpl' },
  Label: { labelUrl: 'uri', trackingNumber: 'string' },

  // Customers
  Address: {
    street: 'string',
    houseNumber: 'string',
    postcode: 'string',
    city: 'string',
    country: 'country',
  },
  SavedAddress: { addressId: 'uuid', address: 'Address', default: 'boolean' },
  Account: {
    accountId: 'uuid',
    email: 'email',
    name: 'string',
    'phone?': 'string',
    language: 'string',
    status: 'active|closed',
    createdAt: 'date-time',
  },
  NewAccount: { email: 'email', name: 'string', 'phone?': 'string', language: 'string' },
  Credentials: { email: 'email', password: 'string', 'oneTimeCode?': 'string' },
  Tokens: { accessToken: 'string', refreshToken: 'string', expiresInSeconds: 'integer' },
  Token: { token: 'string' },
  TokenCheck: { active: 'boolean', 'accountId?': 'uuid', 'expiresAt?': 'date-time' },
  NewNotification: {
    accountId: 'uuid',
    template: 'string',
    channel: 'email|sms|push',
    values: [{ name: 'string', value: 'string' }],
  },
  Notification: { notificationId: 'string', status: 'queued|sent|failed' },
  Consent: { topic: 'newsletter|recommendations|surveys', given: 'boolean' },

  // Sellers
  Seller: {
    sellerId: 'uuid',
    legalName: 'string',
    shopName: 'string',
    country: 'country',
    status: 'onboarding|active|suspended',
    'rating?': 'number',
  },
  NewSeller: {
    legalName: 'string',
    shopName: 'string',
    country: 'country',
    taxNumber: 'string',
    contactEmail: 'email',
  },
  Listing: {
    listingId: 'uuid',
    sellerId: 'uuid',
    sku: 'string',
    condition: 'new|refurbished|used',
    price: 'money',
    currency: 'currency',
    stock: 'integer',
    status: 'draft|published|paused',
  },
  NewListing: {
    sellerId: 'uuid',
    sku: 'string',
    condition: 'new|refurbished|used',
    price: 'money',
    currency: 'currency',
    stock: 'integer',
  },
  NewPayout: { sellerId: 'uuid', periodStart: 'date', periodEnd: 'date' },
  Payout: {
    payoutId: 'uuid',
    sellerId: 'uuid',
    amount: 'money',
    currency: 'currency',
    status: 'scheduled|paid|failed',
    lines: [{ orderId: 'uuid', gross: 'money', commission: 'money', net: 'money' }],
  },
  SalesReport: {
    sellerId: 'uuid',
    orders: 'integer',
    revenue: 'money',
    currency: 'currency',
    bestSellers: [{ sku: 'string', sold: 'integer' }],
  },
  Onboarding: {
    onboardingId: 'uuid',
    sellerId: 'uuid',
    status: 'documents-missing|in-review|approved|refused',
    missingDocuments: 'string[]',
  },

  // Customer care
  Ticket: {
    ticketId: 'uuid',
    number: 'integer',
    customerId: 'uuid',
    'orderId?': 'uuid',
    subject: 'string',
    status: 'open|waiting|closed',
    messages: [{ author: 'string', body: 'string', sentAt: 'date-time' }],
  },
  NewTicket: { customerId: 'uuid', 'orderId?': 'uuid', subject: 'string', body: 'string' },
  TicketOutcome: { outcome: 'solved|withdrawn|duplicate' },
  NewChat: { customerId: 'uuid', 'topic?': 'string' },
  Chat: { chatId: 'string', 'agentName?': 'string', position: 'integer' },
  NewChatMessage: { author: 'customer|agent', text: 'string' },
  ChatMessage: {
    messageId: 'string',
    author: 'customer|agent',
    text: 'string',
    sentAt: 'date-time',
  },
  ArticleSummary: { articleId: 'string', title: 'string', excerpt: 'string' },
  Article: { articleId: 'string', title: 'string', body: 'string', topics: 'string[]' },
  Routing: { team: 'orders|payments|deliveries|sellers', priority: 'integer' },
  NewSurvey: { customerId: 'uuid', ticketId: 'uuid' },
  Survey: { surveyId: 'uuid', status: 'sent|answered|expired', 'score?': 'integer' },
  SurveyAnswer: { score: 'integer', 'comment?': 'string' },

  // The back office of every domain
  Record: {
    type: 'string',
    recordId: 'string',
    title: 'string',
    changedBy: 'string',
    changedAt: 'date-time',
  },
  RecordPage: { page: 'integer', total: 'integer', items: 'Record[]' },
  RecordChange: { field: 'string', value: 'string', reason: 'string' },
};
