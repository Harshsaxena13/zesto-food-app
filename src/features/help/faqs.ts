/** Help-centre answers. Keep them true to how the app behaves: they double as its plain-language spec. */
export const FAQ_GROUPS: { title: string; items: { q: string; a: string }[] }[] = [
  {
    title: "Orders and delivery",
    items: [
      {
        q: "How do I track my order?",
        a: "Open Orders and pick the order. Its page updates live as the restaurant confirms and cooks it, and once it's on the way you'll see the rider on the map with a countdown to arrival.",
      },
      {
        q: "How is the delivery fee worked out?",
        a: "It's ₹25 for the first 3 km from the restaurant, then ₹6 for each extra kilometre. Restaurants deliver up to 10 km away. You'll see the exact fee at checkout once you pick an address.",
      },
      {
        q: "Can I schedule a delivery for later?",
        a: "Yes. At checkout choose “Schedule for later” and pick a 30-minute slot, today or tomorrow, between 9 am and 11 pm.",
      },
      {
        q: "Why can't I order from two restaurants at once?",
        a: "Each order comes from one kitchen with one rider, so a cart holds dishes from one restaurant. Adding a dish from another restaurant asks whether to start a new cart.",
      },
      {
        q: "Can I cancel an order?",
        a: "Not from the app yet. If you need to cancel, email support straight away with your order reference (it's on the order page) and we'll do our best before the restaurant starts cooking.",
      },
    ],
  },
  {
    title: "Payments",
    items: [
      {
        q: "How can I pay?",
        a: "Online with UPI, cards, netbanking or wallets through Razorpay, or in cash when the rider arrives.",
      },
      {
        q: "What are the platform fee and GST?",
        a: "Every order has a ₹5 platform fee. GST is 5% of the food, worked out after any food discount. Your bill at checkout shows each line.",
      },
      {
        q: "I paid but don't see my order.",
        a: "Sometimes confirming a payment takes a few minutes; the order appears in Orders once it's through. If it doesn't, email support with the time you paid and we'll sort it out.",
      },
    ],
  },
  {
    title: "Offers and your account",
    items: [
      {
        q: "How do coupons work?",
        a: "Enter the code in the coupon box at checkout. If it can't be used (say the order is below its minimum), we'll tell you why. Offers without a code are applied automatically, and one offer applies per order.",
      },
      {
        q: "How do I change my addresses or diet preferences?",
        a: "Go to your profile. You can add, edit and delete addresses, choose a default, and set whether you're vegetarian, any allergies, and a daily calorie goal.",
      },
      {
        q: "What do my diet preferences change?",
        a: "If you're vegetarian, menus open with “Veg only” on. Dishes that contain one of your allergens are marked on the menu. Always check with the restaurant if an allergy is serious.",
      },
      {
        q: "How do favourites work?",
        a: "Tap the heart on any restaurant or dish. Everything you've saved is under Favourites, where you can add dishes straight to your cart.",
      },
    ],
  },
];

export const SUPPORT_EMAIL = "support@zesto.in";
