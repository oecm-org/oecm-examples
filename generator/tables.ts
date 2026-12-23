// The tables of the data stores: what each holds, and its columns.
//
// A column is written as "name type", then what else holds for it: "pk" for a part of the primary
// key, "null" when it may be null, "unique", "auto" when the database numbers it, "secret" when it
// never leaves its service, "= value" for a default, "> table" for a foreign key to the table of
// the same store, and at the end "? condition" for a check. Values of documents have fields of their own.

export interface TableSpec {
  about: string;
  /** Files and caches have none. */
  columns?: ColumnSpec[];
  /** The columns of each index, such as "customer_id, placed_at desc". */
  indexes?: string[];
  unique?: string[];
  /** Foreign keys of several columns, to the table that they are the primary key of. */
  refers?: { columns: string[]; table: string }[];
}
export type ColumnSpec = string | { column: string; items?: string; fields: string[] };

export const TABLES: Readonly<Record<string, TableSpec>> = {
  // Storefront
  reviews: {
    about: 'What customers think of a product, one document for each review.',
    columns: [
      '_id objectId pk',
      'productId string',
      'customerId string',
      'rating int',
      'title string null',
      'text string null',
      'language string',
      'status string',
      'createdAt date',
    ],
    indexes: ['productId, createdAt desc'],
  },
  review_votes: {
    about: 'Whether a review helped the customers who read it.',
    columns: [
      '_id objectId pk',
      'reviewId objectId > reviews',
      'customerId string',
      'helpful bool',
      'votedAt date',
    ],
    unique: ['reviewId, customerId'],
  },
  pages: {
    about: 'Landing pages, as their editors wrote them.',
    columns: [
      'page_id uuid pk',
      'slug text unique',
      'title text',
      'language char(2)',
      'body jsonb',
      "status text = 'draft'",
      'published_at timestamptz null',
      'updated_at timestamptz = now()',
    ],
  },
  banners: {
    about: 'Banners and the time in which a page shows them.',
    columns: [
      'banner_id uuid pk',
      'page_id uuid > pages',
      'headline text',
      'image_url text',
      'target_url text',
      'position integer = 0',
      'visible_from timestamptz',
      'visible_until timestamptz null',
    ],
    indexes: ['page_id, position'],
  },
  sessions: { about: 'Open visits, each until it has been idle for half an hour.' },
  wishlists: {
    about: 'Products that a customer wants to come back to.',
    columns: [
      'customerId S pk',
      'productId S pk',
      'sku S null',
      'notifyWhenCheaper BOOL null',
      'addedAt S',
    ],
  },

  // Catalog
  products: {
    about: 'What can be sold, whatever the size, the color or the seller.',
    columns: [
      'product_id uuid pk',
      'brand_id uuid null',
      'category_id uuid',
      'name text',
      'description text null',
      "status text = 'draft'",
      'created_at timestamptz = now()',
      'updated_at timestamptz = now()',
    ],
    indexes: ['category_id, status', 'brand_id'],
  },
  variants: {
    about: 'One size and color of a product: what a customer puts in the basket.',
    columns: [
      'sku text pk',
      'product_id uuid > products',
      'size text null',
      'color text null',
      'ean text null unique',
      'weight_grams integer null ? weight_grams > 0',
      'created_at timestamptz = now()',
    ],
    indexes: ['product_id'],
  },
  product_attributes: {
    about: 'Further facts of a product, such as its material.',
    columns: ['product_id uuid pk > products', 'attribute text pk', 'value text', 'unit text null'],
  },
  categories: {
    about: 'The tree in which customers find the products.',
    columns: [
      'category_id uuid pk',
      'parent_id uuid null > categories',
      'name text',
      'slug text unique',
      'position integer = 0',
      'active boolean = true',
    ],
    indexes: ['parent_id, position'],
  },
  media_files: { about: 'Pictures and videos of the products, one object for each size.' },
  imports: {
    about: 'Files with products that sellers sent in.',
    columns: [
      'import_id uuid pk',
      'seller_id uuid',
      'file_name text',
      "status text = 'received'",
      'rows_total integer = 0',
      'rows_failed integer = 0',
      'started_at timestamptz = now()',
      'finished_at timestamptz null',
    ],
    indexes: ['seller_id, started_at desc'],
  },
  import_rows: {
    about: 'Each row of an imported file, and why it was refused.',
    columns: [
      'import_id uuid pk > imports',
      'line integer pk',
      'sku text null',
      'payload jsonb',
      'error text null',
    ],
  },

  // Search
  product_documents: {
    about: 'The products as customers search them, with price and stock.',
    columns: [
      'productId keyword pk',
      'name text',
      'description text null',
      'brand keyword null',
      'categories keyword',
      'price scaled_float',
      'currency keyword',
      'inStock boolean',
      'rating half_float null',
      'updatedAt date',
    ],
  },
  suggestions: { about: 'The words that complete what a customer types, by its first letters.' },
  ranking_signals: {
    about: 'How often a product was seen and bought on a day.',
    columns: [
      'product_id uuid pk',
      'day date pk',
      'views integer = 0',
      'baskets integer = 0',
      'orders integer = 0',
      'score numeric(8,4) = 0',
    ],
    indexes: ['day, score desc'],
  },

  // Pricing
  prices: {
    about: 'What a seller asks for a variant, and from when.',
    columns: [
      'price_id uuid pk',
      'sku text',
      'seller_id uuid',
      'currency char(3)',
      'amount numeric(12,2) ? amount >= 0',
      'valid_from timestamptz',
      'valid_until timestamptz null',
    ],
    unique: ['sku, seller_id, currency, valid_from'],
  },
  price_history: {
    about: 'Every change of a price, for the lowest price of the last 30 days.',
    columns: [
      'price_id uuid pk > prices',
      'changed_at timestamptz pk',
      'old_amount numeric(12,2) null',
      'new_amount numeric(12,2)',
      'changed_by text',
    ],
  },
  price_entries: { about: 'Prices by variant and currency, for five minutes.' },
  promotions: {
    about: 'Discounts and the time in which they hold.',
    columns: [
      'promotion_id uuid pk',
      'name text',
      'kind text',
      'discount numeric(5,2) ? discount > 0',
      "status text = 'planned'",
      'starts_at timestamptz',
      'ends_at timestamptz',
    ],
    indexes: ['status, starts_at'],
  },
  promotion_rules: {
    about: 'What a basket has to have for a promotion.',
    columns: [
      'rule_id uuid pk',
      'promotion_id uuid > promotions',
      'field text',
      'operator text',
      'value text',
    ],
    indexes: ['promotion_id'],
  },
  vouchers: {
    about: 'Codes that take an amount or a percentage off.',
    columns: [
      'code text pk',
      'amount numeric(12,2) null',
      'percent numeric(5,2) null',
      'currency char(3) null',
      'max_redemptions integer = 1',
      'expires_at timestamptz null',
      'created_at timestamptz = now()',
    ],
  },
  redemptions: {
    about: 'Which order used which voucher.',
    columns: [
      'redemption_id uuid pk',
      'code text > vouchers',
      'order_id uuid unique',
      'customer_id uuid',
      'redeemed_at timestamptz = now()',
    ],
    indexes: ['code'],
  },

  // Checkout
  baskets: {
    about: 'Open baskets; the database removes one a month after its last change.',
    columns: ['basketId S pk', 'customerId S null', 'currency S', 'createdAt S', 'expiresAt N'],
  },
  basket_items: {
    about: 'What is in a basket.',
    columns: [
      'basketId S pk > baskets',
      'sku S pk',
      'sellerId S',
      'quantity N',
      'price N',
      'addedAt S',
    ],
  },
  checkouts: {
    about: 'Attempts to buy a basket, also those that were given up.',
    columns: [
      'checkout_id uuid pk',
      'basket_id text',
      'customer_id uuid null',
      'delivery_option text null',
      'shipping_address jsonb null',
      'currency char(3)',
      'total numeric(12,2) ? total >= 0',
      "status text = 'open'",
      'started_at timestamptz = now()',
      'completed_at timestamptz null',
    ],
    indexes: ['status, started_at'],
  },

  // Orders
  orders: {
    about: 'Paid baskets, one row for each order.',
    columns: [
      'order_id uuid pk',
      'number text unique',
      'customer_id uuid',
      'checkout_id uuid unique',
      "status text = 'placed'",
      'currency char(3)',
      'total numeric(12,2) ? total >= 0',
      'shipping_address jsonb',
      'placed_at timestamptz = now()',
    ],
    indexes: ['customer_id, placed_at desc'],
  },
  order_lines: {
    about: 'What was ordered, and from which seller.',
    columns: [
      'order_id uuid pk > orders',
      'line integer pk',
      'sku text',
      'seller_id uuid',
      'quantity integer ? quantity > 0',
      'unit_price numeric(12,2)',
      'tax numeric(12,2)',
    ],
    indexes: ['seller_id'],
  },
  order_events: {
    about: 'What happened to an order, for its history.',
    columns: [
      'event_id uuid pk',
      'order_id uuid > orders',
      'kind text',
      'details jsonb null',
      'occurred_at timestamptz = now()',
    ],
    indexes: ['order_id, occurred_at'],
  },
  invoice_files: { about: 'Invoices as PDF files, kept for ten years.' },
  returns: {
    about: 'What customers want to send back.',
    columns: [
      'return_id uuid pk',
      'order_id uuid',
      'customer_id uuid',
      'reason text',
      "status text = 'requested'",
      'requested_at timestamptz = now()',
      'approved_at timestamptz null',
    ],
    indexes: ['order_id'],
  },
  return_items: {
    about: 'The lines of the order that a return is about.',
    columns: [
      'return_id uuid pk > returns',
      'line integer pk',
      'sku text',
      'quantity integer ? quantity > 0',
      'condition text null',
    ],
  },

  // Payments
  payments: {
    about: 'What a customer pays for a checkout.',
    columns: [
      'payment_id uuid pk',
      'checkout_id uuid unique',
      'order_id uuid null',
      'customer_id uuid',
      'payment_method_id uuid',
      'amount numeric(12,2) ? amount > 0',
      'currency char(3)',
      "status text = 'pending'",
      'authorized_at timestamptz null',
      'captured_at timestamptz null',
    ],
    indexes: ['order_id'],
  },
  payment_attempts: {
    about: 'Each time the card network was asked, and what it said.',
    columns: [
      'attempt_id uuid pk',
      'payment_id uuid > payments',
      'provider_reference text null',
      'outcome text',
      'decline_code text null',
      'attempted_at timestamptz = now()',
    ],
    indexes: ['payment_id, attempted_at'],
  },
  ledger_entries: {
    about: 'Every movement of money, never changed once it is booked.',
    columns: [
      'entry_id bigint pk auto',
      'account text',
      "side text ? side in ('debit', 'credit')",
      'amount numeric(14,2) ? amount > 0',
      'currency char(3)',
      'payment_id uuid null',
      'refund_id uuid null',
      'description text null',
      'booked_at timestamptz = now()',
    ],
    indexes: ['account, booked_at', 'payment_id'],
  },
  payment_methods: {
    about: 'Cards and accounts that customers saved, without their numbers.',
    columns: [
      'payment_method_id uuid pk',
      'customer_id uuid',
      'kind text',
      'vault_token text secret unique',
      'brand text null',
      'last_four char(4) null',
      'expires_on date null',
      'created_at timestamptz = now()',
    ],
    indexes: ['customer_id'],
  },

  // Fulfilment
  stock_levels: {
    about: 'How many of a variant a warehouse has.',
    columns: [
      'sku text pk',
      'warehouse_id text pk',
      'on_hand integer = 0 ? on_hand >= 0',
      'reserved integer = 0 ? reserved >= 0',
      'updated_at timestamptz = now()',
    ],
  },
  reservations: {
    about: 'Stock held for a checkout until it is paid or runs out of time.',
    columns: [
      'reservation_id uuid pk',
      'sku text',
      'warehouse_id text',
      'checkout_id uuid',
      'quantity integer ? quantity > 0',
      'expires_at timestamptz',
      'released_at timestamptz null',
    ],
    refers: [{ columns: ['sku', 'warehouse_id'], table: 'stock_levels' }],
    indexes: ['checkout_id', 'expires_at'],
  },
  pick_lists: {
    about: 'What a picker takes from the shelves in one round.',
    columns: [
      'pick_list_id NUMBER(18) pk',
      'order_id VARCHAR2(36)',
      'warehouse_id VARCHAR2(20)',
      'picker VARCHAR2(80) null',
      "status VARCHAR2(20) = 'open'",
      'created_at TIMESTAMP',
      'completed_at TIMESTAMP null',
    ],
    indexes: ['order_id'],
  },
  parcels: {
    about: 'Packed boxes that wait for a carrier.',
    columns: [
      'parcel_id NUMBER(18) pk',
      'pick_list_id NUMBER(18) > pick_lists',
      'box VARCHAR2(20)',
      'weight_grams NUMBER(8)',
      'packed_at TIMESTAMP null',
    ],
    indexes: ['pick_list_id'],
  },
  deliveries: {
    about: 'Goods that sellers send to a warehouse.',
    columns: [
      'delivery_id uuid pk',
      'seller_id uuid',
      'warehouse_id text',
      'pallets integer ? pallets > 0',
      "status text = 'announced'",
      'expected_on date',
      'received_at timestamptz null',
    ],
    indexes: ['warehouse_id, expected_on'],
  },

  // Shipping
  shipments: {
    about: 'Parcels handed to a carrier.',
    columns: [
      'shipment_id uuid pk',
      'order_id uuid',
      'carrier text',
      'service text',
      'tracking_number text null unique',
      'label_url text null',
      "status text = 'booked'",
      'booked_at timestamptz = now()',
      'delivered_at timestamptz null',
    ],
    indexes: ['order_id'],
  },
  tracking_events: {
    about: 'Where the carrier saw a parcel.',
    columns: [
      'event_id uuid pk',
      'shipment_id uuid > shipments',
      'code text',
      'location text null',
      'occurred_at timestamptz',
      'received_at timestamptz = now()',
    ],
    indexes: ['shipment_id, occurred_at'],
  },
  carrier_rates: {
    about: 'What a carrier asks, by zone and weight.',
    columns: [
      'carrier text pk',
      'service text pk',
      'zone text pk',
      'max_weight_grams integer pk',
      'price numeric(10,2)',
      'currency char(3)',
      'valid_from date',
    ],
  },

  // Customers
  accounts: {
    about: 'People who buy, one row for each account.',
    columns: [
      'account_id uuid pk',
      'email text unique',
      'name text',
      'phone text null',
      'language char(2)',
      "status text = 'active'",
      'created_at timestamptz = now()',
      'closed_at timestamptz null',
    ],
  },
  preferences: {
    about: 'What a customer wants to hear about, and how.',
    columns: [
      'account_id uuid pk > accounts',
      'topic text pk',
      'channel text',
      'enabled boolean = true',
      'updated_at timestamptz = now()',
    ],
  },
  credentials: {
    about: 'How an account signs in.',
    columns: [
      'account_id uuid pk',
      'password_hash text secret',
      'mfa_secret text null secret',
      'failed_attempts integer = 0',
      'locked_until timestamptz null',
      'changed_at timestamptz = now()',
    ],
  },
  refresh_tokens: {
    about: 'Devices that stay signed in.',
    columns: [
      'token_hash text pk secret',
      'account_id uuid > credentials',
      'device text null',
      'issued_at timestamptz = now()',
      'expires_at timestamptz',
      'revoked_at timestamptz null',
    ],
    indexes: ['account_id'],
  },
  notifications: {
    about: 'Messages to customers, sent or waiting.',
    columns: [
      '_id objectId pk',
      'accountId string',
      'templateId objectId > templates',
      'channel string',
      'status string',
      { column: 'values object', fields: ['orderNumber string null', 'name string'] },
      'createdAt date',
      'sentAt date null',
    ],
    indexes: ['accountId, createdAt desc'],
  },
  templates: {
    about: 'The texts of the messages, by language and channel.',
    columns: [
      '_id objectId pk',
      'name string',
      'language string',
      'channel string',
      'subject string null',
      'body string',
      'version int',
    ],
    unique: ['name, language, channel, version'],
  },
  point_balances: {
    about: 'How many points a customer has now.',
    columns: [
      'account_id uuid pk',
      'points integer = 0 ? points >= 0',
      "tier text = 'basic'",
      'updated_at timestamptz = now()',
    ],
  },
  point_entries: {
    about: 'Points earned and spent.',
    columns: [
      'entry_id uuid pk',
      'account_id uuid > point_balances',
      'points integer',
      'reason text',
      'order_id uuid null',
      'booked_at timestamptz = now()',
      'expires_on date null',
    ],
    indexes: ['account_id, booked_at desc'],
  },

  // Sellers
  sellers: {
    about: 'Businesses that sell on the marketplace.',
    columns: [
      'seller_id uuid pk',
      'legal_name text',
      'country char(2)',
      'tax_number text unique',
      "status text = 'onboarding'",
      'joined_at timestamptz null',
    ],
  },
  shops: {
    about: 'How a seller appears to the customers.',
    columns: [
      'shop_id uuid pk',
      'seller_id uuid > sellers',
      'name text unique',
      'logo_url text null',
      'rating numeric(3,2) null',
      'opened_at timestamptz = now()',
    ],
    indexes: ['seller_id'],
  },
  listings: {
    about: 'Offers of a variant by a seller.',
    columns: [
      'listing_id uuid pk',
      'seller_id uuid',
      'sku text',
      "condition text = 'new'",
      'price numeric(12,2) ? price > 0',
      'currency char(3)',
      'stock integer = 0',
      "status text = 'draft'",
      'published_at timestamptz null',
      'updated_at timestamptz = now()',
    ],
    unique: ['seller_id, sku, condition'],
  },
  payouts: {
    about: 'What a seller gets for a period.',
    columns: [
      'payout_id uuid pk',
      'seller_id uuid',
      'period_start date',
      'period_end date',
      'amount numeric(12,2)',
      'currency char(3)',
      "status text = 'scheduled'",
      'bank_reference text null',
      'paid_at timestamptz null',
    ],
    indexes: ['seller_id, period_start desc'],
  },
  payout_lines: {
    about: 'The orders that a payout is made of.',
    columns: [
      'payout_id uuid pk > payouts',
      'line integer pk',
      'order_id uuid',
      'gross numeric(12,2)',
      'commission numeric(12,2)',
      'net numeric(12,2)',
    ],
  },

  // Customer care
  tickets: {
    about: 'What customers ask for help with.',
    columns: [
      'ticket_id uuid pk',
      'number bigint unique',
      'customer_id uuid',
      'order_id uuid null',
      'subject text',
      "status text = 'open'",
      'priority smallint = 3 ? priority between 1 and 5',
      'agent_id uuid null',
      'opened_at timestamptz = now()',
      'closed_at timestamptz null',
    ],
    indexes: ['status, priority, opened_at', 'customer_id'],
  },
  ticket_messages: {
    about: 'What was written on a ticket, also between the staff.',
    columns: [
      'message_id uuid pk',
      'ticket_id uuid > tickets',
      'author text',
      'body text',
      'internal boolean = false',
      'sent_at timestamptz = now()',
    ],
    indexes: ['ticket_id, sent_at'],
  },
  chats: {
    about: 'Conversations with an agent, each with its messages.',
    columns: [
      '_id objectId pk',
      'customerId string',
      'agentId string null',
      'topic string null',
      {
        column: 'messages array',
        items: 'object',
        fields: ['author string', 'text string', 'sentAt date'],
      },
      'startedAt date',
      'endedAt date null',
    ],
    indexes: ['customerId, startedAt desc'],
  },
  articles: {
    about: 'Answers of the help center, as customers search them.',
    columns: [
      'articleId keyword pk',
      'title text',
      'body text',
      'language keyword',
      'topics keyword',
      'helpfulVotes integer',
      'updatedAt date',
    ],
  },

  // The back office of every domain
  audit_entries: {
    about: 'Who changed what in the back office.',
    columns: [
      'entry_id bigint pk auto',
      'staff_member text',
      'action text',
      'record_type text',
      'record_id text',
      'before jsonb null',
      'after jsonb null',
      'occurred_at timestamptz = now()',
    ],
    indexes: ['record_type, record_id', 'staff_member, occurred_at desc'],
  },
};
